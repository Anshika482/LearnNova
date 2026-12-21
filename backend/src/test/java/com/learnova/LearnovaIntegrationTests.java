package com.learnova;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnova.email.LocalDevEmailService;
import com.learnova.entity.*;
import com.learnova.repository.InstructorApprovalRequestRepository;
import com.learnova.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LearnovaIntegrationTests {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;
    @Autowired UserRepository userRepo;
    @Autowired InstructorApprovalRequestRepository approvalRepo;
    @Autowired LocalDevEmailService localEmail;
    @Autowired PasswordEncoder passwordEncoder;

    private String extractOtp(String email) {
        var msgs = localEmail.getMessagesFor(email);
        assertFalse(msgs.isEmpty(), "Expected local dev email for " + email);
        Matcher m = Pattern.compile("\\b(\\d{6})\\b").matcher(msgs.get(0).textBody());
        assertTrue(m.find(), "Expected 6-digit OTP in email body");
        return m.group(1);
    }

    @Test
    void demoConfig_isDisabledInNonDemoProfile() throws Exception {
        mvc.perform(get("/api/demo/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled", is(false)));
    }

    @Test
    void registrationBlocksAdminRoleAndDuplicateEmail() throws Exception {
        var adminAttempt = Map.of(
                "fullName", "Bad Actor",
                "email", "bad@learnova.test",
                "password", "StrongPass!1",
                "confirmPassword", "StrongPass!1",
                "role", "ADMIN"
        );
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(adminAttempt)))
                .andExpect(status().isForbidden());

        var validStudent = Map.of(
                "fullName", "Unique Student",
                "email", "unique.stu@learnova.test",
                "password", "StrongPass!1",
                "confirmPassword", "StrongPass!1",
                "role", "STUDENT"
        );
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(validStudent)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.status", is("PENDING_EMAIL_VERIFICATION")));

        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(validStudent)))
                .andExpect(status().isConflict());
    }

    @Test
    void fullEmailVerificationAndProtectedDashboardFlow() throws Exception {
        String email = "verifyflow@learnova.test";
        var reg = Map.of(
                "fullName", "Verify Student",
                "email", email,
                "password", "StrongPass!1",
                "confirmPassword", "StrongPass!1",
                "role", "STUDENT"
        );
        var res = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andReturn();
        String token = om.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();

        // Unverified student CANNOT access student dashboard
        mvc.perform(get("/api/analytics/student")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        // Request OTP
        mvc.perform(post("/api/auth/email/send-code")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Resend cooldown enforced
        mvc.perform(post("/api/auth/email/send-code")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isTooManyRequests());

        // Invalid OTP fails
        mvc.perform(post("/api/auth/email/verify")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"000001\"}"))
                .andExpect(status().isBadRequest());

        // Valid OTP activates student
        String otp = extractOtp(email);
        mvc.perform(post("/api/auth/email/verify")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("code", otp))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("ACTIVE")))
                .andExpect(jsonPath("$.emailVerified", is(true)));

        // Verified student CAN access dashboard
        mvc.perform(get("/api/analytics/student")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void forgotPasswordAndSessionInvalidationFlow() throws Exception {
        String email = "resetflow@learnova.test";
        User u = new User();
        u.setFullName("Reset User");
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("OldPass!2026"));
        u.setRole(Role.STUDENT);
        u.setStatus(AccountStatus.ACTIVE);
        u.setEmailVerified(true);
        u.setEmailVerifiedAt(Instant.now());
        userRepo.save(u);

        // Login to obtain refresh token
        var loginRes = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", email, "password", "OldPass!2026"))))
                .andExpect(status().isOk())
                .andReturn();
        String oldRefresh = om.readTree(loginRes.getResponse().getContentAsString()).get("refreshToken").asText();

        // Unknown email returns same generic message (no enumeration)
        mvc.perform(post("/api/auth/password/forgot")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", "nobody@learnova.test"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", is("If an account exists for this email, a reset code has been sent.")));

        mvc.perform(post("/api/auth/password/forgot")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isOk());

        String otp = extractOtp(email);
        var verifyRes = mvc.perform(post("/api/auth/password/verify-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", email, "code", otp))))
                .andExpect(status().isOk())
                .andReturn();
        String resetToken = om.readTree(verifyRes.getResponse().getContentAsString()).get("resetToken").asText();

        mvc.perform(post("/api/auth/password/reset")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "resetToken", resetToken,
                                "newPassword", "NewPass!2026",
                                "confirmPassword", "NewPass!2026"
                        ))))
                .andExpect(status().isOk());

        // Prior refresh session MUST be revoked
        mvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("refreshToken", oldRefresh))))
                .andExpect(status().isUnauthorized());

        // New password works
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", email, "password", "NewPass!2026"))))
                .andExpect(status().isOk());
    }

    @Test
    void instructorApprovalCourseAssessmentAndGradingEndToEnd() throws Exception {
        // Seed admin
        User admin = new User();
        admin.setFullName("Test Admin");
        admin.setEmail("admin.it@learnova.test");
        admin.setPasswordHash(passwordEncoder.encode("AdminPass!1"));
        admin.setRole(Role.ADMIN);
        admin.setStatus(AccountStatus.ACTIVE);
        admin.setEmailVerified(true);
        userRepo.save(admin);

        // Register instructor & verify email
        String instEmail = "inst.it@learnova.test";
        var iReg = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "fullName", "Dr. Test", "email", instEmail,
                                "password", "InstPass!1", "confirmPassword", "InstPass!1", "role", "INSTRUCTOR"
                        ))))
                .andExpect(status().isCreated()).andReturn();
        String instToken = om.readTree(iReg.getResponse().getContentAsString()).get("accessToken").asText();

        mvc.perform(post("/api/auth/email/send-code").header("Authorization", "Bearer " + instToken))
                .andExpect(status().isOk());
        String instOtp = extractOtp(instEmail);
        mvc.perform(post("/api/auth/email/verify").header("Authorization", "Bearer " + instToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("code", instOtp))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PENDING_INSTRUCTOR_APPROVAL")));

        // Pending instructor CANNOT create course yet
        mvc.perform(post("/api/courses").header("Authorization", "Bearer " + instToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "title", "Blocked Course", "description", "Should be rejected until approved.",
                                "category", "CS", "difficulty", "BEGINNER"
                        ))))
                .andExpect(status().isForbidden());

        // Admin approves instructor
        var adminLogin = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", "admin.it@learnova.test", "password", "AdminPass!1"))))
                .andExpect(status().isOk()).andReturn();
        String adminToken = om.readTree(adminLogin.getResponse().getContentAsString()).get("accessToken").asText();

        Long reqId = approvalRepo.findByDemoAndStatusOrderByCreatedAtDesc(false, ApprovalStatus.PENDING).get(0).getId();
        mvc.perform(post("/api/admin/instructor-requests/" + reqId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"note\":\"Approved\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("APPROVED")));

        // Approved instructor creates & publishes course
        var courseRes = mvc.perform(post("/api/courses").header("Authorization", "Bearer " + instToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "title", "Algorithms 101",
                                "description", "Learn sorting, graphs, and dynamic programming step by step.",
                                "category", "CS", "difficulty", "INTERMEDIATE"
                        ))))
                .andExpect(status().isCreated()).andReturn();
        long courseId = om.readTree(courseRes.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(post("/api/courses/" + courseId + "/publish").header("Authorization", "Bearer " + instToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PUBLISHED")));

        // Add approved question
        var qRes = mvc.perform(post("/api/questions").header("Authorization", "Bearer " + instToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "courseId", courseId, "topicName", "Sorting",
                                "questionText", "What is the average time complexity of merge sort?",
                                "questionType", "MULTIPLE_CHOICE", "difficulty", "INTERMEDIATE",
                                "correctAnswer", "B", "marks", 2,
                                "options", java.util.List.of(
                                        Map.of("optionKey", "A", "optionText", "O(n)"),
                                        Map.of("optionKey", "B", "optionText", "O(n log n)"),
                                        Map.of("optionKey", "C", "optionText", "O(n^2)"),
                                        Map.of("optionKey", "D", "optionText", "O(1)")
                                )
                        ))))
                .andExpect(status().isCreated()).andReturn();
        long qId = om.readTree(qRes.getResponse().getContentAsString()).get("id").asLong();

        // Build & publish assessment
        var aRes = mvc.perform(post("/api/assessments").header("Authorization", "Bearer " + instToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "courseId", courseId, "title", "Sorting Quiz", "durationMinutes", 10,
                                "passingPercentage", 50, "maxAttempts", 1, "questionIds", java.util.List.of(qId)
                        ))))
                .andExpect(status().isCreated()).andReturn();
        long assessId = om.readTree(aRes.getResponse().getContentAsString()).get("id").asLong();
        mvc.perform(post("/api/assessments/" + assessId + "/publish").header("Authorization", "Bearer " + instToken))
                .andExpect(status().isOk());

        // Enroll verified student
        User stu = new User();
        stu.setFullName("Test Student");
        stu.setEmail("stu.it@learnova.test");
        stu.setPasswordHash(passwordEncoder.encode("StuPass!1"));
        stu.setRole(Role.STUDENT);
        stu.setStatus(AccountStatus.ACTIVE);
        stu.setEmailVerified(true);
        userRepo.save(stu);
        var sLogin = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", "stu.it@learnova.test", "password", "StuPass!1"))))
                .andReturn();
        String stuToken = om.readTree(sLogin.getResponse().getContentAsString()).get("accessToken").asText();

        mvc.perform(post("/api/courses/" + courseId + "/enroll").header("Authorization", "Bearer " + stuToken))
                .andExpect(status().isOk());

        // Duplicate enrollment blocked
        mvc.perform(post("/api/courses/" + courseId + "/enroll").header("Authorization", "Bearer " + stuToken))
                .andExpect(status().isConflict());

        // Start attempt & verify correct answer is NEVER leaked in payload
        var startRes = mvc.perform(post("/api/assessments/" + assessId + "/start")
                        .header("Authorization", "Bearer " + stuToken))
                .andExpect(status().isOk()).andReturn();
        String startBody = startRes.getResponse().getContentAsString();
        assertFalse(startBody.contains("correctAnswer"), "Correct answers must never leak during attempt");
        long attemptId = om.readTree(startBody).get("attemptId").asLong();
        long aqId = om.readTree(startBody).get("questions").get(0).get("assessmentQuestionId").asLong();

        // Submit & verify auto-grade
        mvc.perform(post("/api/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + stuToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("answers", Map.of(String.valueOf(aqId), "B")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passed", is(true)))
                .andExpect(jsonPath("$.percentage", is(100.0)));

        // Duplicate submission rejected
        mvc.perform(post("/api/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + stuToken))
                .andExpect(status().isConflict());
    }
}
