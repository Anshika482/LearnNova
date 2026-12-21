import {
  Assessment, AuditLogEntry, Course, DemoConfig, InstructorApprovalRequest,
  NotificationItem, Question, StudyMaterial, User,
} from '../types';

const now = Date.now();
const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

export const DEMO_CONFIG_MOCK: DemoConfig = {
  enabled: true,
  localDevEmail: true,
  aiProvider: 'local-preview',
  accounts: [
    {
      role: 'STUDENT',
      title: 'Student Demo',
      description: 'Explore courses, attempt timed assessments, track mastery, and launch personalized practice.',
      email: 'student.demo@learnova.app',
      password: 'DemoStudent!2026',
    },
    {
      role: 'INSTRUCTOR',
      title: 'Instructor Demo',
      description: 'Manage courses, upload documents, generate AI quizzes, inspect evidence, and view heatmaps.',
      email: 'instructor.demo@learnova.app',
      password: 'DemoInstructor!2026',
    },
    {
      role: 'ADMIN',
      title: 'Admin Demo',
      description: 'Review instructor applications, manage user accounts, and monitor audit activity.',
      email: 'admin.demo@learnova.app',
      password: 'DemoAdmin!2026',
    },
  ],
};

export const mockUsers: User[] = [
  {
    id: 1, fullName: 'Maya Krishnan', email: 'admin.demo@learnova.app', role: 'ADMIN',
    status: 'ACTIVE', institution: 'Learnova Platform Ops', externalId: 'ADM-001',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(45),
  },
  {
    id: 2, fullName: 'Dr. Elena Vance', email: 'instructor.demo@learnova.app', role: 'INSTRUCTOR',
    status: 'ACTIVE', institution: 'Institute of Computing Sciences', externalId: 'FAC-104',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(40),
  },
  {
    id: 3, fullName: 'Aarav Mehta', email: 'student.demo@learnova.app', role: 'STUDENT',
    status: 'ACTIVE', institution: 'Institute of Computing Sciences', externalId: 'STU-2026-01',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(35),
  },
  {
    id: 4, fullName: 'Priya Nair', email: 'priya.demo@learnova.app', role: 'STUDENT',
    status: 'ACTIVE', institution: 'Institute of Computing Sciences', externalId: 'STU-2026-02',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(32),
  },
  {
    id: 5, fullName: 'Liam Carter', email: 'liam.demo@learnova.app', role: 'STUDENT',
    status: 'ACTIVE', institution: 'Institute of Computing Sciences', externalId: 'STU-2026-03',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(29),
  },
  {
    id: 6, fullName: 'Sofia Morales', email: 'sofia.demo@learnova.app', role: 'STUDENT',
    status: 'ACTIVE', institution: 'Institute of Computing Sciences', externalId: 'STU-2026-04',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(25),
  },
  {
    id: 7, fullName: 'Prof. Rohan Kulkarni', email: 'rohan.pending.demo@learnova.app', role: 'INSTRUCTOR',
    status: 'PENDING_INSTRUCTOR_APPROVAL', institution: 'National Technical University', externalId: 'FAC-219',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(3),
  },
  {
    id: 8, fullName: 'Dr. Kavita Rao', email: 'kavita.pending.demo@learnova.app', role: 'INSTRUCTOR',
    status: 'PENDING_INSTRUCTOR_APPROVAL', institution: 'State Engineering College', externalId: 'FAC-231',
    emailVerified: true, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: daysAgo(1),
  },
];

let courses: Course[] = [
  {
    id: 1, instructorId: 2, instructorName: 'Dr. Elena Vance',
    title: 'Database Management Systems',
    description: 'Master relational modeling, SQL querying, normalization (1NF–BCNF), indexing, ACID transactions, and concurrency control with grounded quizzes.',
    category: 'Computer Science', difficulty: 'INTERMEDIATE',
    learningObjectives: 'Design normalized relational schemas\nWrite complex SQL joins and aggregations\nExplain ACID properties and isolation levels\nEvaluate B+ tree indexing strategies',
    thumbnailUrl: '/thumbnails/dbms.svg', status: 'PUBLISHED',
    enrollmentCount: 28, materialCount: 3, assessmentCount: 2, enrolled: true,
    topics: [{ id: 1, name: 'Normalization' }, { id: 2, name: 'ACID Transactions' }, { id: 3, name: 'Indexing' }, { id: 4, name: 'SQL Joins' }],
    createdAt: daysAgo(30), updatedAt: daysAgo(2),
  },
  {
    id: 2, instructorId: 2, instructorName: 'Dr. Elena Vance',
    title: 'Java Programming',
    description: 'Build rock-solid Java foundations covering variables, data types, control flow, loops, arrays, object-oriented programming, and exceptions.',
    category: 'Programming', difficulty: 'BEGINNER',
    learningObjectives: 'Use primitive and reference types effectively\nApply conditionals, loops, and arrays\nDesign modular classes using OOP principles\nHandle runtime exceptions cleanly',
    thumbnailUrl: '/thumbnails/java.svg', status: 'PUBLISHED',
    enrollmentCount: 42, materialCount: 2, assessmentCount: 2, enrolled: true,
    topics: [{ id: 5, name: 'Variables and Data Types' }, { id: 6, name: 'Conditional Statements' }, { id: 7, name: 'Loops and Arrays' }],
    createdAt: daysAgo(26), updatedAt: daysAgo(1),
  },
  {
    id: 3, instructorId: 2, instructorName: 'Dr. Elena Vance',
    title: 'Computer Networks',
    description: 'Understand the modern internet from the OSI and TCP/IP models through CIDR subnetting, routing protocols, TCP reliability, and HTTPS/TLS.',
    category: 'Systems & Networking', difficulty: 'INTERMEDIATE',
    learningObjectives: 'Map protocols to OSI and TCP/IP layers\nCalculate CIDR subnets and routing tables\nContrast TCP congestion control with UDP\nTrace DNS and HTTPS request lifecycles',
    thumbnailUrl: '/thumbnails/networks.svg', status: 'PUBLISHED',
    enrollmentCount: 19, materialCount: 2, assessmentCount: 1, enrolled: true,
    topics: [{ id: 8, name: 'OSI Model' }, { id: 9, name: 'TCP vs UDP' }, { id: 10, name: 'IP Subnetting' }],
    createdAt: daysAgo(20), updatedAt: daysAgo(3),
  },
  {
    id: 4, instructorId: 2, instructorName: 'Dr. Elena Vance',
    title: 'Cloud Architecture Foundations',
    description: 'Containerization, managed relational databases, observability, secrets management, and resilient cloud deployment fundamentals.',
    category: 'Cloud & DevOps', difficulty: 'ADVANCED',
    learningObjectives: 'Architect resilient cloud deployments\nConfigure environment-based secrets safely',
    thumbnailUrl: '/thumbnails/cloud.svg', status: 'DRAFT',
    enrollmentCount: 0, materialCount: 1, assessmentCount: 0, enrolled: false,
    topics: [{ id: 11, name: 'Containers' }, { id: 12, name: 'Deployment' }],
    createdAt: daysAgo(10), updatedAt: daysAgo(1),
  },
];

let materials: StudyMaterial[] = [
  { id: 1, courseId: 1, courseTitle: 'Database Management Systems', originalFilename: 'DBMS_Normalization_and_Transactions.pdf', fileType: 'PDF', fileSize: 428000, processingStatus: 'READY', pageCount: 12, sectionCount: 6, createdAt: daysAgo(14), updatedAt: daysAgo(14) },
  { id: 2, courseId: 1, courseTitle: 'Database Management Systems', originalFilename: 'BPlus_Tree_Indexing_Lecture.pdf', fileType: 'PDF', fileSize: 312000, processingStatus: 'READY', pageCount: 8, sectionCount: 4, createdAt: daysAgo(9), updatedAt: daysAgo(9) },
  { id: 3, courseId: 2, courseTitle: 'Java Programming', originalFilename: 'Java_Fundamentals_Guide.docx', fileType: 'DOCX', fileSize: 284000, processingStatus: 'READY', pageCount: 9, sectionCount: 5, createdAt: daysAgo(11), updatedAt: daysAgo(11) },
  { id: 4, courseId: 3, courseTitle: 'Computer Networks', originalFilename: 'Computer_Networks_Core_Notes.pdf', fileType: 'PDF', fileSize: 512000, processingStatus: 'READY', pageCount: 15, sectionCount: 7, createdAt: daysAgo(7), updatedAt: daysAgo(7) },
];

let questions: Question[] = [
  {
    id: 1, courseId: 1, courseTitle: 'Database Management Systems', topicName: 'Normalization',
    questionText: 'Which normal form specifically eliminates transitive dependencies between non-key attributes?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'INTERMEDIATE', correctAnswer: 'C',
    explanation: 'Third Normal Form removes transitive dependencies so non-key attributes depend only on the key.',
    marks: 1, reviewStatus: 'APPROVED', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: '1NF', isCorrect: false },
      { optionKey: 'B', optionText: '2NF', isCorrect: false },
      { optionKey: 'C', optionText: '3NF', isCorrect: true },
      { optionKey: 'D', optionText: 'UNF', isCorrect: false },
    ],
    sources: [{ documentName: 'DBMS_Normalization_and_Transactions.pdf', pageNumber: 1, sectionHeading: 'Database Normalization', excerpt: 'Third Normal Form (3NF) eliminates transitive dependencies between non-key attributes.', verified: true, verificationNote: 'Verified verbatim excerpt in source document.' }],
    createdAt: daysAgo(12), updatedAt: daysAgo(11),
  },
  {
    id: 2, courseId: 1, courseTitle: 'Database Management Systems', topicName: 'Normalization',
    questionText: 'What does First Normal Form (1NF) require for every column in a table?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'BEGINNER', correctAnswer: 'A',
    explanation: '1NF mandates atomicity in every cell with no repeating groups.',
    marks: 1, reviewStatus: 'APPROVED', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: 'Atomic values with no repeating groups', isCorrect: true },
      { optionKey: 'B', optionText: 'Only integer primary keys', isCorrect: false },
      { optionKey: 'C', optionText: 'Nested arrays inside cells', isCorrect: false },
      { optionKey: 'D', optionText: 'Encrypted text blobs', isCorrect: false },
    ],
    sources: [{ documentName: 'DBMS_Normalization_and_Transactions.pdf', pageNumber: 1, sectionHeading: 'Database Normalization', excerpt: 'First Normal Form (1NF) requires atomic values with no repeating groups.', verified: true, verificationNote: 'Verified verbatim excerpt.' }],
    createdAt: daysAgo(12), updatedAt: daysAgo(11),
  },
  {
    id: 3, courseId: 1, courseTitle: 'Database Management Systems', topicName: 'ACID Transactions',
    questionText: 'Which ACID property ensures a transaction executes completely or rolls back entirely?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'INTERMEDIATE', correctAnswer: 'A',
    explanation: 'Atomicity guarantees all-or-nothing execution across failures.',
    marks: 1, reviewStatus: 'APPROVED', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: 'Atomicity', isCorrect: true },
      { optionKey: 'B', optionText: 'Isolation', isCorrect: false },
      { optionKey: 'C', optionText: 'Normalization', isCorrect: false },
      { optionKey: 'D', optionText: 'Redundancy', isCorrect: false },
    ],
    sources: [{ documentName: 'DBMS_Normalization_and_Transactions.pdf', pageNumber: 4, sectionHeading: 'ACID Transactions', excerpt: 'Atomicity ensures a transaction executes completely or rolls back entirely.', verified: true, verificationNote: 'Verified verbatim excerpt.' }],
    createdAt: daysAgo(10), updatedAt: daysAgo(10),
  },
  {
    id: 4, courseId: 1, courseTitle: 'Database Management Systems', topicName: 'Indexing',
    questionText: 'Why are B+ Trees especially effective for SQL range queries?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'ADVANCED', correctAnswer: 'A',
    explanation: 'Sorted, sequentially linked leaf nodes support fast sequential range scans after logarithmic lookup.',
    marks: 1, reviewStatus: 'APPROVED', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: 'All record pointers sit in sorted, linked leaf nodes', isCorrect: true },
      { optionKey: 'B', optionText: 'They disable primary key checks', isCorrect: false },
      { optionKey: 'C', optionText: 'They store unsorted hash buckets', isCorrect: false },
      { optionKey: 'D', optionText: 'They prevent JOIN operations', isCorrect: false },
    ],
    sources: [{ documentName: 'BPlus_Tree_Indexing_Lecture.pdf', pageNumber: 2, sectionHeading: 'Indexing with B+ Trees', excerpt: 'A B+ Tree index keeps all record pointers inside linked leaf nodes sorted by search key.', verified: true, verificationNote: 'Verified verbatim excerpt.' }],
    createdAt: daysAgo(8), updatedAt: daysAgo(8),
  },
  {
    id: 5, courseId: 2, courseTitle: 'Java Programming', topicName: 'Loops and Arrays',
    questionText: 'What exception is thrown when accessing an invalid index in a Java array?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'INTERMEDIATE', correctAnswer: 'C',
    explanation: 'Java enforces bounds checking at runtime and raises ArrayIndexOutOfBoundsException.',
    marks: 1, reviewStatus: 'APPROVED', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: 'NullPointerException', isCorrect: false },
      { optionKey: 'B', optionText: 'ArithmeticException', isCorrect: false },
      { optionKey: 'C', optionText: 'ArrayIndexOutOfBoundsException', isCorrect: true },
      { optionKey: 'D', optionText: 'ClassCastException', isCorrect: false },
    ],
    sources: [{ documentName: 'Java_Fundamentals_Guide.docx', pageNumber: 6, sectionHeading: 'Loops and Arrays', excerpt: 'Java arrays have a fixed length set at creation and use zero-based indexing; invalid indexes raise ArrayIndexOutOfBoundsException.', verified: true, verificationNote: 'Verified verbatim excerpt.' }],
    createdAt: daysAgo(9), updatedAt: daysAgo(9),
  },
  {
    id: 6, courseId: 2, courseTitle: 'Java Programming', topicName: 'Loops and Arrays',
    questionText: 'Can the length of a standard Java array be resized dynamically after creation?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'BEGINNER', correctAnswer: 'B',
    explanation: 'Standard Java arrays are fixed-size once allocated; use ArrayList for dynamic resizing.',
    marks: 1, reviewStatus: 'DRAFT', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: 'Yes, it doubles automatically', isCorrect: false },
      { optionKey: 'B', optionText: 'No, its length is fixed at creation', isCorrect: true },
      { optionKey: 'C', optionText: 'Only for char arrays', isCorrect: false },
      { optionKey: 'D', optionText: 'Only inside switch blocks', isCorrect: false },
    ],
    sources: [{ documentName: 'Java_Fundamentals_Guide.docx', pageNumber: 6, sectionHeading: 'Loops and Arrays', excerpt: 'Java arrays have a fixed length set at creation and use zero-based indexing.', verified: true, verificationNote: 'Verified verbatim excerpt in source document.' }],
    createdAt: daysAgo(2), updatedAt: daysAgo(2),
  },
  {
    id: 7, courseId: 3, courseTitle: 'Computer Networks', topicName: 'TCP vs UDP',
    questionText: 'Which three-way handshake sequence establishes a reliable TCP connection?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'INTERMEDIATE', correctAnswer: 'A',
    explanation: 'TCP uses SYN, SYN-ACK, and ACK to synchronize sequence numbers.',
    marks: 1, reviewStatus: 'APPROVED', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: 'SYN, SYN-ACK, ACK', isCorrect: true },
      { optionKey: 'B', optionText: 'GET, POST, OK', isCorrect: false },
      { optionKey: 'C', optionText: 'FIN, RST, END', isCorrect: false },
      { optionKey: 'D', optionText: 'ACK, ACK, SYN', isCorrect: false },
    ],
    sources: [{ documentName: 'Computer_Networks_Core_Notes.pdf', pageNumber: 4, sectionHeading: 'TCP vs UDP', excerpt: 'TCP establishes reliability via a three-way handshake (SYN, SYN-ACK, ACK).', verified: true, verificationNote: 'Verified verbatim excerpt.' }],
    createdAt: daysAgo(6), updatedAt: daysAgo(6),
  },
  {
    id: 8, courseId: 3, courseTitle: 'Computer Networks', topicName: 'IP Subnetting',
    questionText: 'How many usable host addresses exist in an IPv4 /24 subnet?',
    questionType: 'MULTIPLE_CHOICE', difficulty: 'INTERMEDIATE', correctAnswer: 'B',
    explanation: '256 total addresses minus the network and broadcast addresses leaves 254 usable hosts.',
    marks: 1, reviewStatus: 'DRAFT', aiGenerated: true, evidenceVerified: true,
    options: [
      { optionKey: 'A', optionText: '256', isCorrect: false },
      { optionKey: 'B', optionText: '254', isCorrect: true },
      { optionKey: 'C', optionText: '128', isCorrect: false },
      { optionKey: 'D', optionText: '512', isCorrect: false },
    ],
    sources: [{ documentName: 'Computer_Networks_Core_Notes.pdf', pageNumber: 9, sectionHeading: 'IP Subnetting', excerpt: 'A /24 subnet supplies 256 total addresses and 254 usable host addresses.', verified: true, verificationNote: 'Verified verbatim excerpt.' }],
    createdAt: daysAgo(1), updatedAt: daysAgo(1),
  },
];

let assessments: Assessment[] = [
  {
    id: 1, courseId: 2, courseTitle: 'Java Programming', title: 'Java Fundamentals Quiz',
    description: 'Evaluates primitive types, conditionals, loops, and fixed-size arrays.',
    instructions: 'Answers autosave continuously. Timer is server-enforced.',
    durationMinutes: 20, totalMarks: 6, passingPercentage: 50, maxAttempts: 3,
    shuffleQuestions: true, shuffleOptions: true, resultVisibility: 'IMMEDIATE',
    explanationVisibility: 'AFTER_SUBMIT', status: 'PUBLISHED', practice: false,
    questionCount: 6, attemptsUsed: 1, latestAttemptId: 101, latestPercentage: 66.7, createdAt: daysAgo(10),
  },
  {
    id: 2, courseId: 1, courseTitle: 'Database Management Systems', title: 'DBMS Core Concepts Assessment',
    description: 'Covers 1NF–3NF normalization, ACID guarantees, and B+ Tree indexing.',
    instructions: 'Complete all questions before the timer expires.',
    durationMinutes: 25, totalMarks: 6, passingPercentage: 60, maxAttempts: 2,
    shuffleQuestions: true, shuffleOptions: true, resultVisibility: 'IMMEDIATE',
    explanationVisibility: 'AFTER_SUBMIT', status: 'PUBLISHED', practice: false,
    questionCount: 6, attemptsUsed: 1, latestAttemptId: 102, latestPercentage: 75.0, createdAt: daysAgo(7),
  },
  {
    id: 3, courseId: 3, courseTitle: 'Computer Networks', title: 'Networking Protocols Checkpoint',
    description: 'Checks OSI layers, TCP three-way handshake, UDP latency, and CIDR subnetting.',
    instructions: 'Read each question carefully. Results release immediately upon submission.',
    durationMinutes: 15, totalMarks: 4, passingPercentage: 50, maxAttempts: 3,
    shuffleQuestions: true, shuffleOptions: true, resultVisibility: 'IMMEDIATE',
    explanationVisibility: 'AFTER_SUBMIT', status: 'PUBLISHED', practice: false,
    questionCount: 4, attemptsUsed: 0, createdAt: daysAgo(3),
  },
];

let approvals: InstructorApprovalRequest[] = [
  { id: 1, userId: 7, fullName: 'Prof. Rohan Kulkarni', email: 'rohan.pending.demo@learnova.app', institution: 'National Technical University', instructorCode: 'FAC-219', status: 'PENDING', createdAt: daysAgo(3) },
  { id: 2, userId: 8, fullName: 'Dr. Kavita Rao', email: 'kavita.pending.demo@learnova.app', institution: 'State Engineering College', instructorCode: 'FAC-231', status: 'PENDING', createdAt: daysAgo(1) },
  { id: 3, userId: 2, fullName: 'Dr. Elena Vance', email: 'instructor.demo@learnova.app', institution: 'Institute of Computing Sciences', instructorCode: 'FAC-104', status: 'APPROVED', reviewNote: 'Verified faculty credentials.', reviewedByName: 'Maya Krishnan', reviewedAt: daysAgo(35), createdAt: daysAgo(38) },
];

let notifications: NotificationItem[] = [
  { id: 1, title: 'Recommended Practice Ready', message: 'Your recent Java quiz shows Loops and Arrays needs more practice. Try a targeted 5-question session.', type: 'RECOMMENDATION', linkUrl: '/student/practice', read: false, createdAt: daysAgo(1) },
  { id: 2, title: 'Upcoming Assessment', message: '"Networking Protocols Checkpoint" is open in Computer Networks.', type: 'NEW_ASSESSMENT', linkUrl: '/student/assessments/3', read: false, createdAt: daysAgo(2) },
  { id: 3, title: 'Draft Questions Awaiting Review', message: '2 AI-generated draft questions are waiting for your approval in Question Review.', type: 'REVIEW_NEEDED', linkUrl: '/instructor/question-review', read: false, createdAt: daysAgo(1) },
  { id: 4, title: 'Pending Instructor Applications', message: '2 faculty requests are waiting for admin approval.', type: 'APPROVAL_PENDING', linkUrl: '/admin/instructor-requests', read: false, createdAt: daysAgo(1) },
];

let auditLogs: AuditLogEntry[] = [
  { id: 1, actorEmail: 'admin.demo@learnova.app', actorRole: 'ADMIN', action: 'DEMO_ENVIRONMENT_SEEDED', details: 'Initialized isolated Learnova demo dataset', createdAt: daysAgo(14) },
  { id: 2, actorEmail: 'instructor.demo@learnova.app', actorRole: 'INSTRUCTOR', action: 'MATERIAL_UPLOADED', details: 'Uploaded and parsed DBMS_Normalization_and_Transactions.pdf (6 sections)', createdAt: daysAgo(14) },
  { id: 3, actorEmail: 'instructor.demo@learnova.app', actorRole: 'INSTRUCTOR', action: 'AI_QUIZ_GENERATED', details: 'Generated 6 source-verified draft questions for Java Programming', createdAt: daysAgo(10) },
  { id: 4, actorEmail: 'instructor.demo@learnova.app', actorRole: 'INSTRUCTOR', action: 'ASSESSMENT_PUBLISHED', details: 'Published DBMS Core Concepts Assessment', createdAt: daysAgo(7) },
  { id: 5, actorEmail: 'student.demo@learnova.app', actorRole: 'STUDENT', action: 'ATTEMPT_SUBMITTED', details: 'Submitted Java Fundamentals Quiz (score 66.7%)', createdAt: daysAgo(5) },
];

let settings = [
  { key: 'platform.name', value: 'Learnova', description: 'Display name shown across headers and emails' },
  { key: 'assessments.default_passing_percentage', value: '50', description: 'Default passing score threshold' },
  { key: 'ai.max_questions_per_job', value: '20', description: 'Maximum AI-generated questions per batch' },
  { key: 'registration.instructor_approval_required', value: 'true', description: 'Require admin approval before instructors can publish' },
];

let mastery = [
  { courseId: 2, courseTitle: 'Java Programming', topicName: 'Loops and Arrays', totalAnswered: 4, correctCount: 1, masteryScore: 25, masteryLevel: 'NEEDS_PRACTICE', lastAssessedAt: daysAgo(5) },
  { courseId: 1, courseTitle: 'Database Management Systems', topicName: 'Normalization', totalAnswered: 4, correctCount: 2, masteryScore: 50, masteryLevel: 'DEVELOPING', lastAssessedAt: daysAgo(4) },
  { courseId: 2, courseTitle: 'Java Programming', topicName: 'Conditional Statements', totalAnswered: 4, correctCount: 2, masteryScore: 50, masteryLevel: 'DEVELOPING', lastAssessedAt: daysAgo(5) },
  { courseId: 1, courseTitle: 'Database Management Systems', topicName: 'Indexing', totalAnswered: 4, correctCount: 3, masteryScore: 75, masteryLevel: 'PROFICIENT', lastAssessedAt: daysAgo(4) },
  { courseId: 2, courseTitle: 'Java Programming', topicName: 'Variables and Data Types', totalAnswered: 4, correctCount: 4, masteryScore: 100, masteryLevel: 'MASTERED', lastAssessedAt: daysAgo(5) },
  { courseId: 1, courseTitle: 'Database Management Systems', topicName: 'ACID Transactions', totalAnswered: 4, correctCount: 4, masteryScore: 100, masteryLevel: 'MASTERED', lastAssessedAt: daysAgo(4) },
];

let practiceHistory = [
  { id: 1, courseId: 1, courseTitle: 'Database Management Systems', topicName: 'ACID Transactions', status: 'COMPLETED', totalQuestions: 2, correctCount: 2, scorePercentage: 100, createdAt: daysAgo(2), completedAt: daysAgo(2) },
  { id: 2, courseId: 2, courseTitle: 'Java Programming', topicName: 'Conditional Statements', status: 'COMPLETED', totalQuestions: 3, correctCount: 2, scorePercentage: 66.7, createdAt: daysAgo(4), completedAt: daysAgo(4) },
];

const MOCK_USER_KEY = 'learnova_mock_user_id';
function currentMockUser(): User {
  const id = Number(localStorage.getItem(MOCK_USER_KEY) || '3');
  return mockUsers.find((u) => u.id === id) || mockUsers[2];
}

function paginate<T>(arr: T[], page = 0, size = 20) {
  return { content: arr.slice(page * size, (page + 1) * size), page, size, totalElements: arr.length, totalPages: Math.max(1, Math.ceil(arr.length / size)) };
}

export function handleMockRequest(method: string, rawUrl: string, body?: any, params?: Record<string, any>): any {
  const m = method.toUpperCase();
  const path = rawUrl.replace(/^\/api/, '').split('?')[0];

  // Demo config
  if (m === 'GET' && path === '/demo/config') return DEMO_CONFIG_MOCK;
  if (m === 'POST' && path === '/demo/reset') return { message: 'Demo preview data reset.' };

  // Auth
  if (m === 'POST' && path === '/auth/login') {
    const email = (body?.email || '').trim().toLowerCase();
    const u = mockUsers.find((x) => x.email.toLowerCase() === email) || mockUsers[2];
    localStorage.setItem(MOCK_USER_KEY, String(u.id));
    return { accessToken: `mock-jwt-${u.id}`, refreshToken: `mock-refresh-${u.id}`, expiresInSeconds: 1800, user: u };
  }
  if (m === 'POST' && path === '/auth/register') {
    const newUser: User = {
      id: Date.now(), fullName: body.fullName, email: body.email, role: body.role || 'STUDENT',
      status: 'PENDING_EMAIL_VERIFICATION', institution: body.institution, externalId: body.externalId,
      emailVerified: false, notificationsEnabled: true, emailNotificationsEnabled: true, demo: true, createdAt: new Date().toISOString(),
    };
    mockUsers.push(newUser);
    localStorage.setItem(MOCK_USER_KEY, String(newUser.id));
    return { accessToken: `mock-jwt-${newUser.id}`, refreshToken: `mock-refresh-${newUser.id}`, expiresInSeconds: 1800, user: newUser };
  }
  if (m === 'GET' && path === '/auth/me') return currentMockUser();
  if (m === 'POST' && path === '/auth/logout') return { message: 'Logged out.' };
  if (m === 'POST' && path === '/auth/email/send-code') return { message: 'Preview code sent: 123456', email: currentMockUser().email, expirationMinutes: 10, resendCooldownSeconds: 30 };
  if (m === 'POST' && path === '/auth/email/verify') {
    const u = currentMockUser();
    u.emailVerified = true;
    u.status = u.role === 'INSTRUCTOR' ? 'PENDING_INSTRUCTOR_APPROVAL' : 'ACTIVE';
    return u;
  }
  if (m === 'POST' && path === '/auth/password/forgot') return { message: 'If an account exists for this email, a reset code has been sent.' };
  if (m === 'POST' && path === '/auth/password/verify-code') return { resetToken: 'mock-reset-token', expiresInSeconds: 900, message: 'Code verified.' };
  if (m === 'POST' && path === '/auth/password/reset') return { message: 'Password reset.' };
  if (m === 'POST' && path === '/auth/password/change') return { message: 'Password changed.' };
  if (m === 'GET' && path === '/dev/mailbox') return { localDevMode: true, messages: [{ subject: 'Verify your Learnova email', textBody: 'Local preview code: 123456\nExpires in 10 minutes.', sentAt: new Date().toISOString() }] };

  // Users
  if (m === 'PUT' && path === '/users/me') {
    const u = currentMockUser();
    Object.assign(u, { fullName: body.fullName, institution: body.institution, notificationsEnabled: body.notificationsEnabled, emailNotificationsEnabled: body.emailNotificationsEnabled });
    return u;
  }

  // Courses
  if (m === 'GET' && path === '/courses') {
    let list = courses.filter((c) => c.status === 'PUBLISHED');
    if (params?.category) list = list.filter((c) => c.category === params.category);
    if (params?.difficulty) list = list.filter((c) => c.difficulty === params.difficulty);
    if (params?.q) { const q = String(params.q).toLowerCase(); list = list.filter((c) => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)); }
    return paginate(list, 0, params?.size || 20);
  }
  if (m === 'GET' && path === '/courses/mine') {
    const u = currentMockUser();
    return u.role === 'INSTRUCTOR' ? courses : courses.filter((c) => c.enrolled && c.status === 'PUBLISHED');
  }
  const courseMatch = path.match(/^\/courses\/(\d+)$/);
  if (m === 'GET' && courseMatch) return courses.find((c) => c.id === Number(courseMatch[1])) || courses[0];
  if (m === 'POST' && path === '/courses') {
    const created: Course = {
      id: Date.now(), instructorId: 2, instructorName: 'Dr. Elena Vance', ...body,
      status: 'DRAFT', enrollmentCount: 0, materialCount: 0, assessmentCount: 0, enrolled: false, topics: [],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    courses = [created, ...courses];
    return created;
  }
  if (m === 'PUT' && courseMatch) {
    const c = courses.find((x) => x.id === Number(courseMatch[1]));
    if (c) Object.assign(c, body);
    return c;
  }
  if (m === 'POST' && /^\/courses\/\d+\/publish$/.test(path)) {
    const id = Number(path.split('/')[2]);
    const c = courses.find((x) => x.id === id);
    if (c) c.status = 'PUBLISHED';
    return c;
  }
  if (m === 'POST' && /^\/courses\/\d+\/archive$/.test(path)) {
    const id = Number(path.split('/')[2]);
    const c = courses.find((x) => x.id === id);
    if (c) c.status = 'ARCHIVED';
    return c;
  }
  if (m === 'POST' && /^\/courses\/\d+\/enroll$/.test(path)) {
    const id = Number(path.split('/')[2]);
    const c = courses.find((x) => x.id === id);
    if (c) { c.enrolled = true; c.enrollmentCount++; }
    return { enrolled: true, courseId: id };
  }
  if (m === 'GET' && /^\/courses\/\d+\/students$/.test(path)) {
    return mockUsers.filter((u) => u.role === 'STUDENT').map((s) => ({ studentId: s.id, fullName: s.fullName, email: s.email, institution: s.institution, enrolledAt: s.createdAt }));
  }

  // Materials
  if (m === 'GET' && path === '/materials/mine') return materials;
  if (m === 'GET' && /^\/courses\/\d+\/materials$/.test(path)) {
    const cid = Number(path.split('/')[2]);
    return materials.filter((x) => x.courseId === cid);
  }
  if (m === 'GET' && /^\/materials\/\d+$/.test(path)) {
    const mat = materials.find((x) => x.id === Number(path.split('/')[2])) || materials[0];
    return {
      metadata: mat,
      extractedPreview: `Sample extracted text for ${mat.originalFilename}.\n\nDatabase Normalization reduces redundancy and prevents insertion, update, and deletion anomalies.\nFirst Normal Form (1NF) requires atomic values.\nSecond Normal Form (2NF) removes partial dependencies.\nThird Normal Form (3NF) removes transitive dependencies.\nACID transactions guarantee Atomicity, Consistency, Isolation, and Durability.`,
      sections: [{ id: 1, sectionIndex: 0, pageNumber: 1, heading: 'Overview', content: 'Extracted preview section ready for grounded AI quiz generation.', charCount: 68 }],
    };
  }
  if (m === 'POST' && /^\/courses\/\d+\/materials$/.test(path)) {
    const cid = Number(path.split('/')[2]);
    const c = courses.find((x) => x.id === cid) || courses[0];
    const nm: StudyMaterial = { id: Date.now(), courseId: cid, courseTitle: c.title, originalFilename: 'Uploaded_Study_Guide.pdf', fileType: 'PDF', fileSize: 210000, processingStatus: 'READY', pageCount: 6, sectionCount: 4, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    materials = [nm, ...materials];
    return nm;
  }
  if (m === 'DELETE' && /^\/materials\/\d+$/.test(path)) {
    const id = Number(path.split('/')[2]);
    materials = materials.filter((x) => x.id !== id);
    return { message: 'Deleted.' };
  }

  // AI Studio & Questions
  if (m === 'GET' && path === '/ai/jobs') {
    return [{ id: 1, courseId: 1, courseTitle: 'Database Management Systems', title: 'Normalization Draft Batch', stage: 'READY_FOR_REVIEW', status: 'COMPLETED', progressPercent: 100, requestedCount: 4, generatedCount: 4, verifiedCount: 4, questionType: 'MULTIPLE_CHOICE', difficulty: 'INTERMEDIATE', providerName: 'local-preview', createdAt: daysAgo(2), questions: [] }];
  }
  if (m === 'POST' && path === '/ai/quizzes/generate') {
    const c = courses.find((x) => x.id === Number(body.courseId)) || courses[0];
    const nq: Question = {
      id: Date.now(), courseId: c.id, courseTitle: c.title, topicName: body.topicFocus || 'Core Concepts',
      questionText: `Based on ${c.title} notes, which principle directly prevents inconsistent intermediate database states?`,
      questionType: body.questionType || 'MULTIPLE_CHOICE', difficulty: body.difficulty || 'INTERMEDIATE',
      correctAnswer: 'A', explanation: 'Directly grounded in the selected document section.',
      marks: body.marksPerQuestion || 1, reviewStatus: 'DRAFT', aiGenerated: true, evidenceVerified: true,
      options: [
        { optionKey: 'A', optionText: 'Transaction Isolation', isCorrect: true },
        { optionKey: 'B', optionText: 'Repeating Groups', isCorrect: false },
        { optionKey: 'C', optionText: 'Unindexed Full Scans', isCorrect: false },
        { optionKey: 'D', optionText: 'Implicit Type Casting', isCorrect: false },
      ],
      sources: [{ documentName: materials.find((x) => x.courseId === c.id)?.originalFilename || 'Course_Notes.pdf', pageNumber: 2, sectionHeading: body.topicFocus || 'Core Concepts', excerpt: 'Isolation prevents dirty reads and inconsistent intermediate state across concurrent transactions.', verified: true, verificationNote: 'Verified verbatim excerpt in source document.' }],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    questions = [nq, ...questions];
    return { id: Date.now(), courseId: c.id, courseTitle: c.title, title: body.title, stage: 'READY_FOR_REVIEW', status: 'COMPLETED', progressPercent: 100, requestedCount: body.questionCount, generatedCount: 1, verifiedCount: 1, questionType: body.questionType, difficulty: body.difficulty, providerName: 'local-preview', createdAt: new Date().toISOString(), questions: [nq] };
  }
  if (m === 'GET' && path === '/questions') {
    let list = [...questions];
    if (params?.courseId) list = list.filter((q) => q.courseId === Number(params.courseId));
    if (params?.status) list = list.filter((q) => q.reviewStatus === params.status);
    if (params?.q) { const s = String(params.q).toLowerCase(); list = list.filter((q) => q.questionText.toLowerCase().includes(s) || q.topicName.toLowerCase().includes(s)); }
    return list;
  }
  if (m === 'POST' && path === '/questions') {
    const c = courses.find((x) => x.id === Number(body.courseId)) || courses[0];
    const nq: Question = {
      id: Date.now(), courseId: c.id, courseTitle: c.title, topicName: body.topicName,
      questionText: body.questionText, questionType: body.questionType, difficulty: body.difficulty,
      correctAnswer: body.correctAnswer, explanation: body.explanation, marks: body.marks || 1,
      reviewStatus: 'APPROVED', aiGenerated: false, evidenceVerified: true,
      options: (body.options || []).map((o: any) => ({ ...o, isCorrect: o.optionKey === body.correctAnswer })),
      sources: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    questions = [nq, ...questions];
    return nq;
  }
  if (m === 'POST' && /^\/questions\/\d+\/(approve|reject|regenerate)$/.test(path)) {
    const [, , idStr, act] = path.split('/');
    const q = questions.find((x) => x.id === Number(idStr));
    if (q) {
      if (act === 'approve') q.reviewStatus = 'APPROVED';
      if (act === 'reject') q.reviewStatus = 'REJECTED';
      if (act === 'regenerate') q.reviewStatus = 'DRAFT';
    }
    return q;
  }
  if (m === 'PUT' && /^\/questions\/\d+$/.test(path)) {
    const id = Number(path.split('/')[2]);
    const q = questions.find((x) => x.id === id);
    if (q) Object.assign(q, body);
    return q;
  }
  if (m === 'DELETE' && /^\/questions\/\d+$/.test(path)) {
    const id = Number(path.split('/')[2]);
    questions = questions.filter((x) => x.id !== id);
    return { message: 'Archived.' };
  }

  // Assessments & Attempts
  if (m === 'GET' && path === '/assessments/mine') return assessments;
  if (m === 'GET' && /^\/assessments\/course\/\d+$/.test(path)) {
    const cid = Number(path.split('/')[3]);
    return assessments.filter((a) => a.courseId === cid);
  }
  if (m === 'GET' && /^\/assessments\/\d+$/.test(path)) {
    const a = assessments.find((x) => x.id === Number(path.split('/')[2])) || assessments[0];
    return { assessment: a };
  }
  if (m === 'POST' && path === '/assessments') {
    const c = courses.find((x) => x.id === Number(body.courseId)) || courses[0];
    const na: Assessment = {
      id: Date.now(), courseId: c.id, courseTitle: c.title, title: body.title,
      description: body.description, instructions: body.instructions, durationMinutes: body.durationMinutes,
      totalMarks: body.questionIds.length, passingPercentage: body.passingPercentage, maxAttempts: body.maxAttempts,
      shuffleQuestions: body.shuffleQuestions, shuffleOptions: body.shuffleOptions,
      resultVisibility: body.resultVisibility, explanationVisibility: body.explanationVisibility,
      status: 'DRAFT', practice: false, questionCount: body.questionIds.length, attemptsUsed: 0, createdAt: new Date().toISOString(),
    };
    assessments = [na, ...assessments];
    return na;
  }
  if (m === 'POST' && /^\/assessments\/\d+\/(publish|close)$/.test(path)) {
    const [, , idStr, act] = path.split('/');
    const a = assessments.find((x) => x.id === Number(idStr));
    if (a) a.status = act === 'publish' ? 'PUBLISHED' : 'CLOSED';
    return a;
  }
  if (m === 'POST' && /^\/assessments\/\d+\/start$/.test(path)) {
    const a = assessments.find((x) => x.id === Number(path.split('/')[2])) || assessments[2];
    return {
      attemptId: 201, assessmentId: a.id, assessmentTitle: a.title, courseTitle: a.courseTitle,
      status: 'IN_PROGRESS', startedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + a.durationMinutes * 60_000).toISOString(),
      remainingSeconds: a.durationMinutes * 60, totalMarks: 4,
      questions: questions.slice(0, 4).map((q) => ({
        assessmentQuestionId: q.id, questionText: q.questionText, questionType: q.questionType,
        difficulty: q.difficulty, topic: q.topicName, marks: 1,
        options: q.options.map((o) => ({ key: o.optionKey, text: o.optionText })),
      })),
    };
  }
  if (m === 'GET' && /^\/attempts\/\d+$/.test(path)) {
    return handleMockRequest('POST', '/assessments/3/start');
  }
  if (m === 'PUT' && /^\/attempts\/\d+\/answers$/.test(path)) return { saved: true, remainingSeconds: 840 };
  if (m === 'POST' && /^\/attempts\/\d+\/submit$/.test(path)) {
    return handleMockRequest('GET', '/attempts/101/results');
  }
  if (m === 'GET' && /^\/attempts\/\d+\/results$/.test(path)) {
    return {
      attemptId: 101, assessmentId: 1, assessmentTitle: 'Java Fundamentals Quiz', courseId: 2, courseTitle: 'Java Programming',
      studentName: 'Aarav Mehta', status: 'GRADED', resultsVisible: true, explanationsVisible: true,
      score: 4, totalMarks: 6, percentage: 66.7, passed: true, timeTakenSeconds: 710,
      correctCount: 4, incorrectCount: 2, unansweredCount: 0, pendingManualCount: 0,
      startedAt: daysAgo(5), submittedAt: daysAgo(5),
      topicBreakdown: [
        { topic: 'Variables & Types', total: 2, correct: 2, accuracy: 100 },
        { topic: 'Conditionals', total: 2, correct: 1, accuracy: 50 },
        { topic: 'Loops & Arrays', total: 2, correct: 1, accuracy: 50 },
      ],
      questions: questions.slice(0, 3).map((q, i) => ({
        assessmentQuestionId: q.id, questionText: q.questionText, questionType: q.questionType,
        topic: q.topicName, marks: 1, studentAnswer: i === 2 ? 'B' : q.correctAnswer,
        correctAnswer: q.correctAnswer, isCorrect: i !== 2, marksAwarded: i === 2 ? 0 : 1,
        gradedStatus: 'AUTO_GRADED', explanation: q.explanation, options: q.options.map((o) => ({ key: o.optionKey, text: o.optionText })),
        sources: q.sources,
      })),
    };
  }
  if (m === 'GET' && /^\/assessments\/\d+\/attempts$/.test(path)) {
    return [
      { attemptId: 1, studentName: 'Aarav Mehta', correctCount: 4, incorrectCount: 2, timeTakenSeconds: 720, percentage: 66.7, passed: true },
      { attemptId: 2, studentName: 'Priya Nair', correctCount: 5, incorrectCount: 1, timeTakenSeconds: 610, percentage: 83.3, passed: true },
      { attemptId: 3, studentName: 'Liam Carter', correctCount: 3, incorrectCount: 3, timeTakenSeconds: 840, percentage: 50.0, passed: true },
      { attemptId: 4, studentName: 'Sofia Morales', correctCount: 6, incorrectCount: 0, timeTakenSeconds: 520, percentage: 100.0, passed: true },
    ];
  }

  // Analytics & Heatmap
  if (m === 'GET' && path === '/analytics/student') {
    return {
      enrolledCourses: courses.filter((c) => c.enrolled).length,
      completedAssessments: 2,
      averageScore: 70.8,
      overallProgress: 67,
      upcomingCount: 1,
      practiceCompleted: practiceHistory.length,
      courseProgress: courses.filter((c) => c.enrolled && c.status === 'PUBLISHED').map((c, i) => ({
        courseId: c.id, title: c.title, category: c.category, instructorName: c.instructorName,
        thumbnailUrl: c.thumbnailUrl, progress: [75, 65, 20][i] ?? 50,
        completedAssessments: i === 2 ? 0 : 1, totalAssessments: c.assessmentCount || 1, materialCount: c.materialCount,
      })),
      upcomingAssessments: [{ id: 3, title: 'Networking Protocols Checkpoint', courseId: 3, courseTitle: 'Computer Networks', durationMinutes: 15, totalMarks: 4, questionCount: 4 }],
      mastery,
      scoreTrend: [
        { assessmentTitle: 'Intro Check', courseTitle: 'Java', percentage: 58 },
        { assessmentTitle: 'Java Fundamentals', courseTitle: 'Java', percentage: 66.7 },
        { assessmentTitle: 'DBMS Core Quiz', courseTitle: 'DBMS', percentage: 75 },
        { assessmentTitle: 'Practice Boost', courseTitle: 'DBMS', percentage: 86 },
      ],
      strongTopics: mastery.filter((x) => x.masteryLevel === 'MASTERED' || x.masteryLevel === 'PROFICIENT'),
      developingTopics: mastery.filter((x) => x.masteryLevel === 'DEVELOPING'),
      weakTopics: mastery.filter((x) => x.masteryLevel === 'NEEDS_PRACTICE'),
    };
  }
  if (m === 'GET' && path === '/analytics/instructor') {
    return {
      totalCourses: courses.length,
      publishedCourses: courses.filter((c) => c.status === 'PUBLISHED').length,
      enrolledStudents: 89,
      uploadedMaterials: materials.length,
      publishedAssessments: assessments.filter((a) => a.status === 'PUBLISHED').length,
      averagePerformance: 74.2,
      totalSubmissions: 14,
      scoreDistribution: [
        { range: '0-20%', count: 1 }, { range: '21-40%', count: 2 },
        { range: '41-60%', count: 3 }, { range: '61-80%', count: 5 }, { range: '81-100%', count: 3 },
      ],
      topicAverages: [
        { topic: 'Loops & Arrays', averageScore: 46.5, studentCount: 4 },
        { topic: 'Normalization', averageScore: 58.0, studentCount: 4 },
        { topic: 'IP Subnetting', averageScore: 62.5, studentCount: 3 },
        { topic: 'Indexing', averageScore: 76.0, studentCount: 4 },
        { topic: 'ACID Transactions', averageScore: 88.5, studentCount: 4 },
      ],
      weakestTopics: [
        { topic: 'Loops & Arrays', averageScore: 46.5, studentCount: 4 },
        { topic: 'Normalization', averageScore: 58.0, studentCount: 4 },
        { topic: 'IP Subnetting', averageScore: 62.5, studentCount: 3 },
      ],
      courseComparison: courses.map((c, i) => ({
        courseId: c.id, title: c.title, status: c.status, students: c.enrollmentCount,
        materials: c.materialCount, attempts: [12, 18, 9, 0][i] ?? 0, averageScore: [75.0, 68.5, 79.0, 0][i] ?? 0,
      })),
    };
  }
  if (m === 'GET' && /^\/analytics\/courses\/\d+\/heatmap$/.test(path)) {
    const cid = Number(path.split('/')[3]);
    const c = courses.find((x) => x.id === cid) || courses[0];
    return {
      courseId: c.id, courseTitle: c.title,
      topics: ['Normalization', 'ACID Rules', 'B+ Trees', 'SQL Joins'],
      rows: [
        { studentId: 3, studentName: 'Aarav Mehta', averageScore: 68.8, cells: [{ topic: 'Normalization', score: 50, totalAnswered: 4 }, { topic: 'ACID Rules', score: 100, totalAnswered: 4 }, { topic: 'B+ Trees', score: 75, totalAnswered: 4 }, { topic: 'SQL Joins', score: 50, totalAnswered: 2 }] },
        { studentId: 4, studentName: 'Priya Nair', averageScore: 81.3, cells: [{ topic: 'Normalization', score: 75, totalAnswered: 4 }, { topic: 'ACID Rules', score: 100, totalAnswered: 4 }, { topic: 'B+ Trees', score: 75, totalAnswered: 4 }, { topic: 'SQL Joins', score: 75, totalAnswered: 2 }] },
        { studentId: 5, studentName: 'Liam Carter', averageScore: 41.7, cells: [{ topic: 'Normalization', score: 25, totalAnswered: 4 }, { topic: 'ACID Rules', score: 50, totalAnswered: 4 }, { topic: 'B+ Trees', score: 50, totalAnswered: 4 }, { topic: 'SQL Joins', score: null, totalAnswered: 0 }] },
        { studentId: 6, studentName: 'Sofia Morales', averageScore: 93.8, cells: [{ topic: 'Normalization', score: 100, totalAnswered: 4 }, { topic: 'ACID Rules', score: 100, totalAnswered: 4 }, { topic: 'B+ Trees', score: 75, totalAnswered: 4 }, { topic: 'SQL Joins', score: 100, totalAnswered: 2 }] },
      ],
      columnAverages: [
        { topic: 'Normalization', average: 62.5 }, { topic: 'ACID Rules', average: 87.5 },
        { topic: 'B+ Trees', average: 68.8 }, { topic: 'SQL Joins', average: 75.0 },
      ],
      insights: [
        { severity: 'warning', title: 'Lowest Class Average: Normalization', description: 'Students average 62.5% on Normalization. Consider assigning a targeted practice set.', topic: 'Normalization' },
        { severity: 'attention', title: '1 Student May Need Support', description: 'Liam Carter currently averages 41.7% across assessed topics.', topic: 'Normalization' },
      ],
    };
  }

  // Practice
  if (m === 'GET' && path === '/practice/recommendations') {
    return [
      { courseId: 2, courseTitle: 'Java Programming', topicName: 'Loops and Arrays', masteryScore: 25, masteryLevel: 'NEEDS_PRACTICE', availableQuestions: 3, reason: 'Your recent Java quiz shows Loops and Arrays at 25% accuracy. Reinforce array indexing and loop bounds.', suggestedDifficulty: 'BEGINNER' },
      { courseId: 1, courseTitle: 'Database Management Systems', topicName: 'Normalization', masteryScore: 50, masteryLevel: 'DEVELOPING', availableQuestions: 2, reason: 'You are developing mastery in Normalization (50%). Practice 1NF–3NF dependencies to reach Proficient.', suggestedDifficulty: 'INTERMEDIATE' },
    ];
  }
  if (m === 'POST' && path === '/practice/sessions') {
    return {
      sessionId: 901, courseTitle: body.topicName === 'Normalization' ? 'Database Management Systems' : 'Java Programming',
      topicName: body.topicName, totalQuestions: 2,
      questions: questions.filter((q) => q.questionType === 'MULTIPLE_CHOICE').slice(0, 2).map((q) => ({
        id: q.id, questionText: q.questionText, questionType: q.questionType, difficulty: q.difficulty, topicName: q.topicName,
        options: q.options.map((o) => ({ key: o.optionKey, text: o.optionText })),
      })),
    };
  }
  if (m === 'POST' && /^\/practice\/sessions\/\d+\/submit$/.test(path)) {
    const qs = questions.slice(0, 2);
    const review = qs.map((q) => {
      const sa = body?.answers?.[q.id] || '';
      return { questionId: q.id, questionText: q.questionText, studentAnswer: sa, correctAnswer: q.correctAnswer, isCorrect: sa === q.correctAnswer, explanation: q.explanation };
    });
    const correct = review.filter((r) => r.isCorrect).length;
    const pct = Math.round((correct / qs.length) * 100);
    practiceHistory = [{ id: Date.now(), courseId: 2, courseTitle: 'Java Programming', topicName: 'Loops and Arrays', status: 'COMPLETED', totalQuestions: qs.length, correctCount: correct, scorePercentage: pct, createdAt: new Date().toISOString(), completedAt: new Date().toISOString() }, ...practiceHistory];
    return { sessionId: 901, correctCount: correct, totalQuestions: qs.length, scorePercentage: pct, updatedMasteryScore: Math.max(50, pct), updatedMasteryLevel: pct >= 70 ? 'PROFICIENT' : 'DEVELOPING', review };
  }
  if (m === 'GET' && path === '/practice/history') return practiceHistory;

  // Notifications
  if (m === 'GET' && path === '/notifications') return { items: notifications, unreadCount: notifications.filter((n) => !n.read).length };
  if (m === 'PATCH' && /^\/notifications\/\d+\/read$/.test(path)) {
    const n = notifications.find((x) => x.id === Number(path.split('/')[2]));
    if (n) n.read = true;
    return n;
  }
  if (m === 'POST' && path === '/notifications/read-all') { notifications.forEach((n) => (n.read = true)); return { updated: notifications.length }; }

  // Admin
  if (m === 'GET' && path === '/admin/stats') {
    return {
      students: mockUsers.filter((u) => u.role === 'STUDENT').length,
      instructors: mockUsers.filter((u) => u.role === 'INSTRUCTOR').length,
      pendingApprovals: approvals.filter((a) => a.status === 'PENDING').length,
      totalCourses: courses.length,
      publishedCourses: courses.filter((c) => c.status === 'PUBLISHED').length,
      totalEnrollments: courses.reduce((acc, c) => acc + c.enrollmentCount, 0),
      totalMaterials: materials.length,
      totalAssessments: assessments.length,
      totalAttempts: 14,
      recentActivity: auditLogs,
    };
  }
  if (m === 'GET' && path === '/admin/instructor-requests') return approvals;
  if (m === 'POST' && /^\/admin\/instructor-requests\/\d+\/(approve|reject)$/.test(path)) {
    const [, , , idStr, act] = path.split('/');
    const r = approvals.find((x) => x.id === Number(idStr));
    if (r) { r.status = act === 'approve' ? 'APPROVED' : 'REJECTED'; r.reviewNote = body?.note; r.reviewedAt = new Date().toISOString(); r.reviewedByName = 'Maya Krishnan'; }
    return r;
  }
  if (m === 'GET' && path === '/admin/users') {
    let list = [...mockUsers];
    if (params?.role) list = list.filter((u) => u.role === params.role);
    if (params?.q) { const q = String(params.q).toLowerCase(); list = list.filter((u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)); }
    return paginate(list, 0, 50);
  }
  if (m === 'PATCH' && /^\/admin\/users\/\d+\/status$/.test(path)) {
    const u = mockUsers.find((x) => x.id === Number(path.split('/')[3]));
    if (u) u.status = body.status;
    return u;
  }
  if (m === 'GET' && path === '/admin/audit-logs') return paginate(auditLogs, 0, 30);
  if (m === 'GET' && path === '/admin/settings') return settings;
  if (m === 'PUT' && /^\/admin\/settings\//.test(path)) {
    const key = path.split('/').pop();
    const s = settings.find((x) => x.key === key);
    if (s) s.value = body.value;
    return s;
  }

  return {};
}
