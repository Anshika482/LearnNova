-- =============================================================================
-- Learnova LMS — Initial Normalized Relational Schema (MySQL 8 & H2 MySQL Mode)
-- =============================================================================

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(190) NOT NULL,
    pending_email VARCHAR(190),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL,
    status VARCHAR(40) NOT NULL,
    institution VARCHAR(190),
    external_id VARCHAR(80),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    email_verified_at TIMESTAMP NULL,
    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    email_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_email UNIQUE (email)
);
CREATE INDEX idx_users_role_status ON users(role, status);
CREATE INDEX idx_users_is_demo ON users(is_demo);

CREATE TABLE verification_challenges (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    target_email VARCHAR(190) NOT NULL,
    purpose VARCHAR(40) NOT NULL,
    code_hash VARCHAR(128) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    consumed_at TIMESTAMP NULL,
    invalidated_at TIMESTAMP NULL,
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_verif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_verif_user_purpose ON verification_challenges(user_id, purpose);
CREATE INDEX idx_verif_email_created ON verification_challenges(target_email, created_at);

CREATE TABLE password_reset_challenges (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    code_hash VARCHAR(128) NOT NULL,
    reset_token_hash VARCHAR(128) NULL,
    verified_at TIMESTAMP NULL,
    expires_at TIMESTAMP NOT NULL,
    token_expires_at TIMESTAMP NULL,
    consumed_at TIMESTAMP NULL,
    invalidated_at TIMESTAMP NULL,
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pwreset_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_pwreset_user ON password_reset_challenges(user_id, created_at);

CREATE TABLE refresh_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash VARCHAR(128) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP NULL,
    user_agent VARCHAR(255),
    ip_address VARCHAR(64),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_refresh_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_refresh_user ON refresh_sessions(user_id);

CREATE TABLE instructor_approval_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL,
    institution VARCHAR(190),
    instructor_code VARCHAR(80),
    review_note VARCHAR(500),
    reviewed_by BIGINT NULL,
    reviewed_at TIMESTAMP NULL,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_iar_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_iar_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX idx_iar_status ON instructor_approval_requests(status);
CREATE INDEX idx_iar_user ON instructor_approval_requests(user_id);

CREATE TABLE courses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    instructor_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    difficulty VARCHAR(32) NOT NULL,
    learning_objectives TEXT,
    thumbnail_url VARCHAR(500),
    status VARCHAR(32) NOT NULL,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_courses_instructor FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_courses_status ON courses(status);
CREATE INDEX idx_courses_instructor ON courses(instructor_id);
CREATE INDEX idx_courses_category_diff ON courses(category, difficulty);

CREATE TABLE topics (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_topic_course_name UNIQUE (course_id, name),
    CONSTRAINT fk_topics_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE enrollments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_accessed_at TIMESTAMP NULL,
    CONSTRAINT uk_enrollment_course_student UNIQUE (course_id, student_id),
    CONSTRAINT fk_enroll_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT fk_enroll_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_enroll_student ON enrollments(student_id);

CREATE TABLE study_materials (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,
    instructor_id BIGINT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    file_size BIGINT NOT NULL,
    processing_status VARCHAR(32) NOT NULL,
    processing_error VARCHAR(1000),
    extracted_text LONGTEXT,
    page_count INT NOT NULL DEFAULT 0,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_mat_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT fk_mat_instructor FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_mat_course ON study_materials(course_id);
CREATE INDEX idx_mat_status ON study_materials(processing_status);

CREATE TABLE document_sections (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    material_id BIGINT NOT NULL,
    section_index INT NOT NULL,
    page_number INT NULL,
    heading VARCHAR(255),
    content TEXT NOT NULL,
    char_count INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_docsec_material FOREIGN KEY (material_id) REFERENCES study_materials(id) ON DELETE CASCADE
);
CREATE INDEX idx_docsec_material ON document_sections(material_id, section_index);

CREATE TABLE ai_generation_jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,
    instructor_id BIGINT NOT NULL,
    assessment_id BIGINT NULL,
    title VARCHAR(200) NOT NULL,
    stage VARCHAR(40) NOT NULL,
    status VARCHAR(32) NOT NULL,
    progress_percent INT NOT NULL DEFAULT 0,
    requested_count INT NOT NULL,
    generated_count INT NOT NULL DEFAULT 0,
    verified_count INT NOT NULL DEFAULT 0,
    question_type VARCHAR(32) NOT NULL,
    difficulty VARCHAR(32) NOT NULL,
    topic_focus VARCHAR(150),
    material_ids_json VARCHAR(500) NOT NULL,
    provider_name VARCHAR(64),
    error_message VARCHAR(1000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_aijob_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT fk_aijob_instructor FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_aijob_instructor ON ai_generation_jobs(instructor_id);

CREATE TABLE questions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,
    instructor_id BIGINT NOT NULL,
    topic_id BIGINT NULL,
    topic_name VARCHAR(150) NOT NULL,
    ai_job_id BIGINT NULL,
    question_text TEXT NOT NULL,
    question_type VARCHAR(32) NOT NULL,
    difficulty VARCHAR(32) NOT NULL,
    correct_answer TEXT NOT NULL,
    explanation TEXT,
    marks DECIMAL(6,2) NOT NULL DEFAULT 1.00,
    review_status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
    evidence_verified BOOLEAN NOT NULL DEFAULT FALSE,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_q_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT fk_q_instructor FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_q_topic FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL,
    CONSTRAINT fk_q_aijob FOREIGN KEY (ai_job_id) REFERENCES ai_generation_jobs(id) ON DELETE SET NULL
);
CREATE INDEX idx_q_course_status ON questions(course_id, review_status);
CREATE INDEX idx_q_topic_diff ON questions(topic_name, difficulty);

CREATE TABLE question_options (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    question_id BIGINT NOT NULL,
    option_key VARCHAR(10) NOT NULL,
    option_text TEXT NOT NULL,
    option_order INT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_qopt_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);
CREATE INDEX idx_qopt_question ON question_options(question_id);

CREATE TABLE question_sources (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    question_id BIGINT NOT NULL,
    material_id BIGINT NULL,
    document_name VARCHAR(255) NOT NULL,
    page_number INT NULL,
    section_heading VARCHAR(255),
    excerpt TEXT NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    verification_note VARCHAR(500),
    CONSTRAINT fk_qsrc_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
    CONSTRAINT fk_qsrc_material FOREIGN KEY (material_id) REFERENCES study_materials(id) ON DELETE SET NULL
);
CREATE INDEX idx_qsrc_question ON question_sources(question_id);

CREATE TABLE assessments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,
    instructor_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    instructions TEXT,
    duration_minutes INT NOT NULL DEFAULT 30,
    total_marks DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    passing_percentage DECIMAL(5,2) NOT NULL DEFAULT 50.00,
    available_from TIMESTAMP NULL,
    available_until TIMESTAMP NULL,
    max_attempts INT NOT NULL DEFAULT 1,
    shuffle_questions BOOLEAN NOT NULL DEFAULT FALSE,
    shuffle_options BOOLEAN NOT NULL DEFAULT FALSE,
    result_visibility VARCHAR(40) NOT NULL DEFAULT 'IMMEDIATE',
    explanation_visibility VARCHAR(40) NOT NULL DEFAULT 'AFTER_SUBMIT',
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    is_practice BOOLEAN NOT NULL DEFAULT FALSE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_assess_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT fk_assess_instructor FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_assess_course_status ON assessments(course_id, status);

CREATE TABLE assessment_questions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    assessment_id BIGINT NOT NULL,
    question_id BIGINT NULL,
    question_order INT NOT NULL,
    marks DECIMAL(6,2) NOT NULL,
    snapshot_text TEXT NOT NULL,
    snapshot_type VARCHAR(32) NOT NULL,
    snapshot_difficulty VARCHAR(32) NOT NULL,
    snapshot_topic VARCHAR(150) NOT NULL,
    snapshot_correct_answer TEXT NOT NULL,
    snapshot_explanation TEXT,
    snapshot_options_json TEXT,
    snapshot_source_json TEXT,
    CONSTRAINT fk_aq_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
    CONSTRAINT fk_aq_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE SET NULL
);
CREATE INDEX idx_aq_assessment ON assessment_questions(assessment_id, question_order);

CREATE TABLE assessment_attempts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    assessment_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    attempt_number INT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'IN_PROGRESS',
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    submitted_at TIMESTAMP NULL,
    score DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    total_marks DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    correct_count INT NOT NULL DEFAULT 0,
    incorrect_count INT NOT NULL DEFAULT 0,
    unanswered_count INT NOT NULL DEFAULT 0,
    pending_manual_count INT NOT NULL DEFAULT 0,
    question_order_json TEXT,
    option_order_json TEXT,
    time_taken_seconds INT NOT NULL DEFAULT 0,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uk_attempt_unique UNIQUE (assessment_id, student_id, attempt_number),
    CONSTRAINT fk_att_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
    CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_att_student ON assessment_attempts(student_id);
CREATE INDEX idx_att_assessment ON assessment_attempts(assessment_id);

CREATE TABLE attempt_answers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attempt_id BIGINT NOT NULL,
    assessment_question_id BIGINT NOT NULL,
    answer_text TEXT,
    is_correct BOOLEAN NULL,
    marks_awarded DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    graded_status VARCHAR(32) NOT NULL DEFAULT 'UNANSWERED',
    instructor_feedback VARCHAR(500),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_attans_unique UNIQUE (attempt_id, assessment_question_id),
    CONSTRAINT fk_attans_attempt FOREIGN KEY (attempt_id) REFERENCES assessment_attempts(id) ON DELETE CASCADE,
    CONSTRAINT fk_attans_aq FOREIGN KEY (assessment_question_id) REFERENCES assessment_questions(id) ON DELETE CASCADE
);

CREATE TABLE student_topic_mastery (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    topic_name VARCHAR(150) NOT NULL,
    total_answered INT NOT NULL DEFAULT 0,
    correct_count INT NOT NULL DEFAULT 0,
    mastery_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    mastery_level VARCHAR(32) NOT NULL DEFAULT 'INSUFFICIENT_DATA',
    last_assessed_at TIMESTAMP NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_mastery_unique UNIQUE (student_id, course_id, topic_name),
    CONSTRAINT fk_mastery_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_mastery_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);
CREATE INDEX idx_mastery_student ON student_topic_mastery(student_id);
CREATE INDEX idx_mastery_course ON student_topic_mastery(course_id);

CREATE TABLE practice_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    topic_name VARCHAR(150) NOT NULL,
    reason VARCHAR(500),
    status VARCHAR(32) NOT NULL DEFAULT 'IN_PROGRESS',
    question_ids_json TEXT NOT NULL,
    answers_json TEXT,
    total_questions INT NOT NULL DEFAULT 0,
    correct_count INT NOT NULL DEFAULT 0,
    score_percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    CONSTRAINT fk_prac_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_prac_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);
CREATE INDEX idx_prac_student ON practice_sessions(student_id);

CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    type VARCHAR(40) NOT NULL,
    link_url VARCHAR(300),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_recipient FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_notif_recipient_read ON notifications(recipient_id, is_read);

CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_id BIGINT NULL,
    actor_email VARCHAR(190),
    actor_role VARCHAR(32),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(80),
    entity_id VARCHAR(64),
    details VARCHAR(1000),
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
CREATE INDEX idx_audit_is_demo ON audit_logs(is_demo);

CREATE TABLE platform_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value VARCHAR(500) NOT NULL,
    description VARCHAR(300),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
