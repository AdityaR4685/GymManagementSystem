# API Integration Reference

This document maps every frontend module in `src/` to the exact REST endpoints specified in `07_API_Documentation.md` (v1.1).

> **Base URL**: Configured via `VITE_API_BASE_URL` (e.g. `https://<domain>/api/v1`). Zero ports or hosts are hardcoded.
> **Demo Mode**: Controlled strictly via `VITE_DEMO_MODE=true`. Real API failures **never** fall back to sample data.
> **Authentication**: Access token held **strictly in React memory** (`Authorization: Bearer <token>`); refresh token managed by the backend's `HttpOnly; Secure; SameSite=Strict` cookie scoped to `/api/v1/auth`.
> **Channel Separation**: Zero member-facing routes, logins, or API calls exist. Meta WhatsApp webhooks (`Group 21`) are backend-only.

## Integrated Endpoints

| Frontend Module | API File | Endpoint | Method | Role / Permission |
|---|---|---|---|---|
| Auth (`MOD-01`) | `auth.api.ts` | `/auth/login` | `POST` | Public (Owner/Trainer only) |
| Auth (`MOD-01`) | `auth.api.ts` | `/auth/refresh` | `POST` | Refresh cookie |
| Auth (`MOD-01`) | `auth.api.ts` | `/auth/logout` | `POST` | `OWNER`, `TRAINER` |
| Auth / Profile (`MOD-01`) | `auth.api.ts` | `/auth/me` | `GET` | `OWNER`, `TRAINER` |
| Dashboard (`MOD-02`) | `dashboard.api.ts` | `/dashboard/overview` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Trainers (`MOD-01`) | `trainers.api.ts` | `/trainers` | `GET`, `POST` | `OWNER` |
| Trainers (`MOD-01`) | `trainers.api.ts` | `/trainers/:trainerId` | `PATCH` | `OWNER` |
| Trainers (`MOD-01`) | `trainers.api.ts` | `/trainers/:trainerId/status` | `PATCH` | `OWNER` |
| Members (`MOD-03`) | `members.api.ts` | `/members` | `GET`, `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Members (`MOD-03`) | `members.api.ts` | `/members/:memberId` | `GET`, `PATCH` | `OWNER`, `TRAINER` (`PC-003`) |
| Members (`MOD-03`) | `members.api.ts` | `/members/:memberId/status` | `PATCH` | `OWNER`, `TRAINER` (`PC-003`) |
| Goals (`MOD-04`) | `members.api.ts` | `/members/:memberId/goal` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Health (`MOD-27`) | `members.api.ts` | `/members/:memberId/health` | `PUT` | `OWNER`, `TRAINER` (`PC-003`) |
| Consents (`MOD-27`) | `members.api.ts` | `/members/:memberId/consents` | `PUT` | `OWNER`, `TRAINER` (`PC-003`) |
| Subscription (`MOD-30`) | `members.api.ts` | `/members/:memberId/subscription` | `PATCH` | `OWNER`, `TRAINER` (`PC-003`) |
| Discontinue (`MOD-30`) | `members.api.ts` | `/members/:memberId/discontinue` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Exercises (`MOD-05`) | `exercises.api.ts` | `/exercise-categories` | `GET`, `POST` | `GET`: Staff; `POST`: `canManageExercises` |
| Exercises (`MOD-05`) | `exercises.api.ts` | `/exercises` | `GET`, `POST` | `GET`: Staff; `POST`: `canManageExercises` |
| Exercises (`MOD-05`) | `exercises.api.ts` | `/exercises/:exerciseId` | `PATCH` | `canManageExercises` |
| Exercise Media (`MOD-06`) | `exercises.api.ts` | `/exercises/:exerciseId/media` | `GET`, `POST` | `GET`: Staff; `POST`: `canManageExercises` |
| Exercise Media (`MOD-06`) | `exercises.api.ts` | `/exercise-media/:mediaId` | `DELETE` | `canManageExercises` |
| Workouts (`MOD-07`, `08`) | `workouts.api.ts` | `/workout-templates` | `GET`, `POST` | `GET`: Staff; `POST`: `canManageTemplates` |
| Workouts (`MOD-07`, `08`) | `workouts.api.ts` | `/workout-templates/:templateId` | `GET`, `PUT` | `GET`: Staff; `PUT`: `canManageTemplates` |
| Assignments (`MOD-11`) | `workouts.api.ts` | `/members/:memberId/workout-assignments` | `GET`, `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Assignments (`MOD-11`) | `workouts.api.ts` | `/workout-assignments/:assignmentId` | `PUT` | `OWNER`, `TRAINER` (`PC-003`) |
| Beginner (`MOD-08`) | `workouts.api.ts` | `/workout-assignments/:assignmentId/complete-beginner` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Diet Templates (`MOD-09`, `10`) | `diets.api.ts` | `/diet-templates` | `GET`, `POST` | `GET`: Staff; `POST`: `canManageTemplates` |
| Diet Templates (`MOD-09`, `10`) | `diets.api.ts` | `/diet-templates/:templateId` | `PUT` | `canManageTemplates` |
| Diet Assign (`MOD-11`) | `diets.api.ts` | `/members/:memberId/diet-assignments` | `GET`, `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Diet Assign (`MOD-11`) | `diets.api.ts` | `/diet-assignments/:assignmentId` | `PUT` | `OWNER`, `TRAINER` (`PC-003`) |
| Attendance (`MOD-12`) | `attendance.api.ts` | `/attendance` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Attendance (`MOD-12`) | `attendance.api.ts` | `/attendance/bulk` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Holiday Requests (`MOD-13`) | `attendance.api.ts` | `/leave-requests` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Holiday Requests (`MOD-13`) | `attendance.api.ts` | `/leave-requests/:leaveRequestId/review` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Schedule Adj (`MOD-14`) | `attendance.api.ts` | `/schedule-adjustments` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Schedule Adj (`MOD-14`) | `attendance.api.ts` | `/schedule-adjustments/:adjustmentId/approve` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Workout Logs (`MOD-16`, `17`, `19`) | `progress.api.ts` | `/workout-sessions` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Workout Logs (`MOD-16`, `17`, `19`) | `progress.api.ts` | `/workout-sessions/:sessionId` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Workout Logs (`MOD-16`) | `progress.api.ts` | `/members/:memberId/workout-sessions` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Exercise Sets (`MOD-17`) | `progress.api.ts` | `/workout-sessions/:sessionId/sets` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Exercise Sets (`MOD-17`) | `progress.api.ts` | `/workout-sessions/:sessionId/sets/:setLogId` | `PATCH` | `OWNER`, `TRAINER` (`PC-003`) |
| Strength (`MOD-18`) | `progress.api.ts` | `/members/:memberId/strength-history` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Strength (`MOD-18`) | `progress.api.ts` | `/strength-suggestions` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Strength (`MOD-18`) | `progress.api.ts` | `/strength-suggestions/:suggestionId/review` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Weight (`MOD-20`) | `progress.api.ts` | `/members/:memberId/weights` | `GET`, `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Measurements (`MOD-21`) | `progress.api.ts` | `/members/:memberId/measurements` | `GET`, `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Progress Photos (`MOD-22`) | `progress.api.ts` | `/progress-photos` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Progress Photos (`MOD-22`) | `progress.api.ts` | `/progress-photos/:photoId/review` | `PATCH` | `OWNER`, `TRAINER` (`PC-003`) |
| Progress Photos (`MOD-22`) | `progress.api.ts` | `/members/:memberId/progress-photos` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Photo Compare (`MOD-23`) | `progress.api.ts` | `/members/:memberId/progress-photos/compare` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Monthly Analysis (`MOD-24`) | `reports.api.ts` | `/members/:memberId/monthly-analysis/generate` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Monthly Analysis (`MOD-24`) | `reports.api.ts` | `/members/:memberId/monthly-analysis` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| Monthly Analysis (`MOD-24`) | `reports.api.ts` | `/monthly-analysis/:analysisId/remarks` | `PUT` | `OWNER`, `TRAINER` (`PC-003`) |
| PDF Reports (`MOD-25`) | `reports.api.ts` | `/monthly-analysis/:analysisId/approve-and-generate-pdf` | `POST` | `canApproveReports` |
| PDF Reports (`MOD-25`) | `reports.api.ts` | `/monthly-reports/:reportId/download` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| PDF Reports (`MOD-25`) | `reports.api.ts` | `/monthly-reports/:reportId/send-whatsapp` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| WhatsApp (`MOD-15`, `26`, `28`) | `whatsapp.api.ts` | `/whatsapp/messages` | `GET` | `OWNER`, `TRAINER` (`PC-003`) |
| WhatsApp (`MOD-26`, `28`) | `whatsapp.api.ts` | `/whatsapp/messages/send` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| WhatsApp (`MOD-28`) | `whatsapp.api.ts` | `/whatsapp/messages/:messageId/retry` | `POST` | `OWNER`, `TRAINER` (`PC-003`) |
| Archive (`MOD-30`) | `retention.api.ts` | `/retention/archived-members` | `GET` | `OWNER` (Trainer per `PC-030`) |
| Retention (`MOD-30`) | `retention.api.ts` | `/retention/members/:memberId` | `GET` | `OWNER` (Trainer per `PC-030`) |
| Reactivation (`MOD-30`) | `retention.api.ts` | `/retention/members/:memberId/reactivate` | `POST` | `OWNER`, `TRAINER` (`PC-030`) |
| Deletion Jobs (`MOD-30`) | `retention.api.ts` | `/retention/deletion-jobs` | `GET` | `OWNER` |
| Deletion Jobs (`MOD-30`) | `retention.api.ts` | `/retention/deletion-jobs/:jobId/retry` | `POST` | `OWNER` |
| Policies (`MOD-30`) | `retention.api.ts` | `/retention/policies` | `GET` | `OWNER` |
| Policies (`MOD-30`) | `retention.api.ts` | `/retention/policies/current` | `PUT` | `OWNER` |
| Legal Holds (`MOD-30`) | `retention.api.ts` | `/retention/legal-holds` | `GET` | `OWNER` (`PC-031`) |
| Legal Holds (`MOD-30`) | `retention.api.ts` | `/retention/members/:memberId/legal-holds` | `POST` | `OWNER` (`PC-031`) |
| Legal Holds (`MOD-30`) | `retention.api.ts` | `/retention/legal-holds/:holdId/release` | `PATCH` | `OWNER` (`PC-031`) |
| Settings (`MOD-29`) | `settings.api.ts` | `/settings` | `GET`, `PUT` | `OWNER` |
| Audit Logs (`MOD-29`) | `settings.api.ts` | `/audit-logs` | `GET` | `OWNER` |

## Missing / Undocumented Backend Dependencies (Not Invented)

1. **Global Reports Listing (`GET /monthly-reports`)**: Only approve/generate, download, and send endpoints exist in `07_API_Documentation.md`.
2. **Self-Service Password Reset / Rotation**: Marked `PROPOSED` in `01_Requirements.md`; no REST endpoint documented yet.
3. **Structured Health Readings (`member_health_readings`)**: Marked `PROPOSED` in `06_Database_Design.md`; no REST endpoint documented yet.
4. **Retention Extension Request (`PC-029`)**: `PENDING APPROVAL`; no endpoint exists.
5. **Member-Scoped Progress Photo List Filter**: `GET /progress-photos` does not list `memberId` in its documented query parameters.
6. **Non-PII Deletion Audit Log Listing**: Deletion job monitoring is exposed via `GET /retention/deletion-jobs`, while a dedicated `GET /retention/deletion-audit-logs` endpoint is not documented.
7. **Delete/Archive Endpoints for Exercises & Common Templates**: Only `DELETE /exercise-media/:mediaId` is documented; no delete endpoints exist for exercises, workout templates, or diet templates.
8. **WhatsApp Conversation States Inspection**: No staff REST endpoint exists to view live `whatsapp_conversation_states`.
