package com.learnova.email;

public interface EmailService {
    void sendEmailVerificationCode(String toEmail, String fullName, String code, int expirationMinutes);
    void sendPasswordResetCode(String toEmail, String fullName, String code, int expirationMinutes);
    void sendInstructorApproved(String toEmail, String fullName, String note);
    void sendInstructorRejected(String toEmail, String fullName, String reason);
}
