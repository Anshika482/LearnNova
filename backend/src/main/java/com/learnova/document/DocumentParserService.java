package com.learnova.document;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.hwpf.HWPFDocument;
import org.apache.poi.hwpf.extractor.WordExtractor;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.List;

@Service
public class DocumentParserService {

    public record ParsedSection(int sectionIndex, Integer pageNumber, String heading, String content) {}
    public record ParsedDocument(String fullText, int pageCount, List<ParsedSection> sections) {}

    public ParsedDocument parse(byte[] bytes, String fileType) {
        return switch (fileType.toUpperCase()) {
            case "PDF" -> parsePdf(bytes);
            case "DOCX" -> parseDocx(bytes);
            case "DOC" -> parseDoc(bytes);
            default -> throw new DocumentParseException("Unsupported document format: " + fileType);
        };
    }

    private ParsedDocument parsePdf(byte[] bytes) {
        try (PDDocument doc = Loader.loadPDF(bytes)) {
            int pages = doc.getNumberOfPages();
            if (pages == 0) {
                throw new DocumentParseException("The uploaded PDF contains no pages.");
            }
            PDFTextStripper stripper = new PDFTextStripper();
            StringBuilder full = new StringBuilder();
            List<ParsedSection> sections = new ArrayList<>();
            int idx = 0;

            for (int p = 1; p <= pages; p++) {
                stripper.setStartPage(p);
                stripper.setEndPage(p);
                String text = normalize(stripper.getText(doc));
                if (!text.isEmpty()) {
                    full.append(text).append("\n\n");
                    List<ParsedSection> chunks = splitIntoSections(text, p, idx);
                    sections.addAll(chunks);
                    idx += chunks.size();
                }
            }
            String extracted = full.toString().trim();
            if (extracted.length() < 30) {
                throw new DocumentParseException(
                        "No extractable text was found in this PDF. Scanned/image-only PDFs require OCR, which is not currently enabled.");
            }
            return new ParsedDocument(extracted, pages, sections);
        } catch (DocumentParseException e) {
            throw e;
        } catch (Exception e) {
            throw new DocumentParseException("Unable to read PDF file. It may be corrupted or password-protected.");
        }
    }

    private ParsedDocument parseDocx(byte[] bytes) {
        try (XWPFDocument doc = new XWPFDocument(new ByteArrayInputStream(bytes));
             XWPFWordExtractor extractor = new XWPFWordExtractor(doc)) {
            String text = normalize(extractor.getText());
            if (text.length() < 30) {
                throw new DocumentParseException("The DOCX document appears empty or has insufficient readable text.");
            }
            List<ParsedSection> sections = splitIntoSections(text, null, 0);
            int estPages = Math.max(1, (int) Math.ceil(text.length() / 2500.0));
            return new ParsedDocument(text, estPages, sections);
        } catch (DocumentParseException e) {
            throw e;
        } catch (Exception e) {
            throw new DocumentParseException("Unable to read DOCX file. The document may be corrupted.");
        }
    }

    private ParsedDocument parseDoc(byte[] bytes) {
        try (HWPFDocument doc = new HWPFDocument(new ByteArrayInputStream(bytes));
             WordExtractor extractor = new WordExtractor(doc)) {
            String text = normalize(extractor.getText());
            if (text.length() < 30) {
                throw new DocumentParseException("The DOC document appears empty or has insufficient readable text.");
            }
            List<ParsedSection> sections = splitIntoSections(text, null, 0);
            int estPages = Math.max(1, (int) Math.ceil(text.length() / 2500.0));
            return new ParsedDocument(text, estPages, sections);
        } catch (DocumentParseException e) {
            throw e;
        } catch (Exception e) {
            throw new DocumentParseException("Unable to read legacy DOC file. Please try re-saving as DOCX or PDF.");
        }
    }

    public List<ParsedSection> splitIntoSections(String text, Integer pageNumber, int startIndex) {
        List<ParsedSection> out = new ArrayList<>();
        int maxChunk = 1600;
        String[] paragraphs = text.split("\\n\\s*\\n");
        StringBuilder current = new StringBuilder();
        String heading = null;
        int idx = startIndex;

        for (String rawPara : paragraphs) {
            String p = rawPara.trim();
            if (p.isEmpty()) continue;
            if (heading == null) {
                heading = deriveHeading(p, pageNumber, idx + 1);
            }
            if (current.length() > 0 && current.length() + p.length() > maxChunk) {
                out.add(new ParsedSection(idx++, pageNumber, heading, current.toString().trim()));
                current.setLength(0);
                heading = deriveHeading(p, pageNumber, idx + 1);
            }
            current.append(p).append("\n\n");
        }
        if (current.length() > 0) {
            out.add(new ParsedSection(idx, pageNumber, heading != null ? heading : defaultHeading(pageNumber, idx + 1), current.toString().trim()));
        }
        return out;
    }

    private String deriveHeading(String para, Integer page, int num) {
        String firstLine = para.split("\\R", 2)[0].trim();
        if (firstLine.length() <= 80 && !firstLine.endsWith(".")) {
            return firstLine;
        }
        return defaultHeading(page, num);
    }

    private String defaultHeading(Integer page, int num) {
        return page != null ? "Page " + page + " · Section " + num : "Section " + num;
    }

    private String normalize(String s) {
        if (s == null) return "";
        return s.replace("\r\n", "\n").replace("\r", "\n").replaceAll("[ \\t]+", " ").replaceAll("\\n{3,}", "\n\n").trim();
    }

    public static class DocumentParseException extends RuntimeException {
        public DocumentParseException(String message) { super(message); }
    }
}
