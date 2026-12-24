import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { LoadingState } from '@/components/feedback/StateViews';
import { LoginPage } from '@/pages/auth/LoginPage';

// Lazy-load staff-only application modules for optimal bundle performance
const DashboardPage = lazy(() =>
  import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/auth/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const MembersPage = lazy(() =>
  import('@/pages/members/MembersPage').then((m) => ({ default: m.MembersPage })),
);
const MemberDetailPage = lazy(() =>
  import('@/pages/members/MemberDetailPage').then((m) => ({ default: m.MemberDetailPage })),
);
const TrainersPage = lazy(() =>
  import('@/pages/trainers/TrainersPage').then((m) => ({ default: m.TrainersPage })),
);
const ExercisesPage = lazy(() =>
  import('@/pages/exercises/ExercisesPage').then((m) => ({ default: m.ExercisesPage })),
);
const WorkoutTemplatesPage = lazy(() =>
  import('@/pages/workouts/WorkoutTemplatesPage').then((m) => ({
    default: m.WorkoutTemplatesPage,
  })),
);
const DietPlansPage = lazy(() =>
  import('@/pages/diets/DietPlansPage').then((m) => ({ default: m.DietPlansPage })),
);
const AttendancePage = lazy(() =>
  import('@/pages/attendance/AttendancePage').then((m) => ({ default: m.AttendancePage })),
);
const HolidayRequestsPage = lazy(() =>
  import('@/pages/attendance/HolidayRequestsPage').then((m) => ({
    default: m.HolidayRequestsPage,
  })),
);
const ScheduleAdjustmentsPage = lazy(() =>
  import('@/pages/attendance/ScheduleAdjustmentsPage').then((m) => ({
    default: m.ScheduleAdjustmentsPage,
  })),
);
const WorkoutLogsPage = lazy(() =>
  import('@/pages/progress/WorkoutLogsPage').then((m) => ({ default: m.WorkoutLogsPage })),
);
const StrengthProgressionPage = lazy(() =>
  import('@/pages/progress/StrengthProgressionPage').then((m) => ({
    default: m.StrengthProgressionPage,
  })),
);
const WeightTrackingPage = lazy(() =>
  import('@/pages/progress/WeightTrackingPage').then((m) => ({ default: m.WeightTrackingPage })),
);
const BodyMeasurementsPage = lazy(() =>
  import('@/pages/progress/BodyMeasurementsPage').then((m) => ({
    default: m.BodyMeasurementsPage,
  })),
);
const ProgressPhotosPage = lazy(() =>
  import('@/pages/progress/ProgressPhotosPage').then((m) => ({ default: m.ProgressPhotosPage })),
);
const MonthlyAnalysisPage = lazy(() =>
  import('@/pages/reports/MonthlyAnalysisPage').then((m) => ({ default: m.MonthlyAnalysisPage })),
);
const ReportsPage = lazy(() =>
  import('@/pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const WhatsappMessagesPage = lazy(() =>
  import('@/pages/whatsapp/WhatsappMessagesPage').then((m) => ({
    default: m.WhatsappMessagesPage,
  })),
);
const RetentionPage = lazy(() =>
  import('@/pages/retention/RetentionPage').then((m) => ({ default: m.RetentionPage })),
);
const AuditLogsPage = lazy(() =>
  import('@/pages/settings/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

const PageSuspense: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense fallback={<LoadingState label="Loading module…" />}>{children}</Suspense>
);

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Staff-Only Login (Zero Member Web Routes Exist) */}
            <Route path="/login" element={<LoginPage />} />

            {/* Authenticated Owner & Trainer Workspace */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route
                path="/dashboard"
                element={
                  <PageSuspense>
                    <DashboardPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/profile"
                element={
                  <PageSuspense>
                    <ProfilePage />
                  </PageSuspense>
                }
              />
              <Route
                path="/members"
                element={
                  <PageSuspense>
                    <MembersPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/members/:memberId"
                element={
                  <PageSuspense>
                    <MemberDetailPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/trainers"
                element={
                  <ProtectedRoute allowedRoles={['OWNER']}>
                    <PageSuspense>
                      <TrainersPage />
                    </PageSuspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exercises"
                element={
                  <PageSuspense>
                    <ExercisesPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/workout-templates"
                element={
                  <PageSuspense>
                    <WorkoutTemplatesPage mode="REGULAR_GOAL" />
                  </PageSuspense>
                }
              />
              <Route
                path="/beginner-programme"
                element={
                  <PageSuspense>
                    <WorkoutTemplatesPage mode="BEGINNER_15_DAY" />
                  </PageSuspense>
                }
              />
              <Route
                path="/diet-plans"
                element={
                  <PageSuspense>
                    <DietPlansPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/attendance"
                element={
                  <PageSuspense>
                    <AttendancePage />
                  </PageSuspense>
                }
              />
              <Route
                path="/holiday-requests"
                element={
                  <PageSuspense>
                    <HolidayRequestsPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/schedule-adjustments"
                element={
                  <PageSuspense>
                    <ScheduleAdjustmentsPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/workout-logs"
                element={
                  <PageSuspense>
                    <WorkoutLogsPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/strength-progression"
                element={
                  <PageSuspense>
                    <StrengthProgressionPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/weight-tracking"
                element={
                  <PageSuspense>
                    <WeightTrackingPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/body-measurements"
                element={
                  <PageSuspense>
                    <BodyMeasurementsPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/progress-photos"
                element={
                  <PageSuspense>
                    <ProgressPhotosPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/monthly-analysis"
                element={
                  <PageSuspense>
                    <MonthlyAnalysisPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/reports"
                element={
                  <PageSuspense>
                    <ReportsPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/whatsapp"
                element={
                  <PageSuspense>
                    <WhatsappMessagesPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/retention"
                element={
                  <PageSuspense>
                    <RetentionPage />
                  </PageSuspense>
                }
              />
              <Route
                path="/audit-logs"
                element={
                  <ProtectedRoute allowedRoles={['OWNER']}>
                    <PageSuspense>
                      <AuditLogsPage />
                    </PageSuspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowedRoles={['OWNER']}>
                    <PageSuspense>
                      <SettingsPage />
                    </PageSuspense>
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
