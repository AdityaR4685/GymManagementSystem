# 07. Backend API Documentation — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | REST API & Webhook Contract Specification — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-API-007 |
| **Version** | 1.1 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval (Design Contract Only; No Express Code Written Yet) |
| **Prepared By** | Senior Backend Architect & Database Designer |
| **Base URL (`PROPOSED`)** | `https://<domain>/api/v1` |
| **Reference Documents** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md), [05_Backend_Architecture.md](file:///d:/gym_management_system/Gym_Project_Documentation/05_Backend_Architecture.md), [06_Database_Design.md](file:///d:/gym_management_system/Gym_Project_Documentation/06_Database_Design.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Senior Backend Architect | Initial complete API contract across 23 modules separating private Owner/Trainer website APIs from Meta WhatsApp webhooks. |
| 1.1 | 2026-12-23 | Senior Backend Architect | Added Group 24 Owner/Trainer APIs for Member Subscription Lifecycle, Archive Directory (`PC-030`), Retention Details & Policies (`PC-025`–`PC-029`), Reactivation, Scheduled/Failed Deletion Monitoring, and Legal Retention Holds (`PC-031`); explicitly documented backend-only BullMQ execution for automatic deletion. |

---

## 2. API Access Architecture & Security Boundaries

### 2.1 Strict Two-Channel Separation (`CONFIRMED`)
1. **Group A — Private Website REST APIs (React Owner/Trainer Website Only)**:
   - Accessible **exclusively** by authenticated `OWNER` and active `TRAINER` users via `Authorization: Bearer <access_token>`.
   - **Zero Member Web Endpoints**: There is **no** member login API, **no** member dashboard API, and **no** member portal API (`FR-AUTH-003`).
   - **Trainer Scope Note (`PC-003` Pending)**: Endpoints accessing member data enforce `gym_settings.trainer_member_scope` (`ALL_MEMBERS` vs. `ASSIGNED_ONLY`) on the backend.
   - **Sensitive Media & Health Protection (`NFR-SEC-003`)**: Member progress photographs and health records are never exposed on public endpoints. Images/PDFs return short-lived signed URLs (`TTL <= 300s`) or stream through authenticated `OWNER`/`TRAINER` routes.
2. **Group B — External Webhook Endpoints (Meta WhatsApp Cloud API Only)**:
   - Called exclusively by Meta's WhatsApp servers (`GET` verification challenge + `POST` incoming messages/media/statuses).
   - Authenticated via `hub.verify_token` (`GET`) and raw-body `X-Hub-Signature-256` HMAC verification (`POST`).
   - Deduplicated via `meta_message_id` / `meta_event_key` (`FR-WA-005`), matched via E.164 `whatsapp_number_e164` (`FR-WA-006`), and validated before saving (`FR-WA-007`).

---

## 3. Standard Response Envelope & HTTP Status Codes (`PROPOSED`)

### 3.1 Success Envelope
```json
{
  "success": true,
  "message": "Member registered successfully",
  "data": {}
}
```
Paginated list responses include an optional `meta` object:
```json
{
  "success": true,
  "message": "Members retrieved successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 85,
    "totalPages": 5
  }
}
```

### 3.2 Error Envelope
```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "whatsappNumberE164", "message": "Must be a valid E.164 number" }
    ]
  }
}
```

### 3.3 HTTP Status Codes Used

| Status Code | Meaning | Typical Usage |
|---|---|---|
| `200 OK` | Request succeeded | GET, PATCH/PUT updates, approvals, retries |
| `201 Created` | Resource created | POST registration, template creation, uploads |
| `400 Bad Request` | Malformed request or Zod validation failure | Invalid field formats, negative weights/reps |
| `401 Unauthorized` | Missing, expired, or invalid JWT / webhook signature | Unauthenticated requests, bad login credentials |
| `403 Forbidden` | Authenticated user lacks required role or scope | Trainer accessing Owner settings or unassigned member (`PC-003`) |
| `404 Not Found` | Resource UUID does not exist | Unknown member/template ID |
| `409 Conflict` | Duplicate unique constraint or invalid state transition | Duplicate WhatsApp number, editing approved report |
| `413 Payload Too Large` | Uploaded photo/video exceeds limit | Oversized media file |
| `422 Unprocessable Entity` | Business rule violation | Dispatching unapproved report, non-consented WhatsApp send |
| `429 Too Many Requests` | Rate limit exceeded | Login brute-force protection |
| `500 Internal Server Error` | Unexpected server error | Unhandled runtime failure |
| `502 Bad Gateway` | Upstream external API error | Meta WhatsApp Cloud API rejection/outage |

---

## PART A: PRIVATE WEBSITE REST APIs (OWNER & AUTHORISED TRAINERS ONLY)

> Every endpoint in **Part A** requires `Authorization: Bearer <access_token>` (except `POST /auth/login` and `POST /auth/refresh`) and strictly enforces `OWNER` / `TRAINER` RBAC.

---

### Group 1: Authentication (`FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-005`)

#### 1.1 `POST /api/v1/auth/login`
- **Purpose**: Authenticate Gym Owner or Authorised Trainer on the private website.
- **Allowed Role**: Public (Owner & Trainer accounts only; no member accounts exist).
- **Request Parameters**: None.
- **Request Body**:
```json
{
  "email": "owner@gym.com",
  "password": "StrongPassword123!"
}
```
- **Example Success Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "uuid",
      "fullName": "Rajesh Sharma",
      "email": "owner@gym.com",
      "role": "OWNER"
    }
  }
}
```
- **Error Responses**: `400` Validation error; `401` Invalid credentials; `403` Account deactivated; `429` Too many attempts.
- **Validation (Zod)**: `email` valid email string; `password` non-empty string (min 8 chars).

#### 1.2 `POST /api/v1/auth/refresh`
- **Purpose**: Issue a fresh short-lived access token using the HTTP-only refresh cookie.
- **Allowed Role**: Authenticated Owner / Trainer with valid refresh cookie.
- **Request Parameters / Body**: HTTP-only `refreshToken` cookie.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Token refreshed", "data": { "accessToken": "..." } }`
- **Error Responses**: `401` Invalid/expired/revoked refresh token; `403` User deactivated.
- **Validation**: Refresh token cookie presence and signature verification.

#### 1.3 `POST /api/v1/auth/logout`
- **Purpose**: Revoke current refresh session and clear cookie.
- **Allowed Role**: `OWNER`, `TRAINER`.
- **Request Parameters / Body**: None (uses current session).
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Logged out successfully", "data": null }`
- **Error Responses**: `401` Unauthorized.
- **Validation**: Valid Bearer JWT.

#### 1.4 `GET /api/v1/auth/me`
- **Purpose**: Return current logged-in Owner or Trainer profile and permission flags.
- **Allowed Role**: `OWNER`, `TRAINER`.
- **Request Parameters / Body**: None.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Profile fetched", "data": { "id": "uuid", "role": "TRAINER", "permissions": { "canManageExercises": true, "canManageTemplates": false } } }`
- **Error Responses**: `401` Unauthorized; `403` Inactive account.
- **Validation**: Valid Bearer JWT.

---

### Group 2: Users and Trainers (`FR-AUTH-004`, `FR-AUTH-005`)

#### 2.1 `GET /api/v1/trainers`
- **Purpose**: List all gym trainer accounts and their permission flags.
- **Allowed Role**: `OWNER`.
- **Request Parameters**: Query: `isActive` (optional boolean), `page`, `limit`.
- **Request Body**: None.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Trainers retrieved", "data": [{ "id": "uuid", "userId": "uuid", "fullName": "Amit Verma", "email": "amit@gym.com", "isActive": true, "canManageExercises": true, "canManageTemplates": false }], "meta": { "page": 1, "limit": 20, "total": 3, "totalPages": 1 } }`
- **Error Responses**: `401` Unauthorized; `403` Forbidden (Trainers denied).
- **Validation**: `isActive` boolean string; `page >= 1`, `limit <= 100`.

#### 2.2 `POST /api/v1/trainers`
- **Purpose**: Create a new Trainer account and permissions.
- **Allowed Role**: `OWNER`.
- **Request Parameters**: None.
- **Request Body**: `{ "fullName": "Amit Verma", "email": "amit@gym.com", "phoneE164": "+919876543211", "password": "TempPassword123!", "specialisation": "Strength", "canManageExercises": true, "canManageTemplates": false, "canApproveReports": true }`
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Trainer account created", "data": { "id": "uuid", "userId": "uuid", "role": "TRAINER" } }`
- **Error Responses**: `400` Validation error; `403` Forbidden; `409` Email/phone already exists.
- **Validation**: Email unique, password min 8 chars, `phoneE164` optional valid E.164.

#### 2.3 `PATCH /api/v1/trainers/:trainerId`
- **Purpose**: Update trainer profile details or granular permissions.
- **Allowed Role**: `OWNER`.
- **Request Parameters**: Path: `trainerId` (UUID).
- **Request Body**: Partial `{ "fullName", "specialisation", "canManageExercises", "canManageTemplates", "canApproveReports" }`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Trainer updated", "data": { "id": "uuid", "canManageTemplates": true } }`
- **Error Responses**: `400` Invalid UUID/body; `403` Forbidden; `404` Trainer not found.
- **Validation**: `trainerId` UUID; at least one updatable field present.

#### 2.4 `PATCH /api/v1/trainers/:trainerId/status`
- **Purpose**: Activate or deactivate a trainer account without deleting historical records.
- **Allowed Role**: `OWNER`.
- **Request Parameters**: Path: `trainerId` (UUID).
- **Request Body**: `{ "isActive": false }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Trainer status updated", "data": { "id": "uuid", "isActive": false } }`
- **Error Responses**: `400` Validation error; `403` Forbidden; `404` Not found.
- **Validation**: `isActive` strict boolean.

---

### Group 3: Members, Goals, Health Records & Consents (`FR-MEM-001`–`006`)

#### 3.1 `GET /api/v1/members`
- **Purpose**: Search and filter gym members (defaults to `membershipStatus=ACTIVE` so discontinued/archived members do not appear in daily active lists).
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`; archived listing governed by `PC-030`).
- **Request Parameters**: Query: `search` (name/WhatsApp number/code), `membershipStatus` (`ACTIVE` | `INACTIVE` | `ARCHIVED`, defaults to `ACTIVE`), `fitnessGoal`, `fitnessLevel`, `page`, `limit`.
- **Request Body**: None.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Members retrieved", "data": [{ "id": "uuid", "memberCode": "GYM-0012", "fullName": "Rohit Patil", "whatsappNumberE164": "+919822001122", "activeFitnessGoal": "MUSCLE_GAIN", "foodPreference": "NON_VEG", "membershipStatus": "ACTIVE", "subscriptionEndDate": "2027-03-23" }], "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 } }`
- **Error Responses**: `401` Unauthorized; `403` Forbidden.
- **Validation**: Optional enum checks for `membershipStatus`, `fitnessGoal`, `fitnessLevel`.

#### 3.2 `POST /api/v1/members`
- **Purpose**: Register a new gym member with profile, subscription start/end dates, baseline metrics, health info, and consents (creates **zero** web logins).
- **Allowed Role**: `OWNER`, `TRAINER`.
- **Request Parameters**: None.
- **Request Body**:
```json
{
  "fullName": "Rohit Patil",
  "whatsappNumberE164": "+919822001122",
  "joiningDate": "2026-12-23",
  "subscriptionStartDate": "2026-12-23",
  "subscriptionEndDate": "2027-03-23",
  "dateOfBirth": "1998-05-14",
  "heightCm": 175.5,
  "initialWeightKg": 68.0,
  "activeFitnessGoal": "MUSCLE_GAIN",
  "fitnessLevel": "BEGINNER",
  "foodPreference": "NON_VEG",
  "assignedTrainerId": "uuid",
  "health": {
    "hasDiabetes": false,
    "hasBloodPressureIssue": false,
    "allergies": "Peanuts",
    "dietaryRestrictions": "No pork",
    "otherHealthConditions": null,
    "healthRestrictions": "Avoid heavy overhead press initially",
    "memberProvidedReadings": null,
    "trainerObservations": "Good mobility"
  },
  "consents": {
    "whatsappOptIn": true,
    "progressPhotos": true,
    "healthData": true
  }
}
```
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Member registered successfully", "data": { "id": "uuid", "memberCode": "GYM-0012", "whatsappNumberE164": "+919822001122" } }`
- **Error Responses**: `400` Invalid fields; `409` Duplicate `whatsappNumberE164`.
- **Validation**: Valid E.164 WhatsApp number; `activeFitnessGoal` in `['MUSCLE_GAIN','FAT_LOSS','WEIGHT_GAIN']`; `foodPreference` in `['VEG','NON_VEG']`; at least one of `dateOfBirth` or `ageYears`; `initialWeightKg` positive.

#### 3.3 `GET /api/v1/members/:memberId`
- **Purpose**: Retrieve full unified member profile including active plans, goal history, health info, and consent flags.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: None.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Member profile retrieved", "data": { "id": "uuid", "fullName": "Rohit Patil", "health": { "hasDiabetes": false, "allergies": "Peanuts" }, "goalHistory": [] } }`
- **Error Responses**: `403` Unassigned member (`PC-003`); `404` Member not found.
- **Validation**: `memberId` UUID.

#### 3.4 `PATCH /api/v1/members/:memberId`
- **Purpose**: Edit member profile details while preserving historical snapshots.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: Partial updatable member fields (`fullName`, `whatsappNumberE164`, `fitnessLevel`, `foodPreference`, `heightCm`, `assignedTrainerId`).
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Member updated successfully", "data": { "id": "uuid", "fitnessLevel": "INTERMEDIATE" } }`
- **Error Responses**: `400` Validation error; `403` Forbidden; `404` Not found; `409` Duplicate WhatsApp number.
- **Validation**: E.164 format if `whatsappNumberE164` changed.

#### 3.5 `PATCH /api/v1/members/:memberId/status`
- **Purpose**: Legacy/general status endpoint aligned with `Group 24`: discontinue/archive an active member without immediately deleting historical records (`FR-MEM-003`, `FR-RET-001`). Use `POST /api/v1/retention/members/:memberId/reactivate` to restore an archived member (`FR-RET-004`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `{ "membershipStatus": "ARCHIVED", "discontinuedAt": "2026-12-23T14:30:00Z", "reason": "Member paused subscription" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Member archived and scheduled for retention window", "data": { "id": "uuid", "membershipStatus": "ARCHIVED", "deletionStatus": "PENDING", "deletionScheduledAt": "2027-03-23T14:30:00Z" } }`
- **Error Responses**: `400` Validation error; `403` Forbidden; `404` Not found; `409` Invalid transition.
- **Validation**: `membershipStatus` valid transition.

#### 3.6 `POST /api/v1/members/:memberId/goal`
- **Purpose**: Change member fitness goal while archiving previous goal history (`FR-MEM-005`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `{ "fitnessGoal": "FAT_LOSS", "effectiveDate": "2026-12-24", "changeReason": "Completed bulking phase" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Fitness goal updated and history preserved", "data": { "memberId": "uuid", "activeFitnessGoal": "FAT_LOSS" } }`
- **Error Responses**: `400` Same goal or invalid date; `404` Member not found.
- **Validation**: `fitnessGoal` enum; `effectiveDate` ISO `YYYY-MM-DD`.

#### 3.7 `PUT /api/v1/members/:memberId/health` & `PUT /api/v1/members/:memberId/consents`
- **Purpose**: Update restricted health information (`FR-MEM-006`) or explicit consent records (`NFR-SEC-004`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body (`/health`)**: `{ "hasDiabetes": true, "hasBloodPressureIssue": false, "healthRestrictions": "Monitor intensity", "allergies": "Dairy", "memberProvidedReadings": "Fasting glucose 118 mg/dL", "trainerObservations": "Prefers morning sessions" }`
- **Request Body (`/consents`)**: `{ "consentType": "WHATSAPP_MESSAGING", "isGranted": true, "preferredSendTime": "06:30:00" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Health record updated", "data": { "memberId": "uuid", "disclaimer": "For training guidance only; not medical advice." } }`
- **Error Responses**: `400` Validation error; `403` Forbidden; `404` Not found.
- **Validation**: Strict enum for `consentType`; non-empty fields sanitized.

---

### Group 4: Exercise Library (`FR-EXL-001`, `FR-EXL-003`)

#### 4.1 `GET /api/v1/exercise-categories` & `POST /api/v1/exercise-categories`
- **Purpose**: List or add exercise categories (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Legs`, `Core`, `Cardio`, `Full Body`, etc.).
- **Allowed Role**: `GET`: `OWNER`, `TRAINER`; `POST`: `OWNER`, `TRAINER` (if `canManageExercises`).
- **Request Body (`POST`)**: `{ "name": "Chest", "sortOrder": 1 }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Categories retrieved", "data": [{ "id": "uuid", "name": "Chest", "slug": "chest" }] }`
- **Error Responses**: `403` Missing permission; `409` Duplicate category.
- **Validation**: `name` 2–60 chars.

#### 4.2 `GET /api/v1/exercises`
- **Purpose**: Search and filter central Exercise Library.
- **Allowed Role**: `OWNER`, `TRAINER`.
- **Request Parameters**: Query: `search`, `categoryId`, `difficultyLevel`, `isActive`, `page`, `limit`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Exercises retrieved", "data": [{ "id": "uuid", "name": "Barbell Bench Press", "targetMuscle": "Pectorals", "difficultyLevel": "INTERMEDIATE", "media": [] }] }`
- **Error Responses**: `401` Unauthorized.
- **Validation**: Valid UUID for `categoryId` if provided.

#### 4.3 `POST /api/v1/exercises` & `PATCH /api/v1/exercises/:exerciseId`
- **Purpose**: Create or update a reusable exercise in the library.
- **Allowed Role**: `OWNER`, `TRAINER` (requires `canManageExercises`).
- **Request Parameters (`PATCH`)**: Path: `exerciseId` (UUID).
- **Request Body**: `{ "categoryId": "uuid", "name": "Barbell Bench Press", "targetMuscle": "Mid Chest", "difficultyLevel": "INTERMEDIATE", "instructions": "Lower bar to mid-chest...", "safetyGuidance": "Keep wrists neutral and use spotter." }`
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Exercise created", "data": { "id": "uuid", "name": "Barbell Bench Press" } }`
- **Error Responses**: `400` Validation error; `403` Forbidden; `409` Duplicate exercise name.
- **Validation**: `difficultyLevel` enum; `instructions` required.

---

### Group 5: Exercise Media (`FR-EXL-002`)

#### 5.1 `POST /api/v1/exercises/:exerciseId/media`
- **Purpose**: Upload a reusable demonstration photo or video (or attach external demo URL per `PC-015`) to an exercise.
- **Allowed Role**: `OWNER`, `TRAINER` (requires `canManageExercises`).
- **Request Parameters**: Path: `exerciseId` (UUID).
- **Request Body**: `multipart/form-data` (`file`, `mediaType`: `'PHOTO'|'VIDEO'`, `isPrimary`: boolean) OR JSON `{ "mediaType": "VIDEO", "externalDemoUrl": "https://...", "isPrimary": true }`.
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Exercise media attached", "data": { "id": "uuid", "mediaType": "PHOTO", "previewUrl": "https://signed..." } }`
- **Error Responses**: `400` Invalid file type; `403` Forbidden; `404` Exercise not found; `413` File too large.
- **Validation**: MIME check (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/quicktime`); max size enforced.

#### 5.2 `GET /api/v1/exercises/:exerciseId/media` & `DELETE /api/v1/exercise-media/:mediaId`
- **Purpose**: Fetch signed preview URLs for exercise media or remove an obsolete media asset.
- **Allowed Role**: `GET`: `OWNER`, `TRAINER`; `DELETE`: `OWNER`, `TRAINER` (requires `canManageExercises`).
- **Request Parameters**: Path: `exerciseId` / `mediaId` (UUID).
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Exercise media retrieved", "data": [{ "id": "uuid", "mediaType": "VIDEO", "signedUrl": "https://..." }] }`
- **Error Responses**: `403` Forbidden; `404` Not found.
- **Validation**: UUID check.

---

### Group 6: Workout Templates & 15-Day Beginner Programme (`FR-WRK-001`, `FR-WRK-005`)

#### 6.1 `GET /api/v1/workout-templates`
- **Purpose**: List common workout templates and 15-day beginner template(s) (`PC-008`).
- **Allowed Role**: `OWNER`, `TRAINER`.
- **Request Parameters**: Query: `templateType` (`REGULAR_GOAL`|`BEGINNER_15_DAY`), `fitnessGoal`, `fitnessLevel`, `isActive`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Workout templates retrieved", "data": [{ "id": "uuid", "name": "Muscle Gain Split - Beginner", "templateType": "REGULAR_GOAL", "fitnessGoal": "MUSCLE_GAIN", "totalDays": 6 }] }`
- **Error Responses**: `401` Unauthorized.
- **Validation**: Valid enum filters.

#### 6.2 `POST /api/v1/workout-templates` & `GET /api/v1/workout-templates/:templateId` & `PUT /api/v1/workout-templates/:templateId`
- **Purpose**: Create, view full day-wise structure, or update a common workout or 15-day beginner template.
- **Allowed Role**: `GET`: `OWNER`, `TRAINER`; `POST`/`PUT`: `OWNER`, `TRAINER` (requires `canManageTemplates`).
- **Request Parameters**: Path: `templateId` (UUID).
- **Request Body (`POST`/`PUT`)**:
```json
{
  "name": "15-Day Gym Orientation",
  "templateType": "BEGINNER_15_DAY",
  "fitnessGoal": null,
  "fitnessLevel": "BEGINNER",
  "totalDays": 15,
  "days": [
    {
      "dayNumber": 1,
      "dayTitle": "Day 1 - Full Body Basics",
      "isRestDay": false,
      "exercises": [
        { "exerciseId": "uuid", "sortOrder": 1, "sets": 2, "targetReps": "12", "recommendedWeightKg": 5, "restSeconds": 60 }
      ]
    }
  ]
}
```
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Workout template saved", "data": { "id": "uuid", "totalDays": 15 } }`
- **Error Responses**: `400` Validation error (e.g., `BEGINNER_15_DAY` must have 15 days; `REGULAR_GOAL` requires `fitnessGoal`); `403` Missing `canManageTemplates`.
- **Validation**: Non-rest days must have `>= 1` exercise; `dayNumber` contiguous `1..totalDays`.

---

### Group 7: Workout Assignments & Plan Customisation (`FR-WRK-002`–`006`)

#### 7.1 `POST /api/v1/members/:memberId/workout-assignments`
- **Purpose**: Assign a template (cloning into member-specific tables without altering common templates) or create a pure custom workout plan, archiving any prior active plan (`FR-WRK-002`–`004`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `{ "sourceTemplateId": "uuid-or-null", "planName": "Rohit Custom Push-Pull", "assignmentType": "REGULAR_GOAL", "startedAt": "2026-12-24", "days": [ ... ] }` *(if `days` omitted and `sourceTemplateId` provided, deep-clones template days/exercises)*.
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Workout plan assigned and previous version archived", "data": { "id": "uuid", "versionNumber": 2, "status": "ACTIVE" } }`
- **Error Responses**: `400` Validation error; `404` Member or template not found.
- **Validation**: Either `sourceTemplateId` or custom `days` required; `startedAt` ISO date.

#### 7.2 `GET /api/v1/members/:memberId/workout-assignments` & `PUT /api/v1/workout-assignments/:assignmentId`
- **Purpose**: View active & historical workout plan versions for a member, or customise an individual workout plan (creating a new version or updating active member plan without touching templates).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` / `assignmentId` (UUID); Query: `includeHistory` (boolean).
- **Request Body (`PUT`)**: `{ "createNewVersion": true, "planName": "...", "days": [ ... ] }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Member workout plan customised", "data": { "id": "uuid", "versionNumber": 3, "isActive": true } }`
- **Error Responses**: `403` Forbidden; `404` Not found; `409` Cannot edit archived/completed plan directly.
- **Validation**: Valid exercise IDs, `sets >= 1`, `restSeconds >= 0`.

#### 7.3 `POST /api/v1/workout-assignments/:assignmentId/complete-beginner`
- **Purpose**: Mark a member's 15-Day Beginner Programme as `COMPLETED` and optionally assign their regular goal-based plan (`FR-WRK-006`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `assignmentId` (UUID).
- **Request Body**: `{ "endedAt": "2026-12-23", "nextTemplateId": "uuid-optional" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "15-day beginner programme completed", "data": { "completedAssignmentId": "uuid", "nextAssignmentId": "uuid" } }`
- **Error Responses**: `400` Assignment is not `BEGINNER_15_DAY`; `404` Not found.
- **Validation**: `endedAt` valid date.

---

### Group 8: Diet Templates (`FR-DIET-001`, `FR-DIET-002`)

#### 8.1 `GET /api/v1/diet-templates` & `POST /api/v1/diet-templates` & `PUT /api/v1/diet-templates/:templateId`
- **Purpose**: Manage common Vegetarian and Non-Vegetarian diet templates across all 3 fitness goals (6 combinations).
- **Allowed Role**: `GET`: `OWNER`, `TRAINER`; `POST`/`PUT`: `OWNER`, `TRAINER` (requires `canManageTemplates`).
- **Request Parameters**: Query (`GET`): `fitnessGoal`, `foodPreference` (`VEG`|`NON_VEG`), `isActive`; Path (`PUT`): `templateId` (UUID).
- **Request Body (`POST`/`PUT`)**:
```json
{
  "name": "Fat Loss - Veg Standard",
  "fitnessGoal": "FAT_LOSS",
  "foodPreference": "VEG",
  "meals": [
    { "mealSlot": "BREAKFAST", "isOptional": false, "foodItems": "Oats 50g + Skim Milk 200ml", "nutritionInfo": { "kcal": 320 } },
    { "mealSlot": "PRE_WORKOUT", "isOptional": true, "foodItems": "1 Banana + Black Coffee" }
  ]
}
```
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Diet template saved", "data": { "id": "uuid", "fitnessGoal": "FAT_LOSS", "foodPreference": "VEG" } }`
- **Error Responses**: `400` Validation error; `403` Missing permission.
- **Validation**: `fitnessGoal` & `foodPreference` required; `mealSlot` enum; mandatory slots validated (`BREAKFAST`, `LUNCH`, `EVENING_SNACKS`, `DINNER`).

---

### Group 9: Diet Assignments (`FR-DIET-003`, `FR-DIET-004`)

#### 9.1 `GET /api/v1/members/:memberId/diet-assignments` & `POST /api/v1/members/:memberId/diet-assignments` & `PUT /api/v1/diet-assignments/:assignmentId`
- **Purpose**: View active/historical diet plans, assign a cloned Veg/Non-Veg template (checking allergy/food-preference warnings), or customise individual meals without altering templates.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` / `assignmentId` (UUID).
- **Request Body (`POST`)**: `{ "sourceTemplateId": "uuid-or-null", "planName": "Rohit Custom Veg Diet", "foodPreference": "VEG", "startedAt": "2026-12-24", "allergyOverrideNote": "Verified no peanuts", "meals": [ ... ] }`
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Diet plan assigned", "data": { "id": "uuid", "versionNumber": 1, "warnings": [] } }`
- **Error Responses**: `400` Validation error; `404` Member/template not found; `422` Food preference mismatch without explicit override note.
- **Validation**: `foodPreference` enum; `mealSlot` valid.

---

### Group 10: Attendance (`FR-ATT-001`)

#### 10.1 `GET /api/v1/attendance` & `POST /api/v1/attendance/bulk`
- **Purpose**: Load daily attendance register (pre-showing `APPROVED_LEAVE` and `SCHEDULED_REST_DAY`) and record daily attendance on the website.
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`).
- **Request Parameters (`GET`)**: Query: `date` (`YYYY-MM-DD`), `memberId` (optional), `month` (`YYYY-MM`).
- **Request Body (`POST /bulk`)**:
```json
{
  "attendanceDate": "2026-12-23",
  "entries": [
    { "memberId": "uuid", "status": "PRESENT", "notes": null },
    { "memberId": "uuid-2", "status": "SCHEDULED_REST_DAY", "notes": "Weekly rest" }
  ]
}
```
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Attendance recorded", "data": { "recordedCount": 2 } }`
- **Error Responses**: `400` Invalid status/date; `403` Forbidden.
- **Validation**: `status` strictly in `['PRESENT','ABSENT','APPROVED_LEAVE','SCHEDULED_REST_DAY']`.

---

### Group 11: Leave Requests Received Through WhatsApp (`FR-ATT-002`–`005`)

#### 11.1 `GET /api/v1/leave-requests`
- **Purpose**: List member holiday requests submitted via WhatsApp (plus any trainer-entered leave) for website review.
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`).
- **Request Parameters**: Query: `status` (`PENDING`|`APPROVED`|`REJECTED`), `memberId`, `page`, `limit`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Leave requests retrieved", "data": [{ "id": "uuid", "memberName": "Rohit Patil", "startDate": "2026-12-26", "endDate": "2026-12-27", "status": "PENDING", "source": "MEMBER_WHATSAPP" }] }`
- **Error Responses**: `401` Unauthorized; `403` Forbidden.
- **Validation**: Valid status enum.

#### 11.2 `POST /api/v1/leave-requests/:leaveRequestId/review`
- **Purpose**: Approve or reject a WhatsApp holiday request on the private website. On approval, marks `APPROVED_LEAVE` in `attendance`, generates a `schedule_adjustments` suggestion if workouts are missed, and queues WhatsApp confirmation.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `leaveRequestId` (UUID).
- **Request Body**: `{ "decision": "APPROVED", "trainerRemarks": "Enjoy your break; schedule adjustment ready for review." }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Holiday approved; schedule adjustment suggested", "data": { "leaveRequestId": "uuid", "status": "APPROVED", "scheduleAdjustmentId": "uuid" } }`
- **Error Responses**: `404` Not found; `409` Request already reviewed.
- **Validation**: `decision` in `['APPROVED','REJECTED']`.

#### 11.3 `GET /api/v1/schedule-adjustments` & `POST /api/v1/schedule-adjustments/:adjustmentId/approve`
- **Purpose**: Review system-suggested post-holiday workout shifts, edit if needed, approve on the website, and send the revised schedule to the member via WhatsApp (`FR-ATT-004`, `FR-ATT-005`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `adjustmentId` (UUID); Query (`GET`): `status`.
- **Request Body (`POST`)**: `{ "decision": "MODIFIED_APPROVED", "approvedSchedule": [ { "memberWorkoutDayId": "uuid", "scheduledDate": "2026-12-28" } ], "sendWhatsappUpdate": true }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Schedule adjustment approved and WhatsApp notification queued", "data": { "id": "uuid", "status": "MODIFIED_APPROVED" } }`
- **Error Responses**: `400` Recovery rule violation/validation error; `404` Not found; `409` Already processed.
- **Validation**: `decision` in `['APPROVED','MODIFIED_APPROVED','REJECTED']`; valid ISO dates.

---

### Group 12: Workout Sessions (`FR-LOG-001`–`004`, `FR-LOG-005`)

#### 12.1 `GET /api/v1/workout-sessions` & `GET /api/v1/workout-sessions/:sessionId`
- **Purpose**: View daily workout completion summaries submitted by members via WhatsApp (or logged by trainers), including set counts, completion %, and estimated calories burned.
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`).
- **Request Parameters**: Query: `memberId`, `fromDate`, `toDate`, `source`, `page`, `limit`; Path: `sessionId` (UUID).
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Workout session retrieved", "data": { "id": "uuid", "sessionDate": "2026-12-23", "totalAssignedSets": 12, "totalCompletedSets": 10, "completionPercentage": 83.33, "source": "MEMBER_WHATSAPP", "calorieEstimate": { "estimatedCalories": 245.5, "isEstimate": true, "calculationStatus": "ESTIMATED" } } }`
- **Error Responses**: `403` Forbidden; `404` Not found.
- **Validation**: Valid UUID & date range.

#### 12.2 `POST /api/v1/members/:memberId/workout-sessions`
- **Purpose**: Allow an authorised trainer to record a workout session manually on the website (tagged `TRAINER_WEBSITE`) when assisting on the gym floor.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `{ "assignmentId": "uuid", "memberWorkoutDayId": "uuid", "sessionDate": "2026-12-23", "durationMinutes": 50, "difficultyFeedback": "Moderate", "sets": [ ... ] }`
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Workout session recorded", "data": { "id": "uuid", "completionPercentage": 100 } }`
- **Error Responses**: `400` Validation error; `409` Duplicate session for same day.
- **Validation**: `durationMinutes > 0`.

---

### Group 13: Completed Exercise Sets (`FR-LOG-002`, `FR-LOG-003`)

#### 13.1 `PATCH /api/v1/workout-sessions/:sessionId/sets/:setLogId` & `POST /api/v1/workout-sessions/:sessionId/sets`
- **Purpose**: Inspect, add, or trainer-correct individual completed/skipped sets, actual reps, and actual weight lifted (recalculating session completion %, `strength_history`, and `calorie_estimates`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `sessionId`, `setLogId` (UUID).
- **Request Body**: `{ "status": "COMPLETED", "actualReps": 10, "actualWeightKg": 25.0, "durationSeconds": null }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Set log updated and metrics recalculated", "data": { "id": "uuid", "status": "COMPLETED", "actualWeightKg": 25.0 } }`
- **Error Responses**: `400` Negative weight/reps; `404` Not found.
- **Validation**: `status` in `['COMPLETED','SKIPPED','NOT_COMPLETED']`; `actualReps >= 0`; `actualWeightKg >= 0`.

---

### Group 14: Strength Tracking & Progression Approvals (`FR-STR-001`–`003`)

#### 14.1 `GET /api/v1/members/:memberId/strength-history`
- **Purpose**: Retrieve longitudinal exercise-wise strength progression data for charts/tables.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID); Query: `exerciseId` (optional UUID), `fromDate`, `toDate`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Strength history retrieved", "data": [{ "recordedDate": "2026-12-01", "exerciseName": "Bench Press", "maxWeightKg": 20.0, "bestReps": 10 }, { "recordedDate": "2026-12-15", "exerciseName": "Bench Press", "maxWeightKg": 25.0, "bestReps": 10 }] }`
- **Error Responses**: `403` Forbidden; `404` Member not found.
- **Validation**: Valid UUIDs/dates.

#### 14.2 `GET /api/v1/strength-suggestions` & `POST /api/v1/strength-suggestions/:suggestionId/review`
- **Purpose**: View pending automated progression suggestions and explicitly **Approve**, **Modify & Approve**, or **Reject** them before updating the member's plan (`FR-STR-003`).
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`).
- **Request Parameters**: Query (`GET`): `status`, `memberId`; Path (`POST`): `suggestionId` (UUID).
- **Request Body (`POST`)**: `{ "decision": "MODIFIED_APPROVED", "approvedPrescription": { "sets": 3, "targetReps": "10", "recommendedWeightKg": 25.0 }, "notifyMemberViaWhatsapp": true }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Progression approved and member workout plan updated", "data": { "id": "uuid", "status": "MODIFIED_APPROVED" } }`
- **Error Responses**: `400` Validation error; `404` Not found; `409` Suggestion already reviewed.
- **Validation**: `decision` in `['APPROVED','MODIFIED_APPROVED','REJECTED']`; positive numeric targets.

---

### Group 15: Weight Tracking (`FR-WGT-001`, `FR-WGT-002`)

#### 15.1 `GET /api/v1/members/:memberId/weights` & `POST /api/v1/members/:memberId/weights`
- **Purpose**: Retrieve complete weight history (`MEMBER_WHATSAPP` vs. `TRAINER_VERIFIED`) with starting/current/delta stats, or record a `TRAINER_VERIFIED` gym weigh-in on the website.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID); Query (`GET`): `entrySource`, `fromDate`, `toDate`.
- **Request Body (`POST`)**: `{ "weightKg": 78.2, "recordedAt": "2026-12-23T07:30:00Z", "notes": "Morning gym scale weigh-in" }` *(Backend enforces `entrySource = 'TRAINER_VERIFIED'`)*.
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Trainer-verified weight recorded", "data": { "id": "uuid", "weightKg": 78.2, "entrySource": "TRAINER_VERIFIED" } }`
- **Error Responses**: `400` Out-of-range weight (`15 < weightKg < 400`); `404` Member not found.
- **Validation**: `weightKg` numeric `> 15` and `< 400`.

---

### Group 16: Body Measurements (`FR-PRO-003`)

#### 16.1 `GET /api/v1/members/:memberId/measurements` & `POST /api/v1/members/:memberId/measurements`
- **Purpose**: View historical monthly body measurements with month-to-month deltas, or record new measurements on the private website.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body (`POST`)**: `{ "measuredDate": "2026-12-23", "weightKg": 78.2, "waistCm": 84.5, "chestCm": 101.0, "armsCm": 36.5, "thighsCm": 56.0, "customMeasurements": { "shouldersCm": 118.0 }, "notes": "Monthly check-in" }`
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Body measurements recorded", "data": { "id": "uuid", "measurementMonth": "2026-12-01" } }`
- **Error Responses**: `400` Negative measurements; `404` Member not found.
- **Validation**: All numeric cm/kg fields `> 0`; `measuredDate` ISO date.

---

### Group 17: Progress Photographs Received Through WhatsApp (`FR-PRO-001`, `FR-PRO-002`)

> **Privacy Rule (`NFR-SEC-003`)**: No endpoint returns permanent public URLs. Website viewing returns short-lived signed URLs (`TTL <= 300s`) only after Owner/Trainer authorisation.

#### 17.1 `GET /api/v1/progress-photos` & `GET /api/v1/members/:memberId/progress-photos/compare`
- **Purpose**: List incoming WhatsApp photos awaiting trainer review (`reviewStatus = PENDING_REVIEW`), or fetch two-month side-by-side Front/Side/Back signed comparison URLs.
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`).
- **Request Parameters**: Query (`GET /progress-photos`): `reviewStatus`, `photoType`, `month` (`YYYY-MM`); Query (`/compare`): `monthA` (`YYYY-MM`), `monthB` (`YYYY-MM`).
- **Example Success Response (`200 OK` on `/compare`)**:
```json
{
  "success": true,
  "message": "Comparison photos retrieved",
  "data": {
    "monthA": { "month": "2026-11", "front": { "id": "uuid", "signedUrl": "https://...", "reviewStatus": "APPROVED" }, "side": null, "back": null },
    "monthB": { "month": "2026-12", "front": { "id": "uuid", "signedUrl": "https://...", "reviewStatus": "APPROVED" }, "side": { "id": "uuid", "signedUrl": "https://..." }, "back": { "id": "uuid", "signedUrl": "https://..." } }
  }
}
```
- **Error Responses**: `400` Invalid `YYYY-MM`; `403` Forbidden; `404` Member not found.
- **Validation**: `monthA`, `monthB` regex `^\d{4}-(0[1-9]|1[0-2])$`.

#### 17.2 `PATCH /api/v1/progress-photos/:photoId/review`
- **Purpose**: Allow trainer on website to verify, reclassify (`FRONT`, `SIDE`, `BACK`), or mark `NEEDS_RETAKE` for WhatsApp-submitted photographs (`FR-PRO-001`, `WF-029`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `photoId` (UUID).
- **Request Body**: `{ "photoType": "SIDE", "reviewStatus": "APPROVED", "photoMonth": "2026-12" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Progress photo reviewed and classified", "data": { "id": "uuid", "photoType": "SIDE", "reviewStatus": "APPROVED" } }`
- **Error Responses**: `400` Validation error; `404` Photo not found.
- **Validation**: `photoType` in `['FRONT','SIDE','BACK','UNCLASSIFIED']`; `reviewStatus` in `['PENDING_REVIEW','APPROVED','NEEDS_RETAKE']`.

#### 17.3 `POST /api/v1/members/:memberId/progress-photos`
- **Purpose**: Allow authorised trainer to manually upload Front/Side/Back photographs on behalf of a member when required (`FR-PRO-001`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `multipart/form-data` (`file`, `photoMonth`: `YYYY-MM`, `photoType`: `'FRONT'|'SIDE'|'BACK'`).
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Progress photo uploaded privately", "data": { "id": "uuid", "source": "TRAINER_UPLOAD", "reviewStatus": "APPROVED" } }`
- **Error Responses**: `400` Invalid file; `413` Too large; `422` Photo consent not granted.
- **Validation**: Image MIME check; checks `member_consents` for `PROGRESS_PHOTOS`.

---

### Group 18: Monthly Analytics (`FR-REP-001`–`003`)

#### 18.1 `POST /api/v1/members/:memberId/monthly-analysis/generate` & `GET /api/v1/members/:memberId/monthly-analysis`
- **Purpose**: Compile or retrieve the 6-pillar monthly analysis and factual Marathi/English draft observations (`DRAFT` status).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID); Query (`GET`): `month` (`YYYY-MM`).
- **Request Body (`POST`)**: `{ "month": "2026-12" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Monthly analysis compiled", "data": { "id": "uuid", "status": "DRAFT", "attendanceSummary": {}, "workoutSummary": {}, "strengthSummary": {}, "bodyProgressSummary": {}, "calorieSummary": { "isEstimate": true }, "consistencySummary": {}, "draftObservationText": "..." } }`
- **Error Responses**: `400` Invalid month; `404` Member not found; `409` Already approved (cannot overwrite approved analysis without reopening).
- **Validation**: `month` format `YYYY-MM`.

#### 18.2 `PUT /api/v1/monthly-analysis/:analysisId/remarks`
- **Purpose**: Allow trainer to edit monthly observations, add trainer comments, and enter next-month suggestions (`FR-REP-003`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `analysisId` (UUID).
- **Request Body**: `{ "editedObservationText": "या महिन्यात...", "trainerComments": "Consistent form improvement.", "nextMonthSuggestions": "Increase squat depth and protein intake." }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Trainer remarks saved", "data": { "analysisId": "uuid", "isApproved": false } }`
- **Error Responses**: `400` Validation error; `404` Not found.
- **Validation**: `editedObservationText` non-empty UTF-8 string.

---

### Group 19: PDF Reports (`FR-REP-004`, `FR-REP-005`)

#### 19.1 `POST /api/v1/monthly-analysis/:analysisId/approve-and-generate-pdf`
- **Purpose**: Approve the monthly analysis, lock remarks, and render the 12-section Unicode/Marathi PDF into private storage (`FR-REP-004`).
- **Allowed Role**: `OWNER`, `TRAINER` (requires `canApproveReports` & `PC-003`).
- **Request Parameters**: Path: `analysisId` (UUID).
- **Request Body**: `{ "passwordProtect": false }` *(subject to `PC-016`)*.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Monthly report approved and PDF generated", "data": { "reportId": "uuid", "status": "APPROVED", "downloadUrl": "https://signed..." } }`
- **Error Responses**: `403` Missing approval permission; `404` Analysis not found.
- **Validation**: `passwordProtect` optional boolean.

#### 19.2 `GET /api/v1/monthly-reports/:reportId/download` & `POST /api/v1/monthly-reports/:reportId/send-whatsapp`
- **Purpose**: Generate a short-lived private download URL for Owner/Trainer, or dispatch the approved PDF directly to the member via WhatsApp as a document/protected attachment (`FR-REP-005`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `reportId` (UUID).
- **Request Body (`send-whatsapp`)**: `{ "customCaption": "Your December progress report is ready." }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Monthly PDF report queued for WhatsApp delivery", "data": { "reportId": "uuid", "whatsappMessageId": "uuid", "status": "SENT" } }`
- **Error Responses**: `404` Not found; `422` Report not `APPROVED` or member opted out of WhatsApp; `502` Meta API failure.
- **Validation**: Report must be `APPROVED`; member `whatsappOptIn` must be true.

---

### Group 20: WhatsApp Messaging (`FR-WA-002`–`004`, `FR-WA-008`)

#### 20.1 `GET /api/v1/whatsapp/messages`
- **Purpose**: Search two-way (inbound + outbound) WhatsApp message history, delivery statuses, error codes, and unrecognised/clarification threads (`MOD-28`).
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`).
- **Request Parameters**: Query: `memberId`, `direction` (`INBOUND`|`OUTBOUND`), `status`, `messageType`, `fromDate`, `toDate`, `page`, `limit`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "WhatsApp messages retrieved", "data": [{ "id": "uuid", "memberId": "uuid", "direction": "INBOUND", "messageType": "WEIGHT_LOG", "contentSummary": "Today's weight 78.5 kg", "status": "PROCESSED", "occurredAt": "2026-12-23T06:15:00Z" }] }`
- **Error Responses**: `401` Unauthorized; `403` Forbidden.
- **Validation**: Valid direction/status enums.

#### 20.2 `POST /api/v1/whatsapp/messages/send`
- **Purpose**: Manually trigger an outbound approved WhatsApp message (e.g., daily workout, diet, reminder, or demo) to an active opted-in member.
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: None.
- **Request Body**: `{ "memberId": "uuid", "messageType": "DAILY_WORKOUT", "targetDate": "2026-12-23" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "WhatsApp message sent", "data": { "whatsappMessageId": "uuid", "status": "SENT" } }`
- **Error Responses**: `404` Member not found; `409` Duplicate send for same `idempotency_key`; `422` Inactive member or no WhatsApp opt-in; `502` Meta API error.
- **Validation**: `memberId` UUID; `messageType` enum.

#### 20.3 `POST /api/v1/whatsapp/messages/:messageId/retry`
- **Purpose**: Retry a `FAILED` outbound WhatsApp message cleanly without duplicating already succeeded deliveries (`WF-039`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `messageId` (UUID).
- **Request Body**: None.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Message retry dispatched", "data": { "id": "uuid", "status": "SENT", "retryCount": 1 } }`
- **Error Responses**: `404` Not found; `409` Message is not in `FAILED` state; `502` Meta API error.
- **Validation**: `messageId` UUID; verifies `direction === 'OUTBOUND'` and `status === 'FAILED'`.

---

### Group 22: Dashboard Statistics (`MOD-02`, `FR-WA-008`)

#### 22.1 `GET /api/v1/dashboard/overview`
- **Purpose**: Return operational summary KPIs and pending trainer review queues (pending WhatsApp holiday requests, pending schedule adjustments, pending strength progression suggestions, pending WhatsApp photos, draft monthly reports, failed WhatsApp messages, and messages needing clarification).
- **Allowed Role**: `OWNER`, `TRAINER` (scoped by `PC-003`).
- **Request Parameters**: Query: `date` (optional `YYYY-MM-DD`, defaults to today in gym timezone).
- **Example Success Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Dashboard overview retrieved",
  "data": {
    "activeMembersCount": 120,
    "todayAttendance": { "present": 64, "absent": 8, "approvedLeave": 3, "restDay": 15, "unmarked": 30 },
    "pendingQueues": {
      "leaveRequests": 2,
      "scheduleAdjustments": 2,
      "strengthSuggestions": 5,
      "progressPhotosForReview": 4,
      "draftMonthlyReports": 10,
      "failedWhatsappMessages": 1,
      "whatsappNeedsClarification": 1,
      "archivedMembersPendingDeletion": 4,
      "failedDeletionJobs": 0
    }
  }
}
```
- **Error Responses**: `401` Unauthorized.
- **Validation**: Optional ISO date.

---

### Group 23: Settings & Audit Logs (`FR-SET-001`, `FR-SET-002`, `FR-WA-009`)

#### 23.1 `GET /api/v1/settings` & `PUT /api/v1/settings`
- **Purpose**: View or update gym profile, timezone, `PC-003` trainer member scope, recovery hours, custom measurement fields, WhatsApp schedules, and Owner-controlled WABA credentials.
- **Allowed Role**: `OWNER` only (`Trainers` strictly denied `403`).
- **Request Body (`PUT`)**: `{ "gymName": "Iron Core Fitness", "timezone": "Asia/Kolkata", "trainerMemberScope": "ALL_MEMBERS", "defaultRecoveryHours": 48, "whatsappDailySendTime": "06:00:00", "whatsappLanguageMode": "MARATHI_ENGLISH", "whatsappReplyMode": "GUIDED_INTERACTIVE", "unknownNumberPolicy": "AUTO_REPLY_CONTACT_DESK", "customMeasurementFields": ["Shoulders", "Calves"], "wabaPhoneNumberId": "...", "wabaAccessToken": "..." }` *(token masked in GET responses)*.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Settings updated", "data": { "timezone": "Asia/Kolkata", "wabaConfigured": true } }`
- **Error Responses**: `400` Invalid IANA timezone or time format; `403` Forbidden (Owner only).
- **Validation**: Valid IANA timezone (`Intl.DateTimeFormat`); `HH:mm:ss` time format.

#### 23.2 `GET /api/v1/audit-logs`
- **Purpose**: Allow Owner to inspect immutable audit history for critical system changes (`FR-SET-002`).
- **Allowed Role**: `OWNER` only.
- **Request Parameters**: Query: `entityType`, `entityId`, `actorUserId`, `fromDate`, `toDate`, `page`, `limit`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Audit logs retrieved", "data": [{ "id": "uuid", "actorRole": "TRAINER", "action": "PROGRESSION_APPROVED", "entityType": "strength_progression_suggestions", "createdAt": "2026-12-23T09:10:00Z" }] }`
- **Error Responses**: `403` Forbidden (Owner only).
- **Validation**: Valid UUID/date filters.

---

### Group 24: Member Subscription Lifecycle, Data Retention & Deletion Monitoring (`MOD-30`, `FR-RET-001`–`007`)

> **Important Security Notice**: Automatic permanent deletion runs **exclusively** inside the backend's authenticated **Redis + BullMQ** scheduled worker (`WF-049`–`WF-051`). There is **NO** public or unauthenticated HTTP endpoint that triggers member data deletion, and **NO** member website endpoints exist.

#### 24.1 `PATCH /api/v1/members/:memberId/subscription`
- **Purpose**: Update an active member's `subscriptionStartDate` or extend `subscriptionEndDate` (e.g., renewal prior to expiry `WF-040`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `{ "subscriptionStartDate": "2026-12-23", "subscriptionEndDate": "2027-06-23" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Subscription dates updated", "data": { "memberId": "uuid", "membershipStatus": "ACTIVE", "subscriptionEndDate": "2027-06-23" } }`
- **Error Responses**: `400` End date before start date; `403` Forbidden; `404` Member not found; `409` Member is archived/deleted (use `/reactivate` instead).
- **Validation**: Valid ISO dates with `subscriptionEndDate >= subscriptionStartDate`.

#### 24.2 `POST /api/v1/members/:memberId/discontinue`
- **Purpose**: Formally discontinue a member's subscription, immediately archive them (`INACTIVE` / `ARCHIVED`), remove from active lists, stop daily WhatsApp automation, cancel pending routine notifications, and schedule retention deletion (`WF-041`–`WF-043`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `{ "discontinuedAt": "2026-12-23", "reason": "Member relocated" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Subscription discontinued and member moved to restricted archive", "data": { "memberId": "uuid", "membershipStatus": "ARCHIVED", "archivedAt": "2026-12-23T15:00:00Z", "retentionPeriodDays": 90, "retentionApprovalStatus": "PENDING_APPROVAL", "deletionScheduledAt": "2027-03-23T15:00:00Z", "deletionStatus": "PENDING" } }`
- **Error Responses**: `400` Invalid date; `403` Forbidden; `404` Member not found; `409` Already archived or deleted.
- **Validation**: `discontinuedAt` valid ISO date/datetime.

#### 24.3 `GET /api/v1/retention/archived-members`
- **Purpose**: List archived/discontinued members in the restricted archive view with subscription end date, archive date, scheduled deletion date, remaining retention days, and deletion status (`WF-044`).
- **Allowed Role**: `OWNER` (and `TRAINER` only if `PC-030` permits trainer archive access; otherwise `403`).
- **Request Parameters**: Query: `search`, `deletionStatus` (`PENDING`, `HOLD_APPLIED`, `FAILED`), `page`, `limit`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Archived members retrieved", "data": [{ "memberId": "uuid", "memberCode": "GYM-0012", "fullName": "Rohit Patil", "whatsappNumberE164": "+919822001122", "membershipStatus": "ARCHIVED", "subscriptionEndDate": "2026-12-20", "archivedAt": "2026-12-21T00:05:00Z", "deletionScheduledAt": "2027-03-21T00:05:00Z", "remainingDays": 88, "deletionStatus": "PENDING", "hasLegalHold": false }] }`
- **Error Responses**: `401` Unauthorized; `403` Forbidden (`PC-030`).
- **Validation**: Optional `deletionStatus` enum check.

#### 24.4 `GET /api/v1/retention/members/:memberId`
- **Purpose**: Retrieve full retention countdown metadata, reactivation history, and active legal retention holds for a specific member (`FR-RET-001`, `FR-RET-006`).
- **Allowed Role**: `OWNER` (and `TRAINER` subject to `PC-003` & `PC-030`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Retention details retrieved", "data": { "memberId": "uuid", "membershipStatus": "ARCHIVED", "subscriptionEndDate": "2026-12-20", "discontinuedAt": "2026-12-21T00:05:00Z", "archivedAt": "2026-12-21T00:05:00Z", "retentionPeriodDays": 90, "deletionScheduledAt": "2027-03-21T00:05:00Z", "remainingDays": 88, "deletionStatus": "PENDING", "legalHolds": [], "reactivationHistory": [] } }`
- **Error Responses**: `403` Forbidden; `404` Member not found.
- **Validation**: `memberId` UUID.

#### 24.5 `POST /api/v1/retention/members/:memberId/reactivate`
- **Purpose**: Reactivate an archived member before permanent deletion completes, cancelling any pending BullMQ deletion job, preserving all prior workout/weight/measurement/photo history, setting new subscription dates, and reconfirming WhatsApp consent (`WF-045`–`WF-047`, `FR-RET-004`).
- **Allowed Role**: `OWNER`, `TRAINER` (subject to `PC-003`/`PC-030`).
- **Request Parameters**: Path: `memberId` (UUID).
- **Request Body**: `{ "newSubscriptionStartDate": "2027-02-05", "newSubscriptionEndDate": "2027-05-05", "whatsappConsentReconfirmed": true, "notes": "Member rejoined after travel" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Member reactivated, scheduled deletion cancelled, and history restored", "data": { "memberId": "uuid", "membershipStatus": "ACTIVE", "deletionStatus": "NOT_SCHEDULED", "historyPreserved": true } }`
- **Error Responses**: `400` Validation error (missing consent reconfirmation); `403` Forbidden; `404` Member not found; `409` Deletion job currently `PROCESSING` or member already `ACTIVE`; `410` Permanent deletion already completed (must register as new member).
- **Validation**: `newSubscriptionEndDate >= newSubscriptionStartDate`; `whatsappConsentReconfirmed === true`.

#### 24.6 `GET /api/v1/retention/deletion-jobs`
- **Purpose**: Allow Owner to monitor scheduled (`PENDING`), running (`PROCESSING`), completed (non-PII audit summary), and `FAILED` deletion records (`FR-RET-005`, `FR-RET-006`, `WF-053`).
- **Allowed Role**: `OWNER` only.
- **Request Parameters**: Query: `status` (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`, `CANCELLED`), `page`, `limit`.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Deletion jobs retrieved", "data": [{ "jobId": "uuid", "memberId": "uuid", "scheduledFor": "2027-03-21T00:05:00Z", "status": "FAILED", "retryCount": 3, "lastErrorStep": "STORAGE", "lastErrorDetail": "S3 transient timeout" }] }`
- **Error Responses**: `403` Forbidden (Owner only).
- **Validation**: Valid `status` enum.

#### 24.7 `POST /api/v1/retention/deletion-jobs/:jobId/retry`
- **Purpose**: Manually re-queue an idempotent deletion retry after resolving a `FAILED` deletion cause (`FR-RET-005`, `WF-053`).
- **Allowed Role**: `OWNER` only.
- **Request Parameters**: Path: `jobId` (UUID).
- **Request Body**: None.
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Deletion job re-queued for safe retry", "data": { "jobId": "uuid", "status": "PENDING" } }`
- **Error Responses**: `403` Forbidden (Owner only); `404` Job not found; `409` Job is not in `FAILED` state or member has since been reactivated/held.
- **Validation**: `jobId` UUID; pre-flight check confirms member is still eligible.

#### 24.8 `GET /api/v1/retention/policies` & `PUT /api/v1/retention/policies/current`
- **Purpose**: View or update the centrally configured retention policy (`PROPOSED` 90 days — `PENDING APPROVAL` `PC-025`, countdown anchor `PC-026`, optional advance WhatsApp deletion notice rules `PC-027`–`PC-029`).
- **Allowed Role**: `OWNER` only.
- **Request Body (`PUT`)**: `{ "policyName": "Standard Member Data Retention Policy", "retentionDurationDays": 90, "countdownAnchor": "DISCONTINUED_AT", "advanceNoticeEnabled": false, "advanceNoticeDaysBefore": null, "advanceNoticeMaxSends": 1, "extensionAllowed": false, "approvalStatus": "APPROVED", "effectiveDate": "2027-01-01" }`
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Retention policy updated", "data": { "policyId": "uuid", "retentionDurationDays": 90, "approvalStatus": "APPROVED" } }`
- **Error Responses**: `400` Validation error; `403` Forbidden (Owner only).
- **Validation**: `retentionDurationDays >= 0`; `countdownAnchor` in `['SUBSCRIPTION_END_DATE','DISCONTINUED_AT']`; `approvalStatus` enum.

#### 24.9 `GET /api/v1/retention/legal-holds`, `POST /api/v1/retention/members/:memberId/legal-holds` & `PATCH /api/v1/retention/legal-holds/:holdId/release`
- **Purpose**: Inspect, apply, or release a legal retention exception blocking automatic deletion (`EXCEPTION`, `WF-054`, `PC-031`, `PC-033`).
- **Allowed Role**: `OWNER` only (pending confirmation `PC-031`).
- **Request Body (`POST`)**: `{ "holdCategory": "LEGAL_DISPUTE", "reason": "Pending membership billing dispute", "legalReference": "REF-2027-004", "reviewDate": "2027-06-01" }`
- **Example Success Response (`201 Created`)**: `{ "success": true, "message": "Legal retention hold applied; scheduled deletion paused", "data": { "holdId": "uuid", "memberId": "uuid", "deletionStatus": "HOLD_APPLIED", "isActive": true } }`
- **Error Responses**: `400` Validation error; `403` Forbidden (`PC-031`); `404` Member/hold not found; `409` Member records already permanently deleted.
- **Validation**: `holdCategory` in `['LEGAL_DISPUTE','STATUTORY_ACCOUNTING','REGULATORY_REQUEST','OTHER_EXCEPTION']`; non-empty `reason`.

---

## PART B: EXTERNAL WHATSAPP WEBHOOK ENDPOINTS (META WHATSAPP SERVICE ONLY)

> **Important**: Group 21 endpoints are **never** called by the React website or by gym members directly via a browser. They are invoked solely by **Meta's WhatsApp Business Cloud API**.

### Group 21: WhatsApp Webhooks (`FR-WA-001`, `FR-WA-005`–`007`)

#### 21.1 `GET /api/v1/webhooks/whatsapp`
- **Purpose**: Meta webhook subscription verification handshake.
- **Allowed Caller**: Meta WhatsApp Business Platform.
- **Request Parameters**: Query: `hub.mode`, `hub.verify_token`, `hub.challenge`.
- **Request Body**: None.
- **Example Success Response (`200 OK`)**: Raw plain-text `hub.challenge` string (Meta requirement; exempt from JSON envelope).
- **Error Responses**: `403 Forbidden` if `hub.mode !== 'subscribe'` or `hub.verify_token` mismatches Owner-configured token.
- **Validation**: Exact token match against configured Meta Verify Token.

#### 21.2 `POST /api/v1/webhooks/whatsapp`
- **Purpose**: Receive all incoming member WhatsApp text messages, interactive button/list selections, progress photograph media messages, and outbound delivery status callbacks (`sent`, `delivered`, `read`, `failed`).
- **Allowed Caller**: Meta WhatsApp Business Platform only.
- **Request Parameters**: Header: `X-Hub-Signature-256` (mandatory HMAC-SHA256 signature of raw payload).
- **Request Body**: Official Meta Cloud API webhook JSON payload (`object: "whatsapp_business_account"`, `entry[].changes[].value.messages[]` or `statuses[]`).
- **Processing Guarantees**:
  1. Verifies `X-Hub-Signature-256` against Owner's App Secret before trusting payload.
  2. Extracts `meta_event_key` / `meta_message_id` and persists to `whatsapp_webhook_events` (`UNIQUE` guard drops duplicate Meta retries).
  3. Matches sender phone number to `members.whatsapp_number_e164` (`FR-WA-006`).
  4. Validates incoming holiday dates, workout sets/reps/weights, body weight, and photo Front/Side/Back types via `whatsapp_conversation_states` (`FR-WA-007`).
  5. Ambiguous, incomplete, or invalid inputs **never** overwrite records; they mark `NEEDS_CLARIFICATION`, prompt the member for clarification, and surface in the trainer's website queue (`FR-WA-008`).
- **Example Success Response (`200 OK`)**: `{ "success": true, "message": "Webhook event accepted", "data": { "received": true } }`
- **Error Responses**: `401 Unauthorized` (missing or invalid `X-Hub-Signature-256`); `400 Bad Request` (malformed Meta payload).
- **Validation**: Raw-body HMAC verification + Zod structural validation of `entry[].changes[].value`.

---

## 4. API Module Summary Index

| Group # | Module Name | Channel | Primary Roles |
|---|---|---|---|
| 1 | Authentication | Private Website (Part A) | Public (Owner/Trainer login) → `OWNER`, `TRAINER` |
| 2 | Users and Trainers | Private Website (Part A) | `OWNER` |
| 3 | Members | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 4 | Exercise Library | Private Website (Part A) | `OWNER`, `TRAINER` |
| 5 | Exercise Media | Private Website (Part A) | `OWNER`, `TRAINER` |
| 6 | Workout Templates | Private Website (Part A) | `OWNER`, `TRAINER` |
| 7 | Workout Assignments | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 8 | Diet Templates | Private Website (Part A) | `OWNER`, `TRAINER` |
| 9 | Diet Assignments | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 10 | Attendance | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 11 | Leave Requests (WhatsApp) | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 12 | Workout Sessions | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 13 | Completed Exercise Sets | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 14 | Strength Tracking | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 15 | Weight Tracking | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 16 | Body Measurements | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 17 | Progress Photos (WhatsApp) | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 18 | Monthly Analytics | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 19 | PDF Reports | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 20 | WhatsApp Messaging | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 21 | WhatsApp Webhooks | Meta Cloud API (Part B) | Meta WhatsApp Platform |
| 22 | Dashboard Statistics | Private Website (Part A) | `OWNER`, `TRAINER` (`PC-003`) |
| 23 | Settings & Audit Logs | Private Website (Part A) | `OWNER` |
| 24 | Subscription Lifecycle, Retention & Deletion Monitoring | Private Website (Part A) | `OWNER`, `TRAINER` (archive/reactivation per `PC-030`; policies/holds/failures `OWNER` only) |

---

## 5. Pending Clarifications & Assumptions Affecting API Design

- **No Member Website Endpoints (`CONFIRMED`)**: Zero member authentication, member profile, or member dashboard API routes exist.
- **Backend-Only Automatic Deletion (`CONFIRMED` / `PROPOSED`)**: Permanent deletion runs strictly inside the scheduled **Redis + BullMQ** background worker, never via an open HTTP endpoint.
- **Trainer Member Scope (`PC-003` Pending)**: All member-scoped endpoints assume a centralised scope check supporting either `ALL_MEMBERS` or `ASSIGNED_ONLY` without changing API URLs.
- **Archive & Legal Hold Authority (`PC-030`, `PC-031` Pending)**: Archived member endpoints (`24.3`, `24.4`) enforce Owner-only vs. Owner+Trainer access dynamically per confirmed setting; legal holds (`24.9`) default to `OWNER` pending `PC-031`.
- **Retention Period, Anchor & Advance Notifications (`PC-025`–`PC-029` Pending)**: The proposed 90-day duration is configurable via `GET/PUT /retention/policies` and remains **pending Owner approval** (not a legal mandate).
- **Backup Retention & Accounting Separation (`PC-032`, `PC-033` Pending)**: Any backup snapshot window and segregated accounting/legal records remain subject to final owner confirmation.
- **WhatsApp Reply Format (`PC-023` Pending)**: Inbound `POST /webhooks/whatsapp` parser supports both interactive reply IDs (buttons/lists) and structured text formats (`"Today's weight 78.5 kg"`), pending owner preference confirmation.
- **Unrecognised Numbers (`PC-024` Pending)**: Unknown senders are logged with `memberId: null` and handled according to `gym_settings.unknown_number_policy`.
- **Ambiguous Submissions (`PC-010` Pending)**: Ambiguous or invalid WhatsApp submissions do not auto-modify sensitive records; they trigger clarification prompts and appear in `GET /dashboard/overview` and `GET /whatsapp/messages?status=NEEDS_CLARIFICATION` for trainer review.
