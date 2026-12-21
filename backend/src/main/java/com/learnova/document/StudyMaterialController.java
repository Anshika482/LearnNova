package com.learnova.document;

import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.config.AppProperties;
import com.learnova.entity.*;
import com.learnova.notification.NotificationService;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import com.learnova.storage.FileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api")
@Transactional(readOnly = true)
public class StudyMaterialController {
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "doc", "docx");

    private final StudyMaterialRepository materialRepository;
    private final DocumentSectionRepository sectionRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final QuestionSourceRepository questionSourceRepository;
    private final FileStorageService storageService;
    private final DocumentParserService parserService;
    private final SecurityUtils securityUtils;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final AppProperties props;

    public StudyMaterialController(StudyMaterialRepository materialRepository,
                                   DocumentSectionRepository sectionRepository,
                                   CourseRepository courseRepository,
                                   EnrollmentRepository enrollmentRepository,
                                   QuestionSourceRepository questionSourceRepository,
                                   FileStorageService storageService,
                                   DocumentParserService parserService,
                                   SecurityUtils securityUtils,
                                   NotificationService notificationService,
                                   AuditService auditService,
                                   AppProperties props) {
        this.materialRepository = materialRepository;
        this.sectionRepository = sectionRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.questionSourceRepository = questionSourceRepository;
        this.storageService = storageService;
        this.parserService = parserService;
        this.securityUtils = securityUtils;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.props = props;
    }

    public record MaterialDto(
            Long id, Long courseId, String courseTitle, String originalFilename,
            String fileType, long fileSize, ProcessingStatus processingStatus,
            String processingError, int pageCount, int sectionCount,
            Instant createdAt, Instant updatedAt
    ) {}

    public record SectionDto(Long id, int sectionIndex, Integer pageNumber, String heading, String content, int charCount) {}

    public record MaterialDetailDto(MaterialDto metadata, String extractedPreview, List<SectionDto> sections) {}

    @PostMapping("/courses/{courseId}/materials")
    @Transactional
    public ResponseEntity<MaterialDto> upload(@PathVariable Long courseId, @RequestParam("file") MultipartFile file) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (!course.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only upload materials to your own courses.");
        }
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("EMPTY_FILE", "Please select a document to upload.");
        }
        long maxBytes = (long) props.getStorage().getMaxUploadSizeMb() * 1024L * 1024L;
        if (file.getSize() > maxBytes) {
            throw ApiException.badRequest("FILE_TOO_LARGE", "File exceeds the " + props.getStorage().getMaxUploadSizeMb() + " MB limit.");
        }

        String originalName = sanitizeFilename(file.getOriginalFilename());
        String ext = extractExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw ApiException.badRequest("UNSUPPORTED_TYPE", "Only PDF, DOC, and DOCX files are supported.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (Exception e) {
            throw ApiException.badRequest("READ_ERROR", "Unable to read uploaded file.");
        }
        verifyMagicBytes(bytes, ext);

        String storedName = storageService.store(new ByteArrayInputStream(bytes), ext);

        StudyMaterial m = new StudyMaterial();
        m.setCourse(course);
        m.setInstructor(instructor);
        m.setOriginalFilename(originalName);
        m.setStoredFilename(storedName);
        m.setContentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
        m.setFileType(ext.toUpperCase());
        m.setFileSize(bytes.length);
        m.setProcessingStatus(ProcessingStatus.PROCESSING);
        m.setDemo(instructor.isDemo());
        m = materialRepository.save(m);

        try {
            DocumentParserService.ParsedDocument parsed = parserService.parse(bytes, ext);
            m.setExtractedText(parsed.fullText());
            m.setPageCount(parsed.pageCount());
            m.setProcessingStatus(ProcessingStatus.READY);
            m.setProcessingError(null);
            m = materialRepository.save(m);

            for (var s : parsed.sections()) {
                DocumentSection ds = new DocumentSection();
                ds.setMaterial(m);
                ds.setSectionIndex(s.sectionIndex());
                ds.setPageNumber(s.pageNumber());
                ds.setHeading(s.heading());
                ds.setContent(s.content());
                ds.setCharCount(s.content().length());
                sectionRepository.save(ds);
            }
            notificationService.send(instructor, "Document Ready",
                    "\"" + originalName + "\" was processed (" + parsed.sections().size() + " sections) and is ready for AI quiz generation.",
                    "DOCUMENT_READY", "/instructor/documents");

            for (Enrollment en : enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(course.getId())) {
                notificationService.send(en.getStudent(), "New Study Material",
                        "New material \"" + originalName + "\" was added to " + course.getTitle() + ".",
                        "NEW_MATERIAL", "/student/courses/" + course.getId());
            }
            auditService.log(instructor, "MATERIAL_UPLOADED", "StudyMaterial", m.getId(),
                    "Uploaded & parsed " + originalName + " for course " + course.getTitle());
        } catch (DocumentParserService.DocumentParseException ex) {
            m.setProcessingStatus(ProcessingStatus.FAILED);
            m.setProcessingError(ex.getMessage());
            m = materialRepository.save(m);
            notificationService.send(instructor, "Document Processing Failed",
                    "\"" + originalName + "\": " + ex.getMessage(),
                    "DOCUMENT_FAILED", "/instructor/documents");
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(m));
    }

    @GetMapping("/courses/{courseId}/materials")
    public List<MaterialDto> listByCourse(@PathVariable Long courseId) {
        User user = securityUtils.requireActiveUser();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        authorizeRead(user, course);
        return materialRepository.findByCourseIdOrderByCreatedAtDesc(courseId).stream().map(this::toDto).toList();
    }

    @GetMapping("/materials/mine")
    public List<MaterialDto> listInstructorMaterials() {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        return materialRepository.findByInstructorIdOrderByCreatedAtDesc(instructor.getId()).stream().map(this::toDto).toList();
    }

    @GetMapping("/materials/{id}")
    public MaterialDetailDto getDetail(@PathVariable Long id) {
        User user = securityUtils.requireActiveUser();
        StudyMaterial m = materialRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Study material not found."));
        authorizeRead(user, m.getCourse());
        List<SectionDto> sections = sectionRepository.findByMaterialIdOrderBySectionIndexAsc(m.getId()).stream()
                .map(s -> new SectionDto(s.getId(), s.getSectionIndex(), s.getPageNumber(), s.getHeading(), s.getContent(), s.getCharCount()))
                .toList();
        String text = m.getExtractedText();
        String preview = text == null ? "" : (text.length() > 6000 ? text.substring(0, 6000) + "\n\n... [truncated preview]" : text);
        return new MaterialDetailDto(toDto(m), preview, sections);
    }

    @GetMapping("/materials/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        User user = securityUtils.requireActiveUser();
        StudyMaterial m = materialRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Study material not found."));
        authorizeRead(user, m.getCourse());
        Resource res = storageService.loadAsResource(m.getStoredFilename());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(m.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + m.getOriginalFilename() + "\"")
                .body(res);
    }

    @DeleteMapping("/materials/{id}")
    @Transactional
    public Map<String, String> delete(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        StudyMaterial m = materialRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Study material not found."));
        if (!m.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only delete your own study materials.");
        }
        // Preserve question provenance snapshots before removing FK reference
        var linkedSources = questionSourceRepository.findByMaterialId(m.getId());
        for (QuestionSource qs : linkedSources) {
            qs.setMaterialId(null);
        }
        if (!linkedSources.isEmpty()) {
            questionSourceRepository.saveAll(linkedSources);
        }
        storageService.delete(m.getStoredFilename());
        materialRepository.delete(m);
        auditService.log(instructor, "MATERIAL_DELETED", "StudyMaterial", id,
                "Deleted " + m.getOriginalFilename() + " (question provenance preserved)");
        return Map.of("message", "Study material deleted. Existing question source excerpts were preserved.");
    }

    private void authorizeRead(User user, Course course) {
        if (user.isDemo() != course.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo resources are isolated.");
        }
        if (user.getRole() == Role.ADMIN) return;
        if (user.getRole() == Role.INSTRUCTOR && course.getInstructor().getId().equals(user.getId())) return;
        if (user.getRole() == Role.STUDENT && enrollmentRepository.existsByCourseIdAndStudentId(course.getId(), user.getId())) return;
        throw ApiException.forbidden("FORBIDDEN", "Enroll in this course to access its study materials.");
    }

    private MaterialDto toDto(StudyMaterial m) {
        int secCount = sectionRepository.findByMaterialIdOrderBySectionIndexAsc(m.getId()).size();
        return new MaterialDto(
                m.getId(), m.getCourse().getId(), m.getCourse().getTitle(),
                m.getOriginalFilename(), m.getFileType(), m.getFileSize(),
                m.getProcessingStatus(), m.getProcessingError(), m.getPageCount(),
                secCount, m.getCreatedAt(), m.getUpdatedAt()
        );
    }

    private String sanitizeFilename(String name) {
        if (name == null || name.isBlank()) return "document.pdf";
        String base = name.replace("\\", "/");
        int slash = base.lastIndexOf('/');
        if (slash >= 0) base = base.substring(slash + 1);
        return base.replaceAll("[^a-zA-Z0-9._()\\- ]", "_").trim();
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) return "";
        return filename.substring(dot + 1).toLowerCase();
    }

    private void verifyMagicBytes(byte[] bytes, String ext) {
        if (bytes.length < 4) {
            throw ApiException.badRequest("INVALID_FILE", "File is too small or corrupted.");
        }
        if ("pdf".equals(ext)) {
            if (!(bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F')) {
                throw ApiException.badRequest("INVALID_FILE_SIGNATURE", "File content does not match a valid PDF document.");
            }
        } else if ("docx".equals(ext)) {
            if (!(bytes[0] == 'P' && bytes[1] == 'K')) {
                throw ApiException.badRequest("INVALID_FILE_SIGNATURE", "File content does not match a valid DOCX archive.");
            }
        } else if ("doc".equals(ext)) {
            if (!(bytes[0] == (byte) 0xD0 && bytes[1] == (byte) 0xCF && bytes[2] == (byte) 0x11 && bytes[3] == (byte) 0xE0)) {
                throw ApiException.badRequest("INVALID_FILE_SIGNATURE", "File content does not match a valid legacy DOC file.");
            }
        }
    }
}
