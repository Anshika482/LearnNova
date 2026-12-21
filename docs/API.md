# Learnova REST API Reference

Base URL: `/api` · Auth: `Authorization: Bearer <accessToken>` + HttpOnly refresh cookie (`learnova_refresh`).

## Authentication & OTP
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register as `STUDENT` or `INSTRUCTOR` (`ADMIN` blocked) |
| POST | `/auth/login` | Public | Authenticate & receive JWT + refresh token |
| POST | `/auth/refresh` | Public | Rotate refresh session & issue new JWT |
| POST | `/auth/logout` | Public | Revoke refresh session & clear cookie |
| GET | `/auth/me` | Auth | Current user profile & status |
| POST | `/auth/email/send-code` | Auth | Issue single-use 6-digit OTP (cooldown + hourly cap) |
| POST | `/auth/email/verify` | Auth | Verify 6-digit email OTP |
| POST | `/auth/email/change` | Auth | Request email change & invalidate prior OTPs |
| POST | `/auth/password/forgot` | Public | Non-enumerating password reset OTP dispatch |
| POST | `/auth/password/verify-code` | Public | Exchange reset OTP for short-lived reset token |
| POST | `/auth/password/reset` | Public | Set new password & revoke all active sessions |
| POST | `/auth/password/change` | Active | Change password & revoke active sessions |

## Courses & Study Materials
- `GET /courses` — Browse/search published courses (`?category=&difficulty=&q=&demo=`)
- `GET /courses/mine` — Instructor's authored or student's enrolled courses
- `POST /courses` / `PUT /courses/{id}` / `POST /courses/{id}/publish` / `POST /courses/{id}/archive`
- `POST /courses/{id}/enroll` — Student enrollment (prevents duplicates & demo cross-access)
- `GET /courses/{id}/students` — Enrolled roster (owning instructor only)
- `POST /courses/{id}/materials` — Multipart PDF/DOC/DOCX upload + magic-byte validation + text extraction
- `GET /courses/{id}/materials` · `GET /materials/mine` · `GET /materials/{id}` · `GET /materials/{id}/download` · `DELETE /materials/{id}`

## AI Quiz Studio & Question Bank
- `POST /ai/quizzes/generate` — Generate grounded draft questions & verify source excerpts
- `GET /ai/jobs` · `GET /ai/jobs/{id}` — Inspect generation job stages & results
- `GET /questions` · `POST /questions` · `PUT /questions/{id}` · `DELETE /questions/{id}`
- `POST /questions/{id}/approve` · `POST /questions/{id}/reject` · `POST /questions/{id}/regenerate`

## Assessments & Server-Timed Attempts
- `POST /assessments` · `GET /assessments/mine` · `GET /assessments/course/{id}` · `GET /assessments/{id}`
- `POST /assessments/{id}/publish` · `POST /assessments/{id}/close`
- `POST /assessments/{id}/start` — Create or resume server-timed attempt (answers excluded!)
- `GET /attempts/{id}` · `PUT /attempts/{id}/answers` · `POST /attempts/{id}/submit`
- `GET /attempts/{id}/results` · `GET /attempts/mine` · `GET /assessments/{id}/attempts` · `POST /attempts/{id}/grade`

## Analytics, Practice, Notifications, Admin & Demo
- `GET /analytics/student` · `GET /analytics/mastery` · `GET /analytics/instructor`
- `GET /analytics/courses/{id}` · `GET /analytics/courses/{id}/heatmap`
- `GET /practice/recommendations` · `POST /practice/sessions` · `POST /practice/sessions/{id}/submit` · `GET /practice/history`
- `GET /notifications` · `PATCH /notifications/{id}/read` · `POST /notifications/read-all`
- `GET /admin/stats` · `GET /admin/instructor-requests` · `POST /admin/instructor-requests/{id}/approve` · `POST /admin/instructor-requests/{id}/reject`
- `GET /admin/users` · `PATCH /admin/users/{id}/status` · `GET /admin/audit-logs` · `GET /admin/settings` · `PUT /admin/settings/{key}`
- `GET /demo/config` · `POST /demo/reset` (admin demo only)
