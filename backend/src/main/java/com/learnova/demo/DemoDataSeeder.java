package com.learnova.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnova.analytics.MasteryCalculator;
import com.learnova.common.AuditService;
import com.learnova.config.AppProperties;
import com.learnova.entity.*;
import com.learnova.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Component
@Order(2)
public class DemoDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final AppProperties props;
    private final UserRepository userRepo;
    private final InstructorApprovalRequestRepository approvalRepo;
    private final CourseRepository courseRepo;
    private final TopicRepository topicRepo;
    private final EnrollmentRepository enrollmentRepo;
    private final StudyMaterialRepository materialRepo;
    private final DocumentSectionRepository sectionRepo;
    private final QuestionRepository questionRepo;
    private final AssessmentRepository assessmentRepo;
    private final AssessmentAttemptRepository attemptRepo;
    private final AttemptAnswerRepository answerRepo;
    private final StudentTopicMasteryRepository masteryRepo;
    private final PracticeSessionRepository practiceRepo;
    private final NotificationRepository notifRepo;
    private final AuditLogRepository auditRepo;
    private final PlatformSettingRepository settingRepo;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public DemoDataSeeder(AppProperties props,
                          UserRepository userRepo,
                          InstructorApprovalRequestRepository approvalRepo,
                          CourseRepository courseRepo,
                          TopicRepository topicRepo,
                          EnrollmentRepository enrollmentRepo,
                          StudyMaterialRepository materialRepo,
                          DocumentSectionRepository sectionRepo,
                          QuestionRepository questionRepo,
                          AssessmentRepository assessmentRepo,
                          AssessmentAttemptRepository attemptRepo,
                          AttemptAnswerRepository answerRepo,
                          StudentTopicMasteryRepository masteryRepo,
                          PracticeSessionRepository practiceRepo,
                          NotificationRepository notifRepo,
                          AuditLogRepository auditRepo,
                          PlatformSettingRepository settingRepo,
                          PasswordEncoder passwordEncoder,
                          AuditService auditService,
                          ObjectMapper objectMapper) {
        this.props = props;
        this.userRepo = userRepo;
        this.approvalRepo = approvalRepo;
        this.courseRepo = courseRepo;
        this.topicRepo = topicRepo;
        this.enrollmentRepo = enrollmentRepo;
        this.materialRepo = materialRepo;
        this.sectionRepo = sectionRepo;
        this.questionRepo = questionRepo;
        this.assessmentRepo = assessmentRepo;
        this.attemptRepo = attemptRepo;
        this.answerRepo = answerRepo;
        this.masteryRepo = masteryRepo;
        this.practiceRepo = practiceRepo;
        this.notifRepo = notifRepo;
        this.auditRepo = auditRepo;
        this.settingRepo = settingRepo;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(ApplicationArguments args) {
        seedSettings();
        if (!props.getDemo().isEnabled()) {
            return;
        }
        if (userRepo.findByEmailIgnoreCase(props.getDemo().getStudentEmail()).isPresent()) {
            log.info("Demo dataset already initialized.");
            return;
        }
        seedDemoData();
    }

    private void seedSettings() {
        if (settingRepo.count() > 0) return;
        settingRepo.saveAll(List.of(
                new PlatformSetting("platform.name", "Learnova", "Display name shown in UI and notifications"),
                new PlatformSetting("assessments.default_passing_percentage", "50", "Default passing threshold for new assessments"),
                new PlatformSetting("ai.max_questions_per_job", "20", "Maximum AI-generated questions per quiz generation request"),
                new PlatformSetting("registration.instructor_approval_required", "true", "Require admin approval before instructors can publish courses")
        ));
    }

    @Transactional
    public void resetDemoData() {
        // Delete only demo-scoped records so real user data is untouched
        auditRepo.findAll().stream().filter(AuditLog::isDemo).forEach(auditRepo::delete);
        notifRepo.findAll().stream().filter(Notification::isDemo).forEach(notifRepo::delete);
        practiceRepo.findAll().stream().filter(PracticeSession::isDemo).forEach(practiceRepo::delete);
        assessmentRepo.findAll().stream().filter(Assessment::isDemo).forEach(assessmentRepo::delete);
        questionRepo.findAll().stream().filter(Question::isDemo).forEach(questionRepo::delete);
        materialRepo.findAll().stream().filter(StudyMaterial::isDemo).forEach(materialRepo::delete);
        courseRepo.findAll().stream().filter(Course::isDemo).forEach(courseRepo::delete);
        approvalRepo.findAll().stream().filter(InstructorApprovalRequest::isDemo).forEach(approvalRepo::delete);
        userRepo.findByDemoTrue().forEach(userRepo::delete);
        seedDemoData();
    }

    @Transactional
    public void seedDemoData() {
        log.info("Seeding isolated Learnova demo dataset...");
        var cfg = props.getDemo();

        // 1. Primary demo accounts
        User demoAdmin = createUser("Maya Krishnan", cfg.getAdminEmail(), cfg.getAdminPassword(),
                Role.ADMIN, AccountStatus.ACTIVE, "Learnova Platform Ops", "ADM-001", true);
        User demoInstructor = createUser("Dr. Elena Vance", cfg.getInstructorEmail(), cfg.getInstructorPassword(),
                Role.INSTRUCTOR, AccountStatus.ACTIVE, "Institute of Computing Sciences", "FAC-104", true);
        User demoStudent = createUser("Aarav Mehta", cfg.getStudentEmail(), cfg.getStudentPassword(),
                Role.STUDENT, AccountStatus.ACTIVE, "Institute of Computing Sciences", "STU-2026-01", true);

        // Additional cohort students for rich heatmap analytics
        User s2 = createUser("Priya Nair", "priya.demo@learnova.app", "DemoCohort!2026",
                Role.STUDENT, AccountStatus.ACTIVE, "Institute of Computing Sciences", "STU-2026-02", true);
        User s3 = createUser("Liam Carter", "liam.demo@learnova.app", "DemoCohort!2026",
                Role.STUDENT, AccountStatus.ACTIVE, "Institute of Computing Sciences", "STU-2026-03", true);
        User s4 = createUser("Sofia Morales", "sofia.demo@learnova.app", "DemoCohort!2026",
                Role.STUDENT, AccountStatus.ACTIVE, "Institute of Computing Sciences", "STU-2026-04", true);

        // Pending instructor request for Admin approval workflow demo
        User pendingInst = createUser("Prof. Rohan Kulkarni", "rohan.pending.demo@learnova.app", "DemoPending!2026",
                Role.INSTRUCTOR, AccountStatus.PENDING_INSTRUCTOR_APPROVAL, "National Technical University", "FAC-219", true);
        InstructorApprovalRequest pendingReq = new InstructorApprovalRequest();
        pendingReq.setUser(pendingInst);
        pendingReq.setStatus(ApprovalStatus.PENDING);
        pendingReq.setInstitution(pendingInst.getInstitution());
        pendingReq.setInstructorCode(pendingInst.getExternalId());
        pendingReq.setDemo(true);
        approvalRepo.save(pendingReq);

        InstructorApprovalRequest approvedReq = new InstructorApprovalRequest();
        approvedReq.setUser(demoInstructor);
        approvedReq.setStatus(ApprovalStatus.APPROVED);
        approvedReq.setInstitution(demoInstructor.getInstitution());
        approvedReq.setInstructorCode(demoInstructor.getExternalId());
        approvedReq.setReviewedBy(demoAdmin);
        approvedReq.setReviewedAt(Instant.now().minus(14, ChronoUnit.DAYS));
        approvedReq.setReviewNote("Verified faculty credentials.");
        approvedReq.setDemo(true);
        approvalRepo.save(approvedReq);

        // 2. Demo Courses (3 published + 1 draft)
        Course dbms = createCourse(demoInstructor, "Database Management Systems",
                "Master relational modeling, SQL querying, normalization (1NF–BCNF), indexing, ACID transactions, and concurrency control with grounded quizzes and topic mastery tracking.",
                "Computer Science", DifficultyLevel.INTERMEDIATE,
                "Design normalized relational schemas\nWrite complex SQL joins and aggregations\nExplain ACID properties and isolation levels\nEvaluate B+ tree indexing strategies",
                CourseStatus.PUBLISHED, "/thumbnails/dbms.svg");

        Course java = createCourse(demoInstructor, "Java Programming",
                "Build rock-solid Java foundations covering variables and data types, control flow, loops, arrays, object-oriented programming, exceptions, and collections.",
                "Programming", DifficultyLevel.BEGINNER,
                "Use primitive and reference data types effectively\nApply conditionals, loops, and arrays to solve problems\nDesign modular classes using OOP principles\nHandle runtime exceptions cleanly",
                CourseStatus.PUBLISHED, "/thumbnails/java.svg");

        Course networks = createCourse(demoInstructor, "Computer Networks",
                "Understand how the modern internet works from the OSI and TCP/IP models through IP addressing, subnetting, routing protocols, TCP reliability, and HTTP/TLS.",
                "Systems & Networking", DifficultyLevel.INTERMEDIATE,
                "Map protocols to OSI and TCP/IP layers\nCalculate CIDR subnets and routing tables\nContrast TCP congestion control with UDP\nTrace DNS and HTTPS request lifecycles",
                CourseStatus.PUBLISHED, "/thumbnails/networks.svg");

        createCourse(demoInstructor, "Cloud Architecture Foundations",
                "Draft course covering containerization, managed databases, observability, and zero-trust deployment fundamentals.",
                "Cloud & DevOps", DifficultyLevel.ADVANCED,
                "Architect resilient cloud deployments\nConfigure environment-based secrets safely",
                CourseStatus.DRAFT, "/thumbnails/cloud.svg");

        // Enroll demo cohort
        for (User stu : List.of(demoStudent, s2, s3, s4)) {
            enroll(dbms, stu);
            enroll(java, stu);
            enroll(networks, stu);
        }

        // 3. Original study materials & sections
        StudyMaterial dbmsMat = createMaterial(dbms, demoInstructor, "DBMS_Normalization_and_Transactions.pdf",
                "Database Normalization reduces data redundancy and prevents insertion, update, and deletion anomalies by organizing tables according to functional dependencies. "
                        + "First Normal Form (1NF) requires every column to contain atomic values with no repeating groups. "
                        + "Second Normal Form (2NF) removes partial dependencies on composite primary keys. "
                        + "Third Normal Form (3NF) removes transitive dependencies where non-key attributes depend on other non-key attributes. "
                        + "ACID transactions guarantee Atomicity, Consistency, Isolation, and Durability during concurrent database access. "
                        + "A B+ Tree index keeps all data pointers in sorted leaf nodes linked sequentially, enabling fast range queries and balanced O(log n) lookups.",
                List.of(
                        new SectionSeed(1, "Database Normalization", "Database Normalization reduces data redundancy and prevents insertion, update, and deletion anomalies by organizing tables according to functional dependencies. First Normal Form (1NF) requires atomic values. Second Normal Form (2NF) eliminates partial dependencies. Third Normal Form (3NF) eliminates transitive dependencies between non-key attributes."),
                        new SectionSeed(2, "ACID Transactions", "ACID transactions guarantee Atomicity, Consistency, Isolation, and Durability. Atomicity ensures a transaction executes completely or rolls back entirely. Isolation prevents dirty reads and inconsistent intermediate state across concurrent transactions."),
                        new SectionSeed(3, "Indexing with B+ Trees", "A B+ Tree index keeps all record pointers inside linked leaf nodes sorted by search key. This structure accelerates both exact lookups and range scans with logarithmic height.")
                ));

        StudyMaterial javaMat = createMaterial(java, demoInstructor, "Java_Fundamentals_Guide.docx",
                "Java is a strongly typed, object-oriented language running on the Java Virtual Machine (JVM). "
                        + "Variables and Data Types distinguish between primitive types (int, double, boolean, char) stored directly and reference types pointing to heap objects. "
                        + "Conditional Statements such as if-else and switch control branching logic based on boolean expressions. "
                        + "Loops (for, while, enhanced for-each) repeat execution until a termination condition becomes false. "
                        + "Arrays store fixed-size sequential elements of the same type indexed from zero, throwing ArrayIndexOutOfBoundsException when accessed out of range.",
                List.of(
                        new SectionSeed(1, "Variables and Data Types", "Java provides eight primitive data types including int, long, double, boolean, and char. Reference variables store addresses pointing to objects allocated on the heap."),
                        new SectionSeed(2, "Conditional Statements", "Conditional statements such as if-else and switch evaluate boolean or discrete expressions to select one execution branch. Using equals() compares String contents rather than object references."),
                        new SectionSeed(3, "Loops and Arrays", "A for loop is ideal when the iteration count is known, whereas a while loop repeats while a condition holds. Java arrays have a fixed length set at creation and use zero-based indexing; invalid indexes raise ArrayIndexOutOfBoundsException.")
                ));

        StudyMaterial netMat = createMaterial(networks, demoInstructor, "Computer_Networks_Core_Notes.pdf",
                "The OSI reference model separates networking into seven layers from Physical to Application. "
                        + "TCP is a connection-oriented transport protocol using a three-way handshake (SYN, SYN-ACK, ACK), sequence numbers, and acknowledgments to guarantee reliable ordered delivery. "
                        + "UDP is connectionless with minimal header overhead, making it suited for DNS lookups and real-time media. "
                        + "CIDR subnetting partitions IPv4 address spaces using prefix lengths such as /24.",
                List.of(
                        new SectionSeed(1, "OSI and TCP/IP Layers", "The OSI model defines seven layers: Physical, Data Link, Network, Transport, Session, Presentation, and Application. The Transport layer provides end-to-end communication."),
                        new SectionSeed(2, "TCP vs UDP", "TCP establishes reliability via a three-way handshake (SYN, SYN-ACK, ACK), retransmissions, and congestion control. UDP omits connection setup and guarantees lower latency for real-time traffic."),
                        new SectionSeed(3, "IP Addressing and Subnetting", "CIDR notation like 192.168.10.0/24 specifies the number of leading network bits. A /24 subnet supplies 256 total addresses and 254 usable host addresses.")
                ));

        createMaterial(dbms, demoInstructor, "SQL_Joins_and_Query_Optimization.pdf",
                "INNER JOIN returns rows matching key values in both tables, while LEFT OUTER JOIN preserves all left-table rows with NULL for unmatched columns. "
                        + "WHERE filters individual rows before grouping, whereas HAVING filters aggregated groups produced by GROUP BY. "
                        + "Composite indexes obey the leftmost prefix rule and help eliminate expensive full table scans. "
                        + "Window functions such as ROW_NUMBER(), RANK(), and LAG() compute metrics across related rows without collapsing the result set.",
                List.of(
                        new SectionSeed(1, "SQL Joins and Aggregations", "INNER JOIN returns rows matching key values in both tables. LEFT OUTER JOIN retains every row from the left table and fills unmatched right columns with NULL. WHERE filters rows before GROUP BY while HAVING filters aggregated groups."),
                        new SectionSeed(2, "Window Functions", "Window functions like ROW_NUMBER(), RANK(), and LAG() evaluate calculations across partitions of related rows without collapsing individual tuples."),
                        new SectionSeed(3, "Query Optimization", "Composite indexes obey the leftmost prefix rule so an index on (course_id, status) accelerates queries filtering by course_id alone or both columns. Mitigate ORM N+1 queries using JOIN FETCH, batch fetching, or DTO projections.")
                ));

        createMaterial(java, demoInstructor, "Java_OOP_and_Collections.pdf",
                "Encapsulation hides internal state behind private fields and exposes validated public methods. "
                        + "Polymorphism allows method overriding for runtime dynamic dispatch based on the actual object instance. "
                        + "Java try-with-resources automatically closes AutoCloseable resources such as streams and database connections. "
                        + "HashMap stores key-value pairs with average O(1) lookup time, whereas ArrayList offers resizable indexed storage.",
                List.of(
                        new SectionSeed(1, "OOP Principles", "Encapsulation protects internal state behind private fields. Inheritance reuses behavior via extends, while polymorphism enables runtime dynamic dispatch through overridden methods. Abstraction exposes contracts using interfaces and abstract classes."),
                        new SectionSeed(2, "Exception Handling", "Checked exceptions such as IOException must be declared or caught, while unchecked exceptions extend RuntimeException. Try-with-resources automatically closes streams and connections implementing AutoCloseable."),
                        new SectionSeed(3, "Collections Framework", "List implementations like ArrayList preserve order and resize dynamically. HashSet enforces uniqueness, and HashMap provides average O(1) hash-based key-value lookup.")
                ));

        createMaterial(networks, demoInstructor, "HTTP_TLS_and_DNS_Deep_Dive.docx",
                "DNS resolves human-readable domain names into IP addresses hierarchically via Root, TLD, and Authoritative name servers with TTL caching. "
                        + "HTTP GET is idempotent and read-only, while 401 indicates missing authentication and 403 indicates insufficient permissions. "
                        + "HTTPS uses TLS certificates and asymmetric key exchange to negotiate fast symmetric encryption protecting traffic from tampering.",
                List.of(
                        new SectionSeed(1, "DNS Resolution", "DNS translates domain names to IP addresses hierarchically using Root, TLD, and Authoritative name servers, caching entries according to their TTL."),
                        new SectionSeed(2, "HTTP Semantics", "GET is idempotent for reading resources while POST creates or triggers actions. Status codes distinguish 2xx success, 401 unauthenticated, 403 forbidden, and 5xx server failures."),
                        new SectionSeed(3, "TLS Encryption", "HTTPS secures HTTP using TLS certificates and asymmetric key exchange to negotiate symmetric session keys, preventing eavesdropping and man-in-the-middle tampering.")
                ));

        // 4. Grounded Questions (Approved + Draft for Instructor Review)
        List<Question> javaQs = List.of(
                createMcq(java, demoInstructor, "Variables and Data Types", DifficultyLevel.BEGINNER, javaMat, 1,
                        "Which category of types in Java stores actual values directly rather than object references?",
                        Map.of("A", "Primitive data types", "B", "Interface types", "C", "Collection classes", "D", "Abstract classes"),
                        "A", "Java primitive types (int, double, boolean, char, etc.) hold raw values directly.",
                        "Java provides eight primitive data types including int, long, double, boolean, and char."),
                createMcq(java, demoInstructor, "Variables and Data Types", DifficultyLevel.BEGINNER, javaMat, 1,
                        "Where are objects referenced by Java reference variables allocated?",
                        Map.of("A", "On the heap", "B", "Inside CPU flags", "C", "In the source file", "D", "In constant switch labels"),
                        "A", "Reference variables point to object instances allocated on the JVM heap.",
                        "Reference variables store addresses pointing to objects allocated on the heap."),
                createMcq(java, demoInstructor, "Conditional Statements", DifficultyLevel.BEGINNER, javaMat, 2,
                        "Which method correctly compares the text contents of two Java String objects?",
                        Map.of("A", "==", "B", "equals()", "C", "compare()", "D", "instanceof"),
                        "B", "equals() checks character content equality, whereas == compares object references.",
                        "Using equals() compares String contents rather than object references."),
                createMcq(java, demoInstructor, "Conditional Statements", DifficultyLevel.INTERMEDIATE, javaMat, 2,
                        "Which Java construct selects one branch from discrete values or conditions?",
                        Map.of("A", "if-else and switch", "B", "import and package", "C", "try-finally only", "D", "extends"),
                        "A", "Both if-else chains and switch statements provide branching control flow.",
                        "Conditional statements such as if-else and switch evaluate boolean or discrete expressions to select one execution branch."),
                createMcq(java, demoInstructor, "Loops and Arrays", DifficultyLevel.INTERMEDIATE, javaMat, 3,
                        "What exception is thrown when accessing an invalid index in a Java array?",
                        Map.of("A", "NullPointerException", "B", "ArithmeticException", "C", "ArrayIndexOutOfBoundsException", "D", "ClassCastException"),
                        "C", "Java enforces bounds checking and throws ArrayIndexOutOfBoundsException for out-of-range indices.",
                        "Java arrays have a fixed length set at creation and use zero-based indexing; invalid indexes raise ArrayIndexOutOfBoundsException."),
                createMcq(java, demoInstructor, "Loops and Arrays", DifficultyLevel.INTERMEDIATE, javaMat, 3,
                        "When is a for loop generally preferred over a while loop?",
                        Map.of("A", "When the iteration count is known beforehand", "B", "When no termination condition exists", "C", "Only for exception handling", "D", "Only inside interfaces"),
                        "A", "A for loop expresses initialization, condition, and update together when the count is known.",
                        "A for loop is ideal when the iteration count is known, whereas a while loop repeats while a condition holds.")
        );

        // One DRAFT AI question for instructor review workflow
        Question draftJava = createMcq(java, demoInstructor, "Loops and Arrays", DifficultyLevel.BEGINNER, javaMat, 3,
                "Can the length of a standard Java array be resized after it is created?",
                Map.of("A", "Yes, automatically", "B", "No, its length is fixed at creation", "C", "Only with a switch statement", "D", "Only for char arrays"),
                "B", "Standard Java arrays have fixed length once allocated.",
                "Java arrays have a fixed length set at creation and use zero-based indexing");
        draftJava.setReviewStatus(QuestionReviewStatus.DRAFT);
        questionRepo.save(draftJava);

        List<Question> dbmsQs = List.of(
                createMcq(dbms, demoInstructor, "Normalization", DifficultyLevel.INTERMEDIATE, dbmsMat, 1,
                        "Which normal form specifically eliminates transitive dependencies between non-key attributes?",
                        Map.of("A", "1NF", "B", "2NF", "C", "3NF", "D", "UNF"),
                        "C", "Third Normal Form removes transitive dependencies so non-key attributes depend only on the key.",
                        "Third Normal Form (3NF) eliminates transitive dependencies between non-key attributes."),
                createMcq(dbms, demoInstructor, "Normalization", DifficultyLevel.INTERMEDIATE, dbmsMat, 1,
                        "What does First Normal Form (1NF) require for every column in a table?",
                        Map.of("A", "Atomic values with no repeating groups", "B", "Only integer keys", "C", "Multiple nested tables", "D", "Encrypted text"),
                        "A", "1NF mandates atomicity in every cell.",
                        "First Normal Form (1NF) requires atomic values."),
                createMcq(dbms, demoInstructor, "ACID Transactions", DifficultyLevel.INTERMEDIATE, dbmsMat, 2,
                        "Which ACID property ensures a transaction executes completely or rolls back entirely?",
                        Map.of("A", "Atomicity", "B", "Isolation", "C", "Scalability", "D", "Normalization"),
                        "A", "Atomicity guarantees all-or-nothing execution.",
                        "Atomicity ensures a transaction executes completely or rolls back entirely."),
                createMcq(dbms, demoInstructor, "ACID Transactions", DifficultyLevel.INTERMEDIATE, dbmsMat, 2,
                        "Which anomaly does transaction Isolation primarily prevent?",
                        Map.of("A", "Dirty reads across concurrent transactions", "B", "Duplicate table names", "C", "Slow disk cabling", "D", "Missing CSS styles"),
                        "A", "Isolation shields concurrent transactions from seeing uncommitted intermediate changes.",
                        "Isolation prevents dirty reads and inconsistent intermediate state across concurrent transactions."),
                createMcq(dbms, demoInstructor, "Indexing", DifficultyLevel.ADVANCED, dbmsMat, 3,
                        "Why are B+ Trees especially effective for SQL range queries?",
                        Map.of("A", "All record pointers sit in sorted, linked leaf nodes", "B", "They disable primary keys", "C", "They store unsorted hash buckets", "D", "They avoid sorting entirely"),
                        "A", "Linked sorted leaf nodes allow fast sequential range scans after a logarithmic lookup.",
                        "A B+ Tree index keeps all record pointers inside linked leaf nodes sorted by search key. This structure accelerates both exact lookups and range scans with logarithmic height."),
                createMcq(dbms, demoInstructor, "Indexing", DifficultyLevel.INTERMEDIATE, dbmsMat, 3,
                        "What lookup time complexity does a balanced B+ Tree provide?",
                        Map.of("A", "O(n^2)", "B", "O(log n)", "C", "O(n!)", "D", "O(n)"),
                        "B", "Tree height grows logarithmically with number of indexed keys.",
                        "This structure accelerates both exact lookups and range scans with logarithmic height.")
        );

        List<Question> netQs = List.of(
                createMcq(networks, demoInstructor, "OSI Model", DifficultyLevel.BEGINNER, netMat, 1,
                        "How many layers are defined in the OSI reference model?",
                        Map.of("A", "4", "B", "5", "C", "7", "D", "8"),
                        "C", "The OSI model has seven layers from Physical to Application.",
                        "The OSI model defines seven layers: Physical, Data Link, Network, Transport, Session, Presentation, and Application."),
                createMcq(networks, demoInstructor, "TCP vs UDP", DifficultyLevel.INTERMEDIATE, netMat, 2,
                        "Which message sequence establishes a TCP connection?",
                        Map.of("A", "SYN, SYN-ACK, ACK", "B", "GET, POST, OK", "C", "FIN, RST, END", "D", "ACK, ACK, SYN"),
                        "A", "TCP uses a classic three-way handshake: SYN, SYN-ACK, ACK.",
                        "TCP establishes reliability via a three-way handshake (SYN, SYN-ACK, ACK), retransmissions, and congestion control."),
                createMcq(networks, demoInstructor, "TCP vs UDP", DifficultyLevel.INTERMEDIATE, netMat, 2,
                        "Why is UDP commonly chosen for DNS lookups and real-time media?",
                        Map.of("A", "It omits connection setup for lower latency", "B", "It guarantees zero packet loss", "C", "It enforces a four-way handshake", "D", "It runs only on Ethernet"),
                        "A", "UDP avoids handshake overhead and prioritizes low latency.",
                        "UDP omits connection setup and guarantees lower latency for real-time traffic."),
                createMcq(networks, demoInstructor, "IP Subnetting", DifficultyLevel.INTERMEDIATE, netMat, 3,
                        "How many usable host addresses are available in an IPv4 /24 subnet?",
                        Map.of("A", "256", "B", "254", "C", "128", "D", "512"),
                        "B", "A /24 subnet has 256 total addresses, minus network and broadcast addresses = 254 usable.",
                        "A /24 subnet supplies 256 total addresses and 254 usable host addresses.")
        );

        // 5. Published Assessments
        Assessment javaAssess = createAssessment(java, demoInstructor, "Java Fundamentals Quiz",
                "Test your command of Java data types, conditionals, loops, and arrays.",
                20, new BigDecimal("50.00"), 3, javaQs);
        Assessment dbmsAssess = createAssessment(dbms, demoInstructor, "DBMS Core Concepts Assessment",
                "Covers Normalization (1NF–3NF), ACID transaction guarantees, and B+ Tree indexing.",
                25, new BigDecimal("60.00"), 2, dbmsQs);
        Assessment netAssess = createAssessment(networks, demoInstructor, "Networking Protocols Checkpoint",
                "Evaluates OSI layers, TCP vs UDP reliability, and CIDR subnetting.",
                20, new BigDecimal("50.00"), 3, netQs);

        // 6. Seed realistic attempts for rich Learning Gap Analyzer & Class Performance Heatmap
        // Aarav (demo student): 66.7% on Java (strong Variables, developing Conditionals, weak Loops & Arrays)
        seedAttempt(javaAssess, demoStudent, Map.of(0, true, 1, true, 2, true, 3, false, 4, false, 5, false), 7);
        // Aarav DBMS: 66.7% (weak Normalization, strong ACID, developing Indexing)
        seedAttempt(dbmsAssess, demoStudent, Map.of(0, false, 1, false, 2, true, 3, true, 4, true, 5, true), 4);
        // Note: netAssess left OPEN/UPCOMING for Aarav so student can attempt it live!

        // Cohort attempts for meaningful class heatmap
        seedAttempt(javaAssess, s2, Map.of(0, true, 1, true, 2, true, 3, true, 4, true, 5, false), 6);
        seedAttempt(javaAssess, s3, Map.of(0, true, 1, false, 2, true, 3, false, 4, false, 5, false), 5);
        seedAttempt(javaAssess, s4, Map.of(0, true, 1, true, 2, true, 3, true, 4, true, 5, true), 3);

        seedAttempt(dbmsAssess, s2, Map.of(0, true, 1, true, 2, true, 3, true, 4, false, 5, true), 5);
        seedAttempt(dbmsAssess, s3, Map.of(0, false, 1, true, 2, false, 3, true, 4, false, 5, false), 4);
        seedAttempt(dbmsAssess, s4, Map.of(0, true, 1, true, 2, true, 3, true, 4, true, 5, true), 2);

        seedAttempt(netAssess, s2, Map.of(0, true, 1, true, 2, true, 3, true), 3);
        seedAttempt(netAssess, s3, Map.of(0, true, 1, false, 2, true, 3, false), 2);
        seedAttempt(netAssess, s4, Map.of(0, true, 1, true, 2, false, 3, true), 1);

        // Seed a completed practice session for student history
        PracticeSession ps = new PracticeSession();
        ps.setStudent(demoStudent);
        ps.setCourse(dbms);
        ps.setTopicName("ACID Transactions");
        ps.setReason("Completed revision on transaction atomicity and isolation.");
        ps.setStatus("COMPLETED");
        ps.setQuestionIdsJson("[]");
        ps.setTotalQuestions(2);
        ps.setCorrectCount(2);
        ps.setScorePercentage(new BigDecimal("100.00"));
        ps.setDemo(true);
        ps.setCreatedAt(Instant.now().minus(2, ChronoUnit.DAYS));
        ps.setCompletedAt(Instant.now().minus(2, ChronoUnit.DAYS).plus(5, ChronoUnit.MINUTES));
        practiceRepo.save(ps);

        // 7. Notifications
        saveNotif(demoStudent, "Recommended Practice Ready",
                "Your recent Java quiz shows Loops and Arrays needs more practice. Try a targeted practice set.",
                "RECOMMENDATION", "/student/practice");
        saveNotif(demoStudent, "Upcoming Assessment",
                "\"Networking Protocols Checkpoint\" is open in Computer Networks.",
                "NEW_ASSESSMENT", "/student/assessments/" + netAssess.getId());
        saveNotif(demoInstructor, "Draft Question Pending Review",
                "1 AI-generated question in Java Programming is waiting for your approval.",
                "REVIEW_NEEDED", "/instructor/question-review");
        saveNotif(demoAdmin, "Pending Instructor Application",
                "Prof. Rohan Kulkarni is awaiting instructor approval.",
                "APPROVAL_PENDING", "/admin/instructor-requests");

        auditService.log(demoAdmin, "DEMO_ENVIRONMENT_SEEDED", "System", "demo", "Initialized isolated Learnova demo dataset");
        auditService.log(demoInstructor, "ASSESSMENT_PUBLISHED", "Assessment", dbmsAssess.getId(), "Published DBMS Core Concepts Assessment");
        auditService.log(demoInstructor, "MATERIAL_UPLOADED", "StudyMaterial", javaMat.getId(), "Uploaded Java_Fundamentals_Guide.docx");
        log.info("Learnova demo dataset ready.");
    }

    private User createUser(String name, String email, String rawPass, Role role, AccountStatus status,
                            String inst, String extId, boolean demo) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email.trim().toLowerCase());
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setRole(role);
        u.setStatus(status);
        u.setInstitution(inst);
        u.setExternalId(extId);
        u.setEmailVerified(true);
        u.setEmailVerifiedAt(Instant.now().minus(30, ChronoUnit.DAYS));
        u.setDemo(demo);
        return userRepo.save(u);
    }

    private Course createCourse(User instructor, String title, String desc, String cat, DifficultyLevel diff,
                                String objectives, CourseStatus status, String thumb) {
        Course c = new Course();
        c.setInstructor(instructor);
        c.setTitle(title);
        c.setDescription(desc);
        c.setCategory(cat);
        c.setDifficulty(diff);
        c.setLearningObjectives(objectives);
        c.setStatus(status);
        c.setThumbnailUrl(thumb);
        c.setDemo(true);
        return courseRepo.save(c);
    }

    private void enroll(Course c, User stu) {
        Enrollment e = new Enrollment();
        e.setCourse(c);
        e.setStudent(stu);
        e.setStatus("ACTIVE");
        e.setEnrolledAt(Instant.now().minus(12, ChronoUnit.DAYS));
        enrollmentRepo.save(e);
    }

    private record SectionSeed(int page, String heading, String content) {}

    private StudyMaterial createMaterial(Course c, User inst, String name, String fullText, List<SectionSeed> sections) {
        StudyMaterial m = new StudyMaterial();
        m.setCourse(c);
        m.setInstructor(inst);
        m.setOriginalFilename(name);
        m.setStoredFilename("demo-" + UUID.randomUUID() + (name.endsWith(".pdf") ? ".pdf" : ".docx"));
        m.setContentType(name.endsWith(".pdf") ? "application/pdf"
                : "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
        m.setFileType(name.endsWith(".pdf") ? "PDF" : "DOCX");
        m.setFileSize(Math.max(48_000, fullText.length() * 64L));
        m.setProcessingStatus(ProcessingStatus.READY);
        m.setExtractedText(fullText);
        m.setPageCount(sections.size());
        m.setDemo(true);
        m = materialRepo.save(m);

        int idx = 0;
        for (SectionSeed s : sections) {
            DocumentSection ds = new DocumentSection();
            ds.setMaterial(m);
            ds.setSectionIndex(idx++);
            ds.setPageNumber(s.page());
            ds.setHeading(s.heading());
            ds.setContent(s.content());
            ds.setCharCount(s.content().length());
            sectionRepo.save(ds);
        }
        return m;
    }

    private Question createMcq(Course c, User inst, String topicName, DifficultyLevel diff,
                               StudyMaterial mat, int page, String text,
                               Map<String, String> opts, String correctKey,
                               String explanation, String excerpt) {
        Topic t = topicRepo.findByCourseIdAndNameIgnoreCase(c.getId(), topicName)
                .orElseGet(() -> {
                    Topic nt = new Topic();
                    nt.setCourse(c);
                    nt.setName(topicName);
                    return topicRepo.save(nt);
                });
        Question q = new Question();
        q.setCourse(c);
        q.setInstructor(inst);
        q.setTopic(t);
        q.setTopicName(t.getName());
        q.setQuestionText(text);
        q.setQuestionType(QuestionType.MULTIPLE_CHOICE);
        q.setDifficulty(diff);
        q.setCorrectAnswer(correctKey);
        q.setExplanation(explanation);
        q.setMarks(BigDecimal.ONE);
        q.setReviewStatus(QuestionReviewStatus.APPROVED);
        q.setAiGenerated(true);
        q.setEvidenceVerified(true);
        q.setDemo(true);

        int order = 0;
        for (String key : List.of("A", "B", "C", "D")) {
            if (!opts.containsKey(key)) continue;
            QuestionOption o = new QuestionOption();
            o.setQuestion(q);
            o.setOptionKey(key);
            o.setOptionText(opts.get(key));
            o.setOptionOrder(order++);
            o.setCorrect(key.equals(correctKey));
            q.getOptions().add(o);
        }
        QuestionSource src = new QuestionSource();
        src.setQuestion(q);
        src.setMaterialId(mat.getId());
        src.setDocumentName(mat.getOriginalFilename());
        src.setPageNumber(page);
        src.setSectionHeading(topicName);
        src.setExcerpt(excerpt);
        src.setVerified(true);
        src.setVerificationNote("Verified verbatim excerpt in source document.");
        q.getSources().add(src);
        return questionRepo.save(q);
    }

    private Assessment createAssessment(Course c, User inst, String title, String desc,
                                        int duration, BigDecimal passing, int maxAttempts, List<Question> qs) {
        Assessment a = new Assessment();
        a.setCourse(c);
        a.setInstructor(inst);
        a.setTitle(title);
        a.setDescription(desc);
        a.setInstructions("Read each question carefully. Your answers are autosaved continuously and graded on submission.");
        a.setDurationMinutes(duration);
        a.setPassingPercentage(passing);
        a.setMaxAttempts(maxAttempts);
        a.setShuffleQuestions(true);
        a.setShuffleOptions(true);
        a.setStatus(AssessmentStatus.PUBLISHED);
        a.setDemo(true);
        BigDecimal total = BigDecimal.ZERO;
        int order = 0;
        for (Question q : qs) {
            AssessmentQuestion aq = new AssessmentQuestion();
            aq.setAssessment(a);
            aq.setQuestionId(q.getId());
            aq.setQuestionOrder(order++);
            aq.setMarks(q.getMarks());
            aq.setSnapshotText(q.getQuestionText());
            aq.setSnapshotType(q.getQuestionType());
            aq.setSnapshotDifficulty(q.getDifficulty());
            aq.setSnapshotTopic(q.getTopicName());
            aq.setSnapshotCorrectAnswer(q.getCorrectAnswer());
            aq.setSnapshotExplanation(q.getExplanation());
            try {
                aq.setSnapshotOptionsJson(objectMapper.writeValueAsString(
                        q.getOptions().stream().map(o -> Map.of("key", o.getOptionKey(), "text", o.getOptionText())).toList()));
                aq.setSnapshotSourceJson(objectMapper.writeValueAsString(
                        q.getSources().stream().map(s -> Map.of(
                                "documentName", s.getDocumentName(),
                                "pageNumber", s.getPageNumber() == null ? 0 : s.getPageNumber(),
                                "sectionHeading", s.getSectionHeading() == null ? "" : s.getSectionHeading(),
                                "excerpt", s.getExcerpt(),
                                "verified", s.isVerified()
                        )).toList()));
            } catch (Exception ignored) {}
            a.getQuestions().add(aq);
            total = total.add(q.getMarks());
        }
        a.setTotalMarks(total);
        return assessmentRepo.save(a);
    }

    private void seedAttempt(Assessment a, User stu, Map<Integer, Boolean> outcomes, int daysAgo) {
        Instant started = Instant.now().minus(daysAgo, ChronoUnit.DAYS);
        Instant submitted = started.plus(Duration.ofMinutes(12));
        AssessmentAttempt att = new AssessmentAttempt();
        att.setAssessment(a);
        att.setStudent(stu);
        att.setAttemptNumber(1);
        att.setStatus(AttemptStatus.GRADED);
        att.setStartedAt(started);
        att.setExpiresAt(started.plus(Duration.ofMinutes(a.getDurationMinutes())));
        att.setSubmittedAt(submitted);
        att.setTimeTakenSeconds(720);
        att.setTotalMarks(a.getTotalMarks());
        att.setDemo(true);
        att = attemptRepo.save(att);

        int correct = 0, incorrect = 0;
        BigDecimal score = BigDecimal.ZERO;
        List<AssessmentQuestion> qs = a.getQuestions();
        for (int i = 0; i < qs.size(); i++) {
            AssessmentQuestion aq = qs.get(i);
            boolean right = outcomes.getOrDefault(i, false);
            AttemptAnswer aa = new AttemptAnswer();
            aa.setAttempt(att);
            aa.setAssessmentQuestion(aq);
            aa.setAnswerText(right ? aq.getSnapshotCorrectAnswer() : pickWrongKey(aq.getSnapshotCorrectAnswer()));
            aa.setCorrect(right);
            aa.setMarksAwarded(right ? aq.getMarks() : BigDecimal.ZERO);
            aa.setGradedStatus("AUTO_GRADED");
            answerRepo.save(aa);

            if (right) {
                correct++;
                score = score.add(aq.getMarks());
            } else {
                incorrect++;
            }
            updateMastery(stu, a.getCourse(), aq.getSnapshotTopic(), right, submitted);
        }
        BigDecimal pct = MasteryCalculator.computeScore(correct, qs.size());
        att.setScore(score);
        att.setCorrectCount(correct);
        att.setIncorrectCount(incorrect);
        att.setUnansweredCount(0);
        att.setPercentage(pct);
        att.setPassed(pct.compareTo(a.getPassingPercentage()) >= 0);
        attemptRepo.save(att);
    }

    private void updateMastery(User stu, Course c, String topic, boolean right, Instant at) {
        StudentTopicMastery m = masteryRepo
                .findByStudentIdAndCourseIdAndTopicNameIgnoreCase(stu.getId(), c.getId(), topic)
                .orElseGet(() -> {
                    StudentTopicMastery nm = new StudentTopicMastery();
                    nm.setStudent(stu);
                    nm.setCourse(c);
                    nm.setTopicName(topic);
                    return nm;
                });
        m.setTotalAnswered(m.getTotalAnswered() + 1);
        if (right) m.setCorrectCount(m.getCorrectCount() + 1);
        BigDecimal score = MasteryCalculator.computeScore(m.getCorrectCount(), m.getTotalAnswered());
        m.setMasteryScore(score);
        m.setMasteryLevel(MasteryCalculator.classify(score, m.getTotalAnswered()));
        m.setLastAssessedAt(at);
        masteryRepo.save(m);
    }

    private void saveNotif(User recipient, String title, String msg, String type, String link) {
        Notification n = new Notification();
        n.setRecipient(recipient);
        n.setTitle(title);
        n.setMessage(msg);
        n.setType(type);
        n.setLinkUrl(link);
        n.setDemo(true);
        notifRepo.save(n);
    }

    private String pickWrongKey(String correct) {
        for (String k : List.of("A", "B", "C", "D")) {
            if (!k.equalsIgnoreCase(correct)) return k;
        }
        return "FALSE";
    }
}
