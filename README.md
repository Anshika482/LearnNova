# Learnova — AI-Powered Learning Management System

Learnova is a full-stack, SaaS-grade Learning Management System that transforms uploaded study materials into **source-grounded AI quizzes**, **verifiable evidence citations**, **topic-wise mastery diagnostics**, **personalized practice sets**, and **class performance heatmaps**.

Built with **Java 21 + Spring Boot 3**, **React + TypeScript + Vite + Tailwind CSS**, **MySQL 8 + Flyway**, and **Google Gemini AI**.

---
ProtoType Link - https://learnova-frontend-q6no.onrender.com

ProtoType Working Video - https://drive.google.com/file/d/1_YXU_o61Mm0dR_IAM7yEVl2cKDh96-vt/view?usp=drivesdk

## Problem Statement & Solution

Traditional LMS platforms let instructors upload static PDFs and hand-author generic quizzes, while students only see a single aggregate score (e.g., `60%`) with no guidance on *which* topics need work.

**Learnova solves both sides:**
1. **Document-Grounded AI Quiz Generation** — Parses PDF, DOC, and DOCX notes via Apache PDFBox and Apache POI, then generates structured MCQ, True/False, and Short Answer drafts using Google Gemini.
2. **Verifiable Source Evidence** — `SourceEvidenceVerifier` checks every generated excerpt against the actual extracted document sections so fabricated citations are flagged instead of published.
3. **Instructor Review Workflow** — Draft questions must be reviewed, optionally edited or regenerated, and explicitly approved before entering a published assessment.
4. **AI Learning Gap Analyzer & Topic Mastery** — Transparent formula maps every objective answer to its topic (`MASTERED`, `PROFICIENT`, `DEVELOPING`, `NEEDS_PRACTICE`, `INSUFFICIENT_DATA`).
5. **Personalized Practice Lab** — Recommends targeted practice sets pulled exclusively from approved course question banks for weak topics.
6. **Class Performance Heatmap** — Interactive Student × Topic matrix distinguishing missing data from `0%`, paired with rule-based insights.
7. **Role-Based Interactive Demo Login** — Dedicated Student, Instructor, and Admin demo cards populate the login form and authenticate through the real backend API on an isolated `is_demo = true` dataset.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Recharts, Lucide Icons, React Hook Form, Zod, Vitest |
| Backend | Java 21, Spring Boot 3.4.5, Spring Security, Spring Data JPA/Hibernate, Flyway, Maven, Jakarta Validation, JJWT 0.12.6, Spring Mail |
| Document Parsing | Apache PDFBox 3.0.8 (`.pdf`), Apache POI 5.4.0 (`.doc`, `.docx`) |
| Database | MySQL 8 (production & Docker Compose), H2 MySQL-mode (automated tests & instant `demo-h2` profile) |
| AI Integration | Pluggable `AiQuizProvider` interface → `GeminiAiQuizProvider` (Google Gemini REST API) + `LocalGroundedQuizProvider` (offline dev/demo) |
| Deployment | Docker, Docker Compose, Nginx SPA proxy, Render / managed MySQL ready |

---

## Architecture Overview

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full system & ER diagrams.

```
learnova/
├── backend/                  # Modular monolith Spring Boot API
│   └── src/main/java/com/learnova/
│       ├── admin/            # Approvals, user mgmt, stats, audit logs, settings
│       ├── ai/               # AiQuizProvider, Gemini, LocalGrounded, SourceEvidenceVerifier
│       ├── analytics/        # MasteryCalculator, student/instructor analytics, heatmap
│       ├── auth/             # Register, login, refresh, OTP verify, forgot/reset password
│       ├── common/           # ApiError, ApiException, GlobalExceptionHandler, CryptoUtils, AuditService
│       ├── config/           # SecurityConfig, AppProperties, ProductionConfigValidator
│       ├── course/           # Courses, topics, enrollments
│       ├── demo/             # DemoDataSeeder, DemoController (isolated demo mode)
│       ├── document/         # PDFBox + POI parser, StudyMaterialController
│       ├── email/            # SmtpEmailService, LocalDevEmailService, EmailTemplates
│       ├── entity/           # Normalized JPA entities
│       ├── notification/     # In-app notifications
│       ├── practice/         # Recommendations & adaptive practice sessions
│       ├── question/         # Question bank & review actions
│       ├── repository/       # Spring Data JPA repositories
│       ├── security/         # JwtService, JwtAuthenticationFilter, SecurityUtils
│       ├── storage/          # FileStorageService abstraction & local implementation
│       └── user/             # Profile & preferences
├── frontend/                 # React + TypeScript + Vite + Tailwind CSS
├── docs/                     # ARCHITECTURE.md, API.md, DEPLOYMENT.md, DEMO_WALKTHROUGH.md
├── sample-materials/         # Original sample study notes (DBMS, Java, Networks)
├── docker-compose.yml
└── .env.example
```

---

## Quick Start

### Option A: Docker Compose (Recommended — MySQL 8 + Backend + Frontend)
```bash
cp .env.example .env
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080/api`
- Health Check: `http://localhost:8080/actuator/health`

### Option B: Instant Local Demo (Zero MySQL Setup Required)
Run the backend with the `demo-h2` profile (uses H2 in MySQL compatibility mode + Flyway migrations + isolated demo seed data):
```bash
# Terminal 1 — Backend
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=demo-h2

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/login` to see the three **Explore Demo Accounts** buttons.

### Option C: Local Development with MySQL 8
1. Copy `.env.example` to `.env` and set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.
2. Start MySQL 8 and create database `learnova` (or keep `createDatabaseIfNotExist=true`).
3. Run `mvn spring-boot:run -Dspring-boot.run.profiles=demo` (or `dev` without demo seed data).
4. Run `npm run dev` inside `frontend/`.

---

## Role-Based Demo Accounts

When `DEMO_MODE_ENABLED=true` (active in `demo` and `demo-h2` profiles; disabled by default in `prod`):

| Role | Default Email | Default Password | Dashboard |
|---|---|---|---|
| Student | `student.demo@learnova.app` | `DemoStudent!2026` | `/student/dashboard` |
| Instructor | `instructor.demo@learnova.app` | `DemoInstructor!2026` | `/instructor/dashboard` |
| Admin | `admin.demo@learnova.app` | `DemoAdmin!2026` | `/admin/dashboard` |

- Clicking any demo button on `/login` auto-fills the standard login form — authentication still runs through the real `POST /api/auth/login` endpoint.
- Demo records are tagged with `is_demo = true` and strictly isolated from non-demo accounts.
- Demo admins can reset the demo dataset cleanly via **Admin Dashboard → Reset Demo Data** (`POST /api/demo/reset`).

---

## Configuring Google Gemini AI & Real SMTP Email

### Google Gemini
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
```
- When `AI_PROVIDER=local` (dev/demo default), `LocalGroundedQuizProvider` extracts real sentences from uploaded document sections so offline testing still produces verbatim, verifiable citations.

### Real Email Delivery (SMTP)
```env
EMAIL_MODE=smtp
EMAIL_DEV_MAILBOX_ENABLED=false
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_app_password
MAIL_FROM_ADDRESS=no-reply@yourdomain.com
```
- **Local Dev Email Mode:** Set `EMAIL_MODE=local` and `EMAIL_DEV_MAILBOX_ENABLED=true`. OTP emails are captured in memory (never logged in plaintext and never exposed in production; `ProductionConfigValidator` refuses to boot `prod` with local email mode enabled). Verify & Reset screens display a clearly labeled **Local Dev Mailbox** preview box when active.

---

## Running Automated Tests

No external API keys, MySQL server, or SMTP credentials are required to run the test suite:

```bash
# Backend unit + Spring Boot MockMvc integration tests
cd backend && mvn test

# Frontend TypeScript check + Vite build + Vitest tests
cd frontend && npm run build && npm test
```

---

## Documentation
- [Architecture & ER Diagram](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Deployment Guide (Docker / Render / Managed MySQL)](docs/DEPLOYMENT.md)
- [5–8 Minute Reviewer Demo Walkthrough](docs/DEMO_WALKTHROUGH.md)
