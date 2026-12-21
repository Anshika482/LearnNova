package com.learnova.email;

public final class EmailTemplates {
    private EmailTemplates() {}

    private static String wrap(String title, String bodyHtml) {
        return """
                <!DOCTYPE html>
                <html>
                <body style="margin:0;padding:24px;background:#FAFAFC;font-family:Inter,Arial,sans-serif;color:#111827;">
                  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E5E7EB;box-shadow:0 4px 20px rgba(17,24,39,0.06);">
                    <div style="background:linear-gradient(135deg,#111827 0%%,#4F46E5 60%%,#7C3AED 100%%);padding:24px 32px;color:#FFFFFF;">
                      <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;">Learnova</div>
                      <div style="font-size:13px;opacity:0.85;margin-top:4px;">%s</div>
                    </div>
                    <div style="padding:32px;font-size:15px;line-height:1.6;color:#334155;">
                      %s
                    </div>
                    <div style="padding:18px 32px;background:#F8FAFC;border-top:1px solid #E5E7EB;font-size:12px;color:#64748B;">
                      This is an automated message from Learnova. Please do not share verification codes with anyone.
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(escape(title), bodyHtml);
    }

    public static String verificationHtml(String fullName, String code, int minutes) {
        String body = """
                <p style="margin:0 0 16px;">Hi <strong>%s</strong>,</p>
                <p style="margin:0 0 20px;">Use the one-time verification code below to confirm your email address on Learnova:</p>
                <div style="background:#F3E8FF;border:1px solid #DDD6FE;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
                  <div style="font-size:32px;font-weight:700;letter-spacing:8px;color:#4F46E5;">%s</div>
                </div>
                <p style="margin:0 0 8px;font-size:14px;">This code expires in <strong>%d minutes</strong> and can only be used once.</p>
                <p style="margin:0;font-size:13px;color:#64748B;">If you did not request this email, you can safely ignore it.</p>
                """.formatted(escape(fullName), escape(code), minutes);
        return wrap("Email Verification", body);
    }

    public static String verificationText(String fullName, String code, int minutes) {
        return "Hi %s,\n\nYour Learnova email verification code is: %s\n\nThis code expires in %d minutes and can only be used once.\n\nIf you did not request this, please ignore this email."
                .formatted(fullName, code, minutes);
    }

    public static String resetHtml(String fullName, String code, int minutes) {
        String body = """
                <p style="margin:0 0 16px;">Hi <strong>%s</strong>,</p>
                <p style="margin:0 0 20px;">We received a request to reset your Learnova password. Enter this one-time code to continue:</p>
                <div style="background:#ECFEFF;border:1px solid #A5F3FC;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
                  <div style="font-size:32px;font-weight:700;letter-spacing:8px;color:#0D9488;">%s</div>
                </div>
                <p style="margin:0 0 8px;font-size:14px;">This code expires in <strong>%d minutes</strong> and is single-use.</p>
                <p style="margin:0;font-size:13px;color:#64748B;">If you did not request a password reset, no action is needed and your password remains unchanged.</p>
                """.formatted(escape(fullName), escape(code), minutes);
        return wrap("Password Reset Request", body);
    }

    public static String resetText(String fullName, String code, int minutes) {
        return "Hi %s,\n\nYour Learnova password reset code is: %s\n\nThis code expires in %d minutes and can only be used once.\n\nIf you did not request a password reset, please ignore this email."
                .formatted(fullName, code, minutes);
    }

    public static String instructorApprovedHtml(String fullName, String note, String loginUrl) {
        String noteBlock = (note == null || note.isBlank()) ? "" :
                "<p style=\"background:#F0FDFA;border-left:4px solid #0D9488;padding:12px 16px;border-radius:6px;margin:16px 0;\"><strong>Reviewer note:</strong> " + escape(note) + "</p>";
        String body = """
                <p style="margin:0 0 16px;">Hi <strong>%s</strong>,</p>
                <p style="margin:0 0 16px;">Congratulations! Your Learnova instructor account has been approved. You can now create courses, upload study materials, generate AI-powered quizzes, and track student performance.</p>
                %s
                <div style="margin:24px 0;">
                  <a href="%s" style="display:inline-block;background:#4F46E5;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Go to Learnova</a>
                </div>
                """.formatted(escape(fullName), noteBlock, escape(loginUrl));
        return wrap("Instructor Application Approved", body);
    }

    public static String instructorApprovedText(String fullName, String note, String loginUrl) {
        return "Hi %s,\n\nYour Learnova instructor account has been approved!%s\n\nSign in here: %s"
                .formatted(fullName, (note == null || note.isBlank()) ? "" : "\nReviewer note: " + note, loginUrl);
    }

    public static String instructorRejectedHtml(String fullName, String reason) {
        String body = """
                <p style="margin:0 0 16px;">Hi <strong>%s</strong>,</p>
                <p style="margin:0 0 16px;">Thank you for applying to teach on Learnova. Unfortunately, your instructor application was not approved at this time.</p>
                <p style="background:#FEF2F2;border-left:4px solid #DC2626;padding:12px 16px;border-radius:6px;margin:16px 0;"><strong>Reason:</strong> %s</p>
                <p style="margin:0;font-size:13px;color:#64748B;">You may contact your platform administrator if you have questions.</p>
                """.formatted(escape(fullName), escape(reason == null || reason.isBlank() ? "No reason provided." : reason));
        return wrap("Instructor Application Update", body);
    }

    public static String instructorRejectedText(String fullName, String reason) {
        return "Hi %s,\n\nYour Learnova instructor application was not approved.\nReason: %s"
                .formatted(fullName, reason == null || reason.isBlank() ? "No reason provided." : reason);
    }

    private static String escape(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
