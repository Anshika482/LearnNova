# Learnova Architecture & Database Design

## System Architecture

```mermaid
flowchart LR
    UI["React + TS + Vite SPA"] -->|REST / JWT + Refresh Cookie| API["Spring Boot 3 Modular Monolith"]
    API --> SEC["Spring Security + JWT Filter"]
    SEC --> SVC["Domain Services (Auth, Courses, Assessments, Analytics, Practice, Admin)"]
    SVC --> DB[("MySQL 8 + Flyway")]
    SVC --> STORE["FileStorageService (Local / Persistent Volume)"]
    SVC --> PARSER["DocumentParser (PDFBox + Apache POI)"]
    SVC --> AI["AiQuizProvider Interface"]
    AI --> GEMINI["Google Gemini API"]
    AI --> LOCAL["LocalGroundedQuizProvider (dev/demo)"]
    SVC --> VERIFY["SourceEvidenceVerifier"]
    SVC --> MAIL["EmailService (SMTP / LocalDevCapture)"]
```

## Core Database Entities (ER Overview)

```mermaid
erDiagram
    users ||--o{ verification_challenges : has
    users ||--o{ password_reset_challenges : has
    users ||--o{ refresh_sessions : has
    users ||--o{ instructor_approval_requests : submits
    users ||--o{ courses : teaches
    courses ||--o{ topics : contains
    courses ||--o{ enrollments : has
    users ||--o{ enrollments : enrolls
    courses ||--o{ study_materials : includes
    study_materials ||--o{ document_sections : split_into
    courses ||--o{ questions : has
    questions ||--o{ question_options : has
    questions ||--o{ question_sources : cites
    courses ||--o{ assessments : contains
    assessments ||--o{ assessment_questions : snapshots
    assessments ||--o{ assessment_attempts : attempted_by
    assessment_attempts ||--o{ attempt_answers : stores
    users ||--o{ student_topic_mastery : tracks
    users ||--o{ practice_sessions : completes
    users ||--o{ notifications : receives
    users ||--o{ audit_logs : generates
```

## Mastery Formula (Transparent & Documented)
- **Score:** `round((correctCount / totalAnswered) * 100, 2)`
- **Minimum Confidence:** Requires at least `2` answered questions; fewer returns `INSUFFICIENT_DATA`.
- **Bands:** `>= 85%` `MASTERED`, `>= 70%` `PROFICIENT`, `>= 50%` `DEVELOPING`, `< 50%` `NEEDS_PRACTICE`.
