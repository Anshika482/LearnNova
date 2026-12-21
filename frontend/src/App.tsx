import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

// Public & Auth
import { LandingPage } from './pages/public/LandingPage';
import { ExploreCoursesPage } from './pages/public/ExploreCoursesPage';
import { CourseDetailPage } from './pages/public/CourseDetailPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { VerifyEmailPage } from './pages/public/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { PendingApprovalPage } from './pages/public/PendingApprovalPage';

// Student
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { MyLearningPage } from './pages/student/MyLearningPage';
import { StudentCourseDetailPage } from './pages/student/StudentCourseDetailPage';
import { StudentAssessmentsPage } from './pages/student/StudentAssessmentsPage';
import { AssessmentInstructionsPage, AssessmentAttemptPage } from './pages/student/AssessmentAttemptPage';
import { AttemptResultsPage } from './pages/student/AttemptResultsPage';
import { LearningGapPage } from './pages/student/LearningGapPage';
import { StudentPracticePage, PracticeHistoryPage } from './pages/student/StudentPracticePage';

// Instructor
import { InstructorDashboardPage } from './pages/instructor/InstructorDashboardPage';
import { InstructorCoursesPage } from './pages/instructor/InstructorCoursesPage';
import { InstructorDocumentsPage } from './pages/instructor/InstructorDocumentsPage';
import { AiQuizStudioPage } from './pages/instructor/AiQuizStudioPage';
import { QuestionBankPage } from './pages/instructor/QuestionBankPage';
import { InstructorAssessmentsPage } from './pages/instructor/InstructorAssessmentsPage';
import { InstructorAnalyticsPage, ClassHeatmapPage } from './pages/instructor/InstructorAnalyticsAndHeatmapPage';

// Admin
import {
  AdminDashboardPage, AdminInstructorRequestsPage, AdminUsersPage, AdminAuditLogsPage, AdminSettingsPage,
} from './pages/admin/AdminPages';

// Shared
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/courses" element={<ExploreCoursesPage />} />
            <Route path="/courses/:id" element={<CourseDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-email" element={<ProtectedRoute allowUnverified allowPendingApproval><VerifyEmailPage /></ProtectedRoute>} />
            <Route path="/pending-approval" element={<ProtectedRoute allowPendingApproval><PendingApprovalPage /></ProtectedRoute>} />

            {/* Student Routes */}
            <Route path="/student/dashboard" element={<ProtectedRoute roles={['STUDENT']}><StudentDashboardPage /></ProtectedRoute>} />
            <Route path="/student/my-learning" element={<ProtectedRoute roles={['STUDENT']}><MyLearningPage /></ProtectedRoute>} />
            <Route path="/student/courses/:id" element={<ProtectedRoute roles={['STUDENT']}><StudentCourseDetailPage /></ProtectedRoute>} />
            <Route path="/student/assessments" element={<ProtectedRoute roles={['STUDENT']}><StudentAssessmentsPage /></ProtectedRoute>} />
            <Route path="/student/assessments/:id" element={<ProtectedRoute roles={['STUDENT']}><AssessmentInstructionsPage /></ProtectedRoute>} />
            <Route path="/student/attempts/:attemptId" element={<ProtectedRoute roles={['STUDENT']}><AssessmentAttemptPage /></ProtectedRoute>} />
            <Route path="/student/results/:attemptId" element={<ProtectedRoute roles={['STUDENT', 'INSTRUCTOR']}><AttemptResultsPage /></ProtectedRoute>} />
            <Route path="/student/learning-gaps" element={<ProtectedRoute roles={['STUDENT']}><LearningGapPage /></ProtectedRoute>} />
            <Route path="/student/mastery" element={<ProtectedRoute roles={['STUDENT']}><LearningGapPage /></ProtectedRoute>} />
            <Route path="/student/practice" element={<ProtectedRoute roles={['STUDENT']}><StudentPracticePage /></ProtectedRoute>} />
            <Route path="/student/practice-history" element={<ProtectedRoute roles={['STUDENT']}><PracticeHistoryPage /></ProtectedRoute>} />

            {/* Instructor Routes */}
            <Route path="/instructor/dashboard" element={<ProtectedRoute roles={['INSTRUCTOR']}><InstructorDashboardPage /></ProtectedRoute>} />
            <Route path="/instructor/courses" element={<ProtectedRoute roles={['INSTRUCTOR']}><InstructorCoursesPage /></ProtectedRoute>} />
            <Route path="/instructor/courses/:id/students" element={<ProtectedRoute roles={['INSTRUCTOR']}><InstructorCoursesPage /></ProtectedRoute>} />
            <Route path="/instructor/documents" element={<ProtectedRoute roles={['INSTRUCTOR']}><InstructorDocumentsPage /></ProtectedRoute>} />
            <Route path="/instructor/ai-studio" element={<ProtectedRoute roles={['INSTRUCTOR']}><AiQuizStudioPage /></ProtectedRoute>} />
            <Route path="/instructor/question-review" element={<ProtectedRoute roles={['INSTRUCTOR']}><QuestionBankPage defaultStatus="DRAFT" /></ProtectedRoute>} />
            <Route path="/instructor/question-bank" element={<ProtectedRoute roles={['INSTRUCTOR']}><QuestionBankPage /></ProtectedRoute>} />
            <Route path="/instructor/assessments" element={<ProtectedRoute roles={['INSTRUCTOR']}><InstructorAssessmentsPage /></ProtectedRoute>} />
            <Route path="/instructor/analytics" element={<ProtectedRoute roles={['INSTRUCTOR']}><InstructorAnalyticsPage /></ProtectedRoute>} />
            <Route path="/instructor/heatmap" element={<ProtectedRoute roles={['INSTRUCTOR']}><ClassHeatmapPage /></ProtectedRoute>} />

            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="/admin/instructor-requests" element={<ProtectedRoute roles={['ADMIN']}><AdminInstructorRequestsPage /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute roles={['ADMIN']}><AdminUsersPage /></ProtectedRoute>} />
            <Route path="/admin/audit-logs" element={<ProtectedRoute roles={['ADMIN']}><AdminAuditLogsPage /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute roles={['ADMIN']}><AdminSettingsPage /></ProtectedRoute>} />

            {/* Shared Authenticated Routes */}
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
