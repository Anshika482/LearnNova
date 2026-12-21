# Learnova Deployment Guide

## Production Checklist
1. Set `SPRING_PROFILES_ACTIVE=prod` and `DEMO_MODE_ENABLED=false` (unless deploying a dedicated isolated reviewer demo environment).
2. Generate a strong random `JWT_SECRET` (minimum 32 characters: `openssl rand -base64 48`).
3. Configure **Managed MySQL 8** (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`). Flyway runs `V1__init_schema.sql` automatically on startup; Hibernate uses `ddl-auto: validate`.
4. Configure real SMTP credentials (`EMAIL_MODE=smtp`, `EMAIL_DEV_MAILBOX_ENABLED=false`).
5. Set `AI_PROVIDER=gemini` and `GEMINI_API_KEY`.
6. Set `CORS_ALLOWED_ORIGINS` and `FRONTEND_BASE_URL` to your HTTPS frontend origin.
7. Mount persistent storage at `FILE_STORAGE_DIR` (or swap `FileStorageService` for an S3/GCS implementation on ephemeral cloud hosts).
8. Bootstrap the initial admin account using `ADMIN_BOOTSTRAP_ENABLED=true`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD`, then disable bootstrap after first startup.

## Deploying on Render (or similar PaaS)
- **Backend Web Service:** Root dir `backend`, Docker runtime, health check path `/actuator/health`, set env vars above.
- **Frontend Static Site:** Root dir `frontend`, build command `npm ci && npm run build`, publish dir `dist`, env var `VITE_API_BASE_URL=https://your-backend.onrender.com/api`, rewrite `/* -> /index.html`.
- **Database:** Managed MySQL 8 instance (e.g., Aiven, PlanetScale, Railway, or AWS RDS).
