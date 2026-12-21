export type Role = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type AccountStatus =
  | 'PENDING_EMAIL_VERIFICATION'
  | 'PENDING_INSTRUCTOR_APPROVAL'
  | 'ACTIVE'
  | 'REJECTED'
  | 'DISABLED';

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type ProcessingStatus = 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED';
export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER';
export type QuestionReviewStatus = 'DRAFT' | 'APPROVED' | 'REJECTED';
export type AssessmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED_SUBMITTED' | 'PENDING_GRADING' | 'GRADED';
export type MasteryLevel = 'INSUFFICIENT_DATA' | 'NEEDS_PRACTICE' | 'DEVELOPING' | 'PROFICIENT' | 'MASTERED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  pendingEmail?: string | null;
  role: Role;
  status: AccountStatus;
  institution?: string | null;
  externalId?: string | null;
  emailVerified: boolean;
  notificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  demo: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: User;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface DemoAccountCard {
  role: Role;
  title: string;
  description: string;
  email: string;
  password: string;
}

export interface DemoConfig {
  enabled: boolean;
  localDevEmail?: boolean;
  aiProvider?: string;
  accounts: DemoAccountCard[];
}

export interface Topic {
  id: number;
  name: string;
  description?: string;
}

export interface Course {
  id: number;
  instructorId: number;
  instructorName: string;
  title: string;
  description: string;
  category: string;
  difficulty: DifficultyLevel;
  learningObjectives?: string;
  thumbnailUrl?: string;
  status: CourseStatus;
  enrollmentCount: number;
  materialCount: number;
  assessmentCount: number;
  enrolled: boolean;
  topics: Topic[];
  createdAt: string;
  updatedAt: string;
}

export interface StudyMaterial {
  id: number;
  courseId: number;
  courseTitle: string;
  originalFilename: string;
  fileType: string;
  fileSize: number;
  processingStatus: ProcessingStatus;
  processingError?: string;
  pageCount: number;
  sectionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentSection {
  id: number;
  sectionIndex: number;
  pageNumber?: number | null;
  heading?: string;
  content: string;
  charCount: number;
}

export interface QuestionOption {
  id?: number;
  optionKey: string;
  optionText: string;
  isCorrect?: boolean;
}

export interface QuestionSource {
  id?: number;
  materialId?: number | null;
  documentName: string;
  pageNumber?: number | null;
  sectionHeading?: string | null;
  excerpt: string;
  verified: boolean;
  verificationNote?: string | null;
}

export interface Question {
  id: number;
  courseId: number;
  courseTitle: string;
  topicName: string;
  aiJobId?: number | null;
  questionText: string;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  correctAnswer: string;
  explanation?: string;
  marks: number;
  reviewStatus: QuestionReviewStatus;
  aiGenerated: boolean;
  evidenceVerified: boolean;
  options: QuestionOption[];
  sources: QuestionSource[];
  createdAt: string;
  updatedAt: string;
}

export interface AiGenerationJob {
  id: number;
  courseId: number;
  courseTitle: string;
  title: string;
  stage: string;
  status: string;
  progressPercent: number;
  requestedCount: number;
  generatedCount: number;
  verifiedCount: number;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  topicFocus?: string;
  providerName?: string;
  errorMessage?: string;
  createdAt: string;
  questions: Question[];
}

export interface Assessment {
  id: number;
  courseId: number;
  courseTitle: string;
  title: string;
  description?: string;
  instructions?: string;
  durationMinutes: number;
  totalMarks: number;
  passingPercentage: number;
  availableFrom?: string | null;
  availableUntil?: string | null;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  resultVisibility: string;
  explanationVisibility: string;
  status: AssessmentStatus;
  practice: boolean;
  questionCount: number;
  attemptsUsed: number;
  activeAttemptId?: number | null;
  latestAttemptId?: number | null;
  latestPercentage?: number | null;
  createdAt: string;
}

export interface StudentAttemptQuestion {
  assessmentQuestionId: number;
  questionText: string;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  topic: string;
  marks: number;
  options: { key: string; text: string }[];
  savedAnswer?: string | null;
}

export interface ActiveAttempt {
  attemptId: number;
  assessmentId: number;
  assessmentTitle: string;
  courseTitle: string;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  remainingSeconds: number;
  totalMarks: number;
  questions: StudentAttemptQuestion[];
}

export interface AttemptResult {
  attemptId: number;
  assessmentId: number;
  assessmentTitle: string;
  courseId: number;
  courseTitle: string;
  studentName: string;
  status: AttemptStatus;
  resultsVisible: boolean;
  explanationsVisible: boolean;
  score: number | null;
  totalMarks: number;
  percentage: number | null;
  passed: boolean;
  timeTakenSeconds: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  pendingManualCount: number;
  startedAt: string;
  submittedAt: string;
  topicBreakdown: { topic: string; total: number; correct: number; accuracy: number }[];
  questions: {
    assessmentQuestionId: number;
    questionText: string;
    questionType: QuestionType;
    topic: string;
    marks: number;
    studentAnswer?: string | null;
    correctAnswer?: string | null;
    isCorrect?: boolean | null;
    marksAwarded: number;
    gradedStatus: string;
    explanation?: string | null;
    instructorFeedback?: string | null;
    options: { key: string; text: string }[];
    sources: QuestionSource[];
  }[];
}

export interface MasteryItem {
  courseId: number;
  courseTitle: string;
  topicName: string;
  totalAnswered: number;
  correctCount: number;
  masteryScore: number;
  masteryLevel: MasteryLevel;
  lastAssessedAt?: string;
}

export interface PracticeRecommendation {
  courseId: number;
  courseTitle: string;
  topicName: string;
  masteryScore: number;
  masteryLevel: MasteryLevel;
  availableQuestions: number;
  reason: string;
  suggestedDifficulty: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  linkUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface InstructorApprovalRequest {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  institution?: string;
  instructorCode?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  actorId?: number;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: string;
  createdAt: string;
}
