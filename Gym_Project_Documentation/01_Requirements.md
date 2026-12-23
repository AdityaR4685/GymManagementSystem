# 01. Software Requirements Specification (SRS) — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Software Requirements Specification (SRS) — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-SRS-001 |
| **Version** | 1.0 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Target Audience** | Gym Owner, Head/Authorised Trainers, Software Development Team |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial comprehensive Step 1 SRS prepared from owner discovery discussions. |

### Requirement Status Labels Used Throughout This Document

Every requirement, feature, or technical decision in this documentation set uses one of the following four classification labels:

- **CONFIRMED**: Explicitly requested by the gym owner during requirements discussions.
- **PROPOSED**: Suggested by the project team as a design, architectural, or implementation approach; requires owner review.
- **PENDING**: Open business or operational decision awaiting confirmation from the gym owner (cross-referenced to Section 24).
- **OUT OF SCOPE**: Explicitly excluded from the currently agreed project scope unless separately contracted.

---

## 2. Project Overview

**CONFIRMED**: The Gym Management and Fitness Progress Tracking System is a custom web-based application designed for a gym to manage member profiles, fitness goals, workout and diet plans, daily workout performance, attendance, member-initiated holiday requests, body weight and measurement tracking, monthly progress photographs, monthly progress analysis, PDF progress reports, and automated WhatsApp communication.

**PROPOSED**: The system follows a dual-experience web architecture:
1. A full-featured, private management dashboard for the **Gym Owner** and **Authorised Trainers**.
2. A restricted, mobile-friendly **Member Personal Page** for individual gym members to perform specific self-service actions alongside receiving automated WhatsApp updates.

---

## 3. Business Background

**CONFIRMED**: This project is the first commercial software development engagement for a two-developer team, commissioned directly by a gym owner.

Originally, the gym owner envisioned an internal website accessible exclusively to the gym owner and authorised trainers, with gym members receiving all workout, diet, and progress information strictly via WhatsApp.

During subsequent discussions, the owner introduced interactive member-level workflows that cannot be efficiently handled solely through outbound WhatsApp messages:
- Allowing members to mark their own holiday requests.
- Allowing members to check off completed workout sets in real time or post-session.
- Allowing members to record actual weights lifted, actual repetitions completed, and workout duration.
- Allowing members to enter and update their current body weight.

To satisfy both the original privacy model and the newly introduced member interactions without exposing administrative tools or other members' data, the proposed solution splits access cleanly between an internal management dashboard and a strictly isolated member personal page.

---

## 4. Problem Statement

**CONFIRMED**: Managing member workouts, diets, attendance, strength progression, and monthly body transformation tracking manually (using paper registers, spreadsheets, or ad-hoc WhatsApp chats) creates significant operational issues for the gym:
- **Fragmented Records**: Member profiles, goal changes, diet preferences, measurements, and monthly progress photographs are scattered and difficult to compare historically.
- **Template Overwrite Risks**: Customising a workout or diet plan for an individual member manually risks altering or losing standard gym templates and previous member plan versions.
- **Lack of Set-Level Accountability**: Trainers cannot easily verify which specific sets, repetitions, or weights a member actually completed during a session.
- **Manual Schedule Rework**: When members take holidays, adjusting missed workouts while respecting muscle recovery requires manual recalculation.
- **Time-Consuming Monthly Reporting**: Compiling attendance, consistency, strength changes, measurements, photo comparisons, and Marathi/English observations into monthly reports is labour-intensive and error-prone.
- **Unstructured WhatsApp Messaging**: Sending daily plans, exercise demonstrations, reminders, and reports manually lacks delivery tracking, scheduling consistency, and duplicate protection.

---

## 5. Project Objectives

**CONFIRMED**:
1. Centralise member profiles, health notes, fitness goals, workout plans, diet plans, attendance, and historical progress in one structured system.
2. Provide reusable, goal-based workout and diet templates alongside a reusable exercise library with demonstration photographs and videos.
3. Support a dedicated 15-day beginner onboarding programme before transitioning beginners into regular goal-based plans.
4. Enable trainers to customise individual member plans without modifying shared templates or losing historical plan versions.
5. Empower members to log set completions, actual lifted weights/repetitions, body weight, and holiday requests via a restricted, mobile-friendly personal page.
6. Provide data-driven strength progression suggestions and schedule adjustment suggestions that strictly require trainer review and approval before taking effect.
7. Automate monthly performance analysis and generate downloadable, trainer-approved PDF progress reports.
8. Automate member communications via the official WhatsApp Business Cloud API with consent enforcement, delivery logs, and retry handling.

---

## 6. Proposed Solution

**PROPOSED**:
- **Management Dashboard (Owner & Trainers)**: A responsive web dashboard for managing members, exercise media, workout/diet templates, individual plan customisation, daily attendance, holiday approvals, progression approvals, monthly measurements/photographs, analysis editing, PDF generation, and WhatsApp dispatch/monitoring.
- **Member Personal Page (Members)**: A lightweight, mobile-first, strictly isolated web interface where an individual member can view only their own daily workout, exercise demonstrations, diet plan (if enabled), upcoming schedule, estimated calories burned, personal progress, and submit set logs, actual weights/reps, body weight updates, and holiday requests.
- **WhatsApp Business Integration**: Outbound automated and trainer-triggered notifications via the official WhatsApp Business Cloud API for daily plans, demonstrations, schedule updates, reminders, and monthly reports.

### Proposed Technical Direction (Not a Final Commitment)

**PROPOSED**: The following technology direction has been identified for planning purposes and remains subject to final confirmation during Week 1:

| Layer | Proposed Technology | Classification |
|---|---|---|
| Frontend | React.js | PROPOSED |
| Styling | Tailwind CSS | PROPOSED |
| Backend | Node.js with Express.js | PROPOSED |
| Database | PostgreSQL | PROPOSED |
| Database ORM | Prisma | PROPOSED |
| Photo & Video Storage | Private cloud object storage | PROPOSED |
| Charts & Visualisations | Recharts | PROPOSED |
| PDF Report Generation | Suitable Node.js PDF generation library | PROPOSED |
| WhatsApp Messaging | Official WhatsApp Business Cloud API | PROPOSED |
| Source-Code Management | Git and GitHub | PROPOSED |
| Hosting | VPS or suitable cloud hosting | PROPOSED |

---

## 7. Scope of the Project

**CONFIRMED / PROPOSED**: The project encompasses the design and development of a responsive web application (management dashboard + restricted member personal page) and official WhatsApp Business Cloud API integration covering member management, workout/diet planning, 15-day beginner onboarding, attendance/holiday scheduling, performance tracking, trainer-approved strength progression, body metrics/photo comparison, monthly analytics, PDF reporting, and message history tracking.

**PROPOSED (Phased Release Grouping for Planning Only — Not Yet Client-Approved)**:
- **Core Release**: User authentication and roles, dashboard, member registration and profiles, health info, fitness goals, exercise library and media, workout/diet templates, 15-day beginner programme, trainer customisation, attendance, member personal page, holiday requests and schedule adjustments, daily checklists, set/rep/weight logging, strength progression, estimated calories, weight tracking, monthly measurements, monthly photos and comparisons, monthly analysis, and PDF reports.
- **Automation Release**: Scheduled daily WhatsApp workout/diet dispatches, automated monthly reminders and report delivery, message delivery tracking, duplicate prevention, and retry workflows.

---

## 8. In-Scope Features

**CONFIRMED**:
1. Role-based access for Owner, Trainers, and Members (restricted personal page).
2. Complete member registration, search, editing, activation/deactivation, and full history preservation.
3. Three fitness goals: Muscle Gain, Fat Loss, and Weight Gain (with historical preservation on goal change).
4. Reusable exercise library across 9+ categories with instructions, safety guidance, demonstration photographs, and demonstration videos.
5. Goal-based workout templates across multiple fitness levels plus trainer customisation without mutating templates.
6. Special day-wise 15-day beginner programme with trainer customisation and transition to regular plans.
7. Goal- and food-preference-based diet templates (Vegetarian and Non-Vegetarian for all 3 goals) with meal slots and trainer customisation.
8. Daily attendance recording (Present, Absent, Approved leave, Scheduled rest day) and member-initiated holiday requests with trainer-approved schedule adjustment.
9. Member personal page for viewing daily workout/diet and logging completed sets, actual reps, actual weight lifted, workout duration, difficulty feedback, and current body weight.
10. Strength-based progression analysis and suggestions requiring mandatory trainer approval.
11. Estimated calories burned per workout and monthly summary (explicitly labelled as an estimate).
12. Monthly body measurements and monthly Front/Side/Back progress photographs with private storage and two-month side-by-side comparison.
13. Monthly performance analysis (attendance, workout completion, strength, body progress, estimated calories, consistency) with factual, editable trainer observations and downloadable/shareable PDF reports.
14. Restricted-access health information management with consent and non-medical disclaimers.
15. Official WhatsApp Business Platform integration with messaging history, scheduling, duplicate prevention, and retry capability.

---

## 9. Out-of-Scope Features

**OUT OF SCOPE**: Unless separately scoped, quoted, and approved by the gym owner via a formal change request, the following features are explicitly excluded from the current project:

| Feature / Capability | Status | Rationale |
|---|---|---|
| Online payment gateways | OUT OF SCOPE | Not requested in initial scope; introduces payment compliance overhead. |
| Membership fee collection & invoicing | OUT OF SCOPE | Pending clarification (`PC-017`) for potential future phase. |
| Membership expiry reminders | OUT OF SCOPE | Pending clarification (`PC-018`) for potential future phase. |
| Biometric / RFID attendance hardware integration | OUT OF SCOPE | Attendance is recorded digitally by trainers and holiday requests by members. |
| Native Android or iOS mobile applications | OUT OF SCOPE | Responsive web interface + WhatsApp satisfies mobile usage requirements. |
| AI-generated diet prescriptions | OUT OF SCOPE | Diet content must be supplied/approved by the gym (`PC-007`, `PC-019`). |
| AI-generated medical advice or diagnosis | OUT OF SCOPE | System must not diagnose diseases or prescribe medical treatments. |
| Doctor or clinical consultation services | OUT OF SCOPE | Medical guidance must come from qualified healthcare professionals. |
| Multi-branch gym management | OUT OF SCOPE | Pending confirmation (`PC-004`); current design assumes single gym context unless updated. |
| Wearable / external fitness device integration | OUT OF SCOPE | Pending clarification (`PC-020`) for potential future phase. |

---

## 10. User Roles and Responsibilities

### 10.1 Role Summary Matrix

| Capability Area | Owner (CONFIRMED) | Trainer (CONFIRMED) | Member (CONFIRMED) |
|---|---|---|---|
| Management Dashboard Access | Full access | Authorised dashboard access | **Prohibited** |
| Trainer Account Management | Add, edit, activate/deactivate | **Prohibited** | **Prohibited** |
| Member Registration & Profiles | View/manage all members | Register & manage authorised members (`PC-003`) | Own profile view only (restricted) |
| Exercise Library & Media | Full management | Manage subject to permissions | View assigned demonstrations only |
| Common Workout & Diet Templates | Full management | View/use templates; manage per permissions | **Cannot view/modify common templates** |
| Individual Plan Customisation | Full access | Assign and customise for members | **Prohibited** |
| Attendance & Holiday Approval | Full view/override | Record attendance; approve/reject holidays & schedule shifts | Submit own holiday requests; view status |
| Daily Workout Logging & Weight Entry | View all records | View logs; record trainer-verified weight | Tick sets, log actual weight/reps/duration, enter own weight |
| Strength Progression | View/approve | Review & approve/reject suggestions | **Cannot self-approve** |
| Monthly Photos & Measurements | Full view | Upload photos, record measurements | View own (if enabled; photos private) |
| Monthly Analysis & PDF Reports | View all reports | Edit observations, generate & approve PDFs | View/download own PDF (`PC-011`) |
| Health Information | View/manage | Record & view with restricted access | View own/provide readings (per privacy rules) |
| WhatsApp & App Settings | Manage all settings | Send/approve member communications | Manage consent/preferences (via trainer or `PC-010`) |

### 10.2 Detailed Role Definitions

- **Owner (`CONFIRMED`)**: Holds supreme administrative authority across all management functions, including trainer management, member oversight, templates, attendance, progress, reports, WhatsApp configuration, and system settings.
- **Trainer (`CONFIRMED`)**: Operational daily user of the management dashboard. Registers and manages members, assigns/customises workouts and diets, manages exercise library items (subject to owner permissions), records attendance, reviews holiday requests and schedule adjustments, reviews workout logs, approves strength progression suggestions, uploads monthly photos and measurements, edits monthly observations, generates reports, and triggers/approves WhatsApp messages. *Note: Whether trainers view all members or only assigned members is `PENDING` (`PC-003`).*
- **Member (`CONFIRMED`)**: Restricted personal access only via a mobile-friendly personal page and WhatsApp. Can view their own assigned workout, diet plan (if enabled), exercise photos/videos, upcoming schedule, estimated calories, and own progress/reports (if enabled). Can mark holiday requests, tick completed workout sets, enter actual lifted weights, actual repetitions, workout duration, optional difficulty feedback, and current body weight. Strictly prohibited from accessing the owner/trainer dashboard, other members' data, common templates, official trainer observations (editing), or approving their own progression changes. *Note: Authentication method is `PENDING` (`PC-009`).*

---

## 11. Functional Requirements

### 11.1 Authentication and Access Management (`FR-AUTH`)

- **FR-AUTH-001 — Owner and Trainer Dashboard Authentication** `[CONFIRMED]`
  - **Description**: The system must provide secure login authentication for the Gym Owner and Authorised Trainers to access the management dashboard.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Authenticated users are granted a role-scoped session; invalid credentials are rejected with a generic error message without leaking account existence.
  - **Acceptance Criteria**: Valid credentials redirect to the role-appropriate dashboard; invalid login attempts are denied and rate-limited (`PROPOSED`).

- **FR-AUTH-002 — Role-Based Access Enforcement** `[CONFIRMED]`
  - **Description**: The system must enforce strict server-side role-based access control (RBAC) across Owner, Trainer, and Member roles, including trainer visibility scoping once confirmed (`PC-003`).
  - **Actors**: Owner, Trainer, Member.
  - **Expected Outcome**: Any API or page request outside a user's permitted role or member ownership boundary is denied with an authorisation error.
  - **Acceptance Criteria**: A member session attempting to access dashboard endpoints or another member's ID receives HTTP 403 Forbidden (`PROPOSED` implementation check).

- **FR-AUTH-003 — Member Personal-Page Access** `[CONFIRMED / Method PENDING PC-009]`
  - **Description**: The system must allow each active member to access their isolated personal page using the agreed authentication mechanism (OTP login or secure personal link, pending `PC-009`).
  - **Actors**: Member.
  - **Expected Outcome**: The member accesses only their own workout, schedule, diet (if enabled), logging tools, and progress.
  - **Acceptance Criteria**: Access is granted exclusively to active members; deactivated or unverified access is blocked immediately.

- **FR-AUTH-004 — Trainer Account Management** `[CONFIRMED]`
  - **Description**: The Owner must be able to create, edit, assign permissions to, activate, and deactivate Trainer accounts.
  - **Actors**: Owner.
  - **Expected Outcome**: Trainers can access the dashboard only while active and within owner-configured permissions.
  - **Acceptance Criteria**: Deactivating a trainer immediately revokes dashboard access while preserving historical records attributed to that trainer.

- **FR-AUTH-005 — Deactivation Without Record Deletion** `[CONFIRMED]`
  - **Description**: Deactivating a member or trainer account must revoke login/personal-page access and pause scheduled WhatsApp messages without deleting historical records.
  - **Actors**: Owner, Trainer (for members).
  - **Expected Outcome**: Access is blocked, outbound WhatsApp automation stops for deactivated members, and all historical logs remain intact for reporting/audit.
  - **Acceptance Criteria**: Deactivated member cannot open personal page or receive automated daily WhatsApp messages; profile remains searchable under inactive filter.

### 11.2 Member Registration and Management (`FR-MEM`)

- **FR-MEM-001 — Member Registration** `[CONFIRMED]`
  - **Description**: The Owner and Authorised Trainers must be able to register a new gym member with: full name, mobile number, joining date, age or date of birth, height, initial body weight, fitness goal, fitness level, food preference (Vegetarian / Non-Vegetarian), relevant health information, allergies and dietary restrictions, initial body measurements, initial progress photographs, and WhatsApp communication consent and preferences.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: A unique member profile is created with initial baseline metrics and consent recorded.
  - **Acceptance Criteria**: Mandatory fields (full name, mobile number, joining date, fitness goal, food preference, WhatsApp consent status) are validated; duplicate mobile numbers trigger a clear warning/check.

- **FR-MEM-002 — Search, View, and Edit Member Profiles** `[CONFIRMED]`
  - **Description**: Authorised dashboard users must be able to search members (by name, mobile number, status, goal), view a unified member profile containing current and historical records, and edit member details.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Complete member profile loads with tabbed/structured access to plans, logs, attendance, measurements, photos, and reports.
  - **Acceptance Criteria**: Search returns matching active/inactive members accurately; edits update current values while logging audit metadata (`PROPOSED`) and preserving baseline/historical snapshots.

- **FR-MEM-003 — Activate and Deactivate Members** `[CONFIRMED]`
  - **Description**: The Owner and Authorised Trainers must be able to toggle a member's status between Active and Inactive.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Status change takes effect immediately for access and WhatsApp scheduling.
  - **Acceptance Criteria**: Inactive members are excluded from active daily attendance queues and automated WhatsApp sends.

- **FR-MEM-004 — Historical Data Preservation** `[CONFIRMED]`
  - **Description**: The system must preserve all historical workout plans, diet plans, attendance records, weight entries, exercise performance logs, body measurements, and monthly progress photographs whenever current details are updated.
  - **Actors**: System (triggered by Owner/Trainer/Member updates).
  - **Expected Outcome**: No historical record is overwritten or lost during edits or plan transitions.
  - **Acceptance Criteria**: Editing a member's weight, goal, workout, or diet retains 100% of prior timestamped records.

- **FR-MEM-005 — Fitness Goal Management and Goal Changes** `[CONFIRMED]`
  - **Description**: The system must support Muscle Gain, Fat Loss, and Weight Gain goals, allow trainers to change a member's goal at any time, and retain all prior goal-linked history.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Member's active goal updates, enabling assignment of a new goal-aligned workout and diet plan while preserving prior goal periods.
  - **Acceptance Criteria**: Goal history records previous goal, new goal, effective date, and changing trainer; previous workout/diet/progress data remains accessible.

- **FR-MEM-006 — Health Information and Consent Recording** `[CONFIRMED]`
  - **Description**: Authorised trainers and the owner must be able to record health conditions (e.g., diabetes, blood pressure, other conditions), health restrictions, member-provided readings, trainer observations, allergies/dietary restrictions, and explicit consent flags.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Health restrictions are clearly visible during workout and diet planning while remaining restricted to authorised personnel.
  - **Acceptance Criteria**: Health records are inaccessible to unauthorised users and never generate automated medical diagnoses or treatment prescriptions.

### 11.3 Exercise Library and Media Management (`FR-EXL`)

- **FR-EXL-001 — Exercise Library Management** `[CONFIRMED]`
  - **Description**: The system must provide a centralised Exercise Library storing exercise name, exercise category (Chest, Back, Shoulders, Biceps, Triceps, Legs, Core, Cardio, Full Body), target muscle, step-by-step instructions, difficulty level, safety guidance, demonstration photograph, and demonstration video.
  - **Actors**: Owner, Trainer (subject to permissions).
  - **Expected Outcome**: Authorised users can add, view, edit, and categorise reusable exercises.
  - **Acceptance Criteria**: Every exercise has a name, category, target muscle, difficulty level, and instructions; media attachments or references are linked cleanly.

- **FR-EXL-002 — Reusable Demonstration Photographs and Videos** `[CONFIRMED]`
  - **Description**: Demonstration photographs and videos stored in the exercise library must be reusable across multiple workout templates, beginner plans, individual member plans, and WhatsApp demonstrations without re-uploading per member.
  - **Actors**: Owner, Trainer, Member (view only).
  - **Expected Outcome**: Updating or referencing an exercise links directly to the central library media asset.
  - **Acceptance Criteria**: Assigning an exercise to 50 members stores 1 shared media asset in private storage rather than 50 duplicate uploads.

- **FR-EXL-003 — Exercise Library Search and Filtering** `[PROPOSED]`
  - **Description**: Trainers should be able to search exercises by name and filter by category, target muscle, or difficulty level when building or customising plans.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Rapid selection of suitable exercises during template creation and member customisation.
  - **Acceptance Criteria**: Filtering by category (e.g., "Chest") and difficulty level returns matching library exercises immediately.

### 11.4 Workout Templates, Customisation, and 15-Day Beginner Programme (`FR-WRK`)

- **FR-WRK-001 — Goal-Based Workout Template Creation** `[CONFIRMED]`
  - **Description**: The system must support creating and maintaining multiple reusable workout plan templates categorised by Fitness Goal (Muscle Gain, Fat Loss, Weight Gain) and Fitness Level. Each template entry must support workout day, exercise name (from library), target muscle group, number of sets, number of repetitions, recommended weight (where applicable), exercise duration (where applicable), rest interval, exercise instructions, demonstration photo/video reference, and safety instructions.
  - **Actors**: Owner, Trainer (per permissions).
  - **Expected Outcome**: Structured multi-day workout templates are available for assignment.
  - **Acceptance Criteria**: Multiple templates per goal/fitness level can be saved, viewed, and edited in the management dashboard.

- **FR-WRK-002 — Assigning a Workout Template to a Member** `[CONFIRMED]`
  - **Description**: Trainers must be able to select a predefined workout template and assign a copy/instance of it to an individual member with an effective start date.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: The member receives an active, member-specific workout plan derived from the template.
  - **Acceptance Criteria**: Assigning a template creates a distinct member workout plan record linked to the source template ID without coupling future edits back to the template.

- **FR-WRK-003 — Trainer Customisation of Individual Workout Plans** `[CONFIRMED]`
  - **Description**: Trainers must be able to customise an assigned workout plan or create a completely customised workout plan from scratch for a member—including adding exercises, removing exercises, replacing exercises, changing sets, repetitions, recommended weights, workout duration, and workout days—while leaving the original common template completely unchanged.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Member receives a tailored workout plan; common templates remain untouched.
  - **Acceptance Criteria**: Modifying any exercise parameter on a member's plan leaves the common template unchanged across all other members.

- **FR-WRK-004 — Workout Plan Versioning and History** `[CONFIRMED]`
  - **Description**: When a member's workout plan is replaced or updated, previous versions and historical assignments must be preserved with start/end dates.
  - **Actors**: System, Owner, Trainer.
  - **Expected Outcome**: Historical workout logs always map accurately to the exact plan version active on that workout date.
  - **Acceptance Criteria**: Assigning a new plan archives the prior plan version with an end date and leaves past workout logs intact.

- **FR-WRK-005 — Special 15-Day Beginner Programme** `[CONFIRMED / Common vs. Goal-Specific PENDING PC-008]`
  - **Description**: The system must support a dedicated 15-day beginner programme, separate from regular templates, maintaining day-wise schedules (Day 1 to Day 15) that gradually introduce basic exercises, include demonstration photos/videos, instructions, and scheduled rest days, and allow trainer customisation per beginner.
  - **Actors**: Owner, Trainer, Beginner Member (view/log).
  - **Expected Outcome**: Newly registered beginners can be assigned a structured 15-day onboarding programme.
  - **Acceptance Criteria**: Day 1–15 slots support exercises and rest days; trainers can customise individual beginner schedules without altering the master beginner template(s).

- **FR-WRK-006 — Transition from Beginner Programme to Regular Plan** `[CONFIRMED]`
  - **Description**: Upon completion (or trainer assessment) of the 15-day beginner programme, the trainer must be able to assign a regular goal-based workout plan while keeping the completed 15-day beginner programme in the member's history.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Smooth graduation from beginner onboarding to regular goal-aligned training.
  - **Acceptance Criteria**: Regular plan becomes active; 15-day beginner logs and completion summary remain viewable in member history.

### 11.5 Goal-Based Diet Plans (`FR-DIET`)

- **FR-DIET-001 — Goal and Food Preference Diet Templates** `[CONFIRMED]`
  - **Description**: The system must support reusable diet plan templates covering all six mandatory combinations: (Muscle Gain, Fat Loss, Weight Gain) × (Vegetarian, Non-Vegetarian).
  - **Actors**: Owner, Trainer (per permissions).
  - **Expected Outcome**: Trainers can maintain and select goal- and food-preference-matched diet templates.
  - **Acceptance Criteria**: All 6 combinations are selectable and filterable in the diet template library.

- **FR-DIET-002 — Structured Diet Plan Meal Components** `[CONFIRMED]`
  - **Description**: Every diet plan must support Breakfast, Lunch, Evening Snacks, Dinner, optional Pre-Workout Meal, and optional Post-Workout Meal, with food items, recommended quantities, and optional nutrition information (if supplied by the gym).
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Members and trainers view clear, meal-by-meal dietary guidance.
  - **Acceptance Criteria**: Mandatory and optional meal slots render cleanly; nutrition fields remain optional and never auto-prescribe unapproved medical claims.

- **FR-DIET-003 — Individual Diet Plan Assignment and Customisation** `[CONFIRMED]`
  - **Description**: Trainers must be able to assign a diet template to a member and customise food items, quantities, or meal notes based on the member's allergies, food preferences, and health restrictions without altering the common template.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Member receives a personalised diet plan; common templates remain unchanged; member allergy/health warnings are surfaced to the trainer during editing.
  - **Acceptance Criteria**: Allergy/restriction alerts display when viewing or editing a member's diet; editing a member diet does not modify the template.

- **FR-DIET-004 — Historical Diet Plan Preservation** `[CONFIRMED]`
  - **Description**: Previous diet plan assignments must be preserved with effective dates whenever a member's diet plan is updated or their fitness goal changes.
  - **Actors**: System, Owner, Trainer.
  - **Expected Outcome**: Complete audit and history of diet plans assigned over time.
  - **Acceptance Criteria**: Updating a diet plan retains prior versions in the member's diet history tab.

### 11.6 Attendance, Holiday Requests, and Schedule Adjustment (`FR-ATT`)

- **FR-ATT-001 — Daily Attendance Recording** `[CONFIRMED]`
  - **Description**: Trainers and the Owner must be able to record daily attendance for members using four distinct statuses: `Present`, `Absent`, `Approved leave`, and `Scheduled rest day`. Planned rest days must never be automatically classified as absences.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Accurate daily attendance log feeding monthly attendance and consistency metrics.
  - **Acceptance Criteria**: Recording a `Scheduled rest day` increments planned rest days and does not increment absences.

- **FR-ATT-002 — Member-Initiated Holiday Request Submission** `[CONFIRMED]`
  - **Description**: Members must be able to open their personal page, select one or more holiday dates, submit a holiday request (with optional reason), and view the request status (`Pending`, `Approved`, `Rejected`).
  - **Actors**: Member.
  - **Expected Outcome**: Holiday request is queued for trainer review.
  - **Acceptance Criteria**: Submitted holiday request appears in the trainer's pending approval queue and displays as `Pending` on the member's personal page.

- **FR-ATT-003 — Trainer Holiday Review and Approval** `[CONFIRMED]`
  - **Description**: Trainers must be able to review pending member holiday requests and approve or reject them (with optional remarks). Approved holidays update attendance to `Approved leave`.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Member sees updated request status and receives confirmation (and WhatsApp confirmation when enabled).
  - **Acceptance Criteria**: Approving a holiday marks the requested date(s) as `Approved leave` and triggers schedule adjustment review.

- **FR-ATT-004 — Missed Workout Detection and Schedule Adjustment Suggestions** `[CONFIRMED]`
  - **Description**: When a member takes one or more approved holidays, the system must identify missed workout sessions and suggest suitable schedule adjustments (such as shifting upcoming workout days or resuming the missed split) while respecting muscle recovery intervals and trainer-defined scheduling rules.
  - **Actors**: System, Trainer.
  - **Expected Outcome**: Trainer is presented with a proposed adjusted schedule rather than silently dropping or double-booking heavy muscle groups.
  - **Acceptance Criteria**: Suggested schedule avoids violating configured rest/recovery constraints and clearly shows which workout day is scheduled next.

- **FR-ATT-005 — Trainer Final Authority on Schedule Changes** `[CONFIRMED]`
  - **Description**: The trainer must approve, modify, or reject suggested schedule adjustments before they take effect. Once approved, the member's personal page displays the updated schedule and which workout should be performed next.
  - **Actors**: Owner, Trainer, Member (view).
  - **Expected Outcome**: Schedule changes are trainer-verified and clearly communicated to the member.
  - **Acceptance Criteria**: Member personal page reflects the updated next workout only after trainer approval.

### 11.7 Workout Performance Tracking and Estimated Calories (`FR-LOG`)

- **FR-LOG-001 — Daily Assigned Workout Display on Member Personal Page** `[CONFIRMED]`
  - **Description**: Members must be able to view their assigned workout for the current day on their personal page, showing each exercise's name, demonstration photo/video, assigned sets, assigned repetitions, recommended weight (where applicable), rest duration, and instructions.
  - **Actors**: Member.
  - **Expected Outcome**: Member has clear instructions and media guidance for the day's session.
  - **Acceptance Criteria**: Opening the daily workout displays all scheduled exercises in order; scheduled rest days clearly show a rest-day notice.

- **FR-LOG-002 — Explicit Per-Set Completion Checklist** `[CONFIRMED]`
  - **Description**: Members must be able to tick each individual set as completed or mark it skipped/not completed. The system must never mark sets or workouts as completed automatically simply because the member opened the workout page.
  - **Actors**: Member.
  - **Expected Outcome**: Accurate set-by-set completion tracking.
  - **Acceptance Criteria**: Opening a workout page records 0 completed sets until the member explicitly ticks one or more sets and saves/submits.

- **FR-LOG-003 — Actual Weight, Repetitions, Duration, and Difficulty Logging** `[CONFIRMED]`
  - **Description**: For each set or exercise, members must be able to enter actual repetitions completed, actual weight lifted, workout duration, completion/skipped status, and optional difficulty feedback.
  - **Actors**: Member (and Trainer when logging/correcting on member's behalf).
  - **Expected Outcome**: Granular actual performance data is stored alongside the assigned targets.
  - **Acceptance Criteria**: Entered actuals persist with timestamp and associate with the exact assigned exercise and plan version.

- **FR-LOG-004 — Workout Completion Metrics** `[CONFIRMED]`
  - **Description**: The management dashboard (and member summary) must calculate and display total assigned sets, total completed sets, incomplete sets, workout completion percentage, and exercise-wise performance history.
  - **Actors**: Owner, Trainer, Member.
  - **Expected Outcome**: Trainers can immediately assess workout adherence per session and over time.
  - **Acceptance Criteria**: If 12 sets are assigned and 9 are ticked completed, dashboard displays 12 assigned, 9 completed, 3 incomplete, and 75% completion.

- **FR-LOG-005 — Estimated Calories Burned Calculation** `[CONFIRMED]`
  - **Description**: After workout completion, the system must calculate and display estimated calories burned for the workout and aggregate monthly estimated calories on dashboards and reports. This value must always be explicitly labelled as an **estimate**, not an exact measurement.
  - **Actors**: System, Member, Trainer, Owner.
  - **Expected Outcome**: Transparent approximate calorie expenditure visibility based on current body weight, workout type, workout duration, estimated exercise intensity, and available activity data.
  - **Proposed Calculation Method & Assumptions (`PROPOSED` — exact coefficients `PENDING` `PC-022`)**:
    - Formula basis: $\text{Estimated Calories} \approx \text{MET}_{\text{workout/intensity}} \times \text{Current Weight (kg)} \times \text{Duration (hours)}$ (or equivalent exercise-group MET table), adjusted if partial set completion is recorded.
    - Explicit Assumptions: Uses the member's most recent recorded weight, relies on member/trainer-logged duration (or estimated duration from completed sets if omitted), assumes standard MET intensity ranges per exercise/workout type, and does not measure individual basal metabolic rate, heart rate, or wearable sensor output.
  - **Acceptance Criteria**: Every calorie figure in UI and PDF reports includes an "Estimated" label/disclaimer; if required inputs (e.g., duration or weight) are missing, the system avoids fabricating exact numbers and indicates unavailable/incomplete data.

### 11.8 Strength-Based Workout Progression (`FR-STR`)

- **FR-STR-001 — Exercise-Wise Performance History** `[CONFIRMED]`
  - **Description**: The system must preserve complete historical performance per exercise for each member (date, weight lifted, reps, sets completed, difficulty feedback).
  - **Actors**: System, Trainer, Owner.
  - **Expected Outcome**: Longitudinal strength progression view (e.g., Bench Press: 20 kg → 20 kg → 22.5 kg → 25 kg).
  - **Acceptance Criteria**: Selecting any exercise on a member's profile displays a chronological history table/chart of weights and repetitions.

- **FR-STR-002 — Automated Strength Progression Suggestions** `[CONFIRMED]`
  - **Description**: The system must analyse a member's historical exercise performance, completed sets, actual repetitions, current strength trend, fitness level, attendance consistency, recovery, and trainer observations to generate progression suggestions (increasing weight, increasing repetitions, changing sets, or adjusting exercise difficulty).
  - **Actors**: System (reviewed by Trainer).
  - **Expected Outcome**: Trainers receive structured, explainable progression recommendations per member/exercise.
  - **Acceptance Criteria**: Suggestions display the supporting historical sessions and rationale (e.g., target reps achieved across consecutive sessions).

- **FR-STR-003 — Mandatory Trainer Approval for Progression Changes** `[CONFIRMED]`
  - **Description**: Trainers must review, optionally modify, and explicitly approve progression suggestions before any change is applied to a member's assigned workout plan. The system must never automatically increase weights, sets, or intensity solely because a member ticked completed sets.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Safe, coach-governed progressive overload.
  - **Acceptance Criteria**: Pending progression suggestions do not alter the member's active workout plan until a trainer clicks Approve (with audit record).

### 11.9 Weight, Measurements, and Progress Photographs (`FR-WGT`, `FR-PRO`)

- **FR-WGT-001 — Body Weight Tracking with Source Distinction** `[CONFIRMED]`
  - **Description**: Members (via personal page) and trainers (via dashboard) must be able to record body weight entries storing Member ID, recorded weight, date and time, and entry source (`Member` or `Trainer-Verified`).
  - **Actors**: Member, Trainer, Owner.
  - **Expected Outcome**: Clear separation between self-reported member readings and trainer-verified gym weigh-ins.
  - **Acceptance Criteria**: Every weight entry displays its source tag (`Member-Entered` vs. `Trainer-Verified`) and timestamp.

- **FR-WGT-002 — Weight History and Progress Graph** `[CONFIRMED]`
  - **Description**: The system must display starting weight, current weight, net weight change, weekly and monthly weight history, and a visual weight progress chart.
  - **Actors**: Owner, Trainer, Member (own data).
  - **Expected Outcome**: Clear visual tracking of weight trajectory relative to fitness goal.
  - **Acceptance Criteria**: Weight chart accurately plots chronological readings and distinguishes or labels entry sources.

- **FR-PRO-001 — Monthly Progress Photographs Upload** `[CONFIRMED]`
  - **Description**: Trainers/Owner must be able to upload and associate three monthly photographs per member—**Front**, **Side**, and **Back**—tagged with member ID and target month/year.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Organised monthly visual archive stored privately.
  - **Acceptance Criteria**: Each month slot supports Front, Side, and Back photos; photos are stored in private cloud storage and inaccessible via unauthenticated public URLs.

- **FR-PRO-002 — Historical Photo Preservation and Side-by-Side Comparison** `[CONFIRMED]`
  - **Description**: The system must preserve all monthly photographs historically and provide a side-by-side comparison view allowing authorised users (and the member if enabled) to select any two different months and compare Front, Side, and Back angles.
  - **Actors**: Owner, Trainer, Member (own photos only, if enabled).
  - **Expected Outcome**: Visual comparison between any two recorded months (e.g., Month 1 vs. Month 4).
  - **Acceptance Criteria**: Selecting Month A and Month B renders aligned Front/Side/Back comparisons without overwriting older sets.

- **FR-PRO-003 — Monthly Body Measurement Tracking** `[CONFIRMED]`
  - **Description**: Trainers/Owner must be able to record monthly body measurements including Weight, Waist, Chest, Arms, Thighs, and configurable additional measurements required by the gym, displaying historical tables, month-to-month deltas, and trend graphs.
  - **Actors**: Owner, Trainer, Member (own view if enabled).
  - **Expected Outcome**: Quantitative measurement tracking alongside photo comparisons.
  - **Acceptance Criteria**: Measurement updates create a new dated monthly record; delta calculations display `+`/`-` changes between consecutive or selected months.

### 11.10 Monthly Analysis and Reports (`FR-REP`)

- **FR-REP-001 — Monthly Performance Analysis Compilation** `[CONFIRMED]`
  - **Description**: At the end of each month (or on demand for a selected month), the system must compile a comprehensive performance analysis covering:
    1. **Attendance Analysis**: scheduled workout sessions, attended sessions, absences, approved holidays, planned rest days.
    2. **Workout Completion Analysis**: assigned exercises, completed exercises, assigned sets, completed sets, incomplete sets, completion percentage.
    3. **Strength Analysis**: previous vs. current exercise performance, changes in weight lifted, repetition improvements, exercise-wise deltas.
    4. **Body Progress Analysis**: initial weight, current weight, weight change, previous vs. current measurements, previous vs. current photos.
    5. **Calorie Analysis**: estimated calories per workout and estimated monthly calorie total (where underlying data exists).
    6. **Consistency Analysis**: attendance consistency, workout completion consistency, frequency of holidays, frequency of incomplete workouts, regularity of weight updates.
  - **Actors**: System, Trainer, Owner.
  - **Expected Outcome**: Consolidated data summary ready for trainer review.
  - **Acceptance Criteria**: All six analytical sections compute accurately from logged data without misclassifying planned rest days as absences.

- **FR-REP-002 — Factual Monthly Observation Drafts** `[CONFIRMED]`
  - **Description**: The system must generate factual observation drafts based strictly on recorded data (supporting Marathi and English text), clearly separating recorded facts from interpretation and never making unsupported medical claims or claiming attendance alone caused weight change.
    - *Owner-Provided Example (Good Progress & Consistency)*: "या महिन्यात तुमची उपस्थिती नियमित होती. तुम्ही दिलेले व्यायाम सातत्याने पूर्ण केले. त्यामुळे तुमच्या व्यायामातील कामगिरी आणि शरीराच्या मोजमापामध्ये सकारात्मक बदल दिसून आला."
    - *Owner-Provided Example (Poor Consistency)*: "या महिन्यात तुमच्या नियोजित व्यायामाच्या तुलनेत सुट्ट्या अधिक होत्या आणि काही व्यायाम अपूर्ण राहिले. पुढील महिन्यात उपस्थिती आणि दिलेले व्यायाम पूर्ण करण्यावर अधिक लक्ष द्या."
  - **Actors**: System (drafted for Trainer).
  - **Expected Outcome**: Helpful starting narrative for monthly reports matching owner communication expectations.
  - **Acceptance Criteria**: Generated observations reference only verifiable metrics (attendance rate, holiday count, completion %, recorded weight/strength changes) and contain no diagnostic/causal medical claims.

- **FR-REP-003 — Trainer Review and Editing of Monthly Observations** `[CONFIRMED]`
  - **Description**: Trainers must be able to review, edit, and approve the monthly observations and add next-month suggestions and trainer comments before the report is finalised or shared.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Human-verified, personalised monthly feedback.
  - **Acceptance Criteria**: Reports remain in `Draft` status until trainer review/approval; edits are saved with trainer attribution.

- **FR-REP-004 — Monthly PDF Progress Report Generation** `[CONFIRMED]`
  - **Description**: The system must generate a downloadable PDF report containing all 12 required sections: (1) Member information, (2) Starting and current weight, (3) Weight changes, (4) Body measurement comparisons, (5) Previous and current photographs (where available/consented), (6) Attendance summary, (7) Holiday summary, (8) Workout completion summary, (9) Strength progression, (10) Estimated calorie information, (11) Trainer's comments, and (12) Suggestions for the next month.
  - **Actors**: Owner, Trainer, Member (own report if enabled per `PC-011`).
  - **Expected Outcome**: Clean, print-ready, branded PDF file suitable for downloading and WhatsApp sharing.
  - **Acceptance Criteria**: Generated PDF renders all 12 sections accurately, handles missing optional data gracefully (e.g., if a photo was not uploaded), and supports Unicode/Marathi text rendering.

- **FR-REP-005 — Report Delivery Approval** `[CONFIRMED]`
  - **Description**: Monthly PDF reports must only be sent to a member via WhatsApp (or published to the member's personal page, pending `PC-011`) after explicit trainer approval.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: No unreviewed automated report is dispatched to members.
  - **Acceptance Criteria**: Share/Send button is restricted to approved reports and logs the dispatch event.

### 11.11 WhatsApp Integration and Messaging (`FR-WA`)

- **FR-WA-001 — Official WhatsApp Business Cloud API Integration** `[CONFIRMED]`
  - **Description**: The system must integrate with the official WhatsApp Business Cloud API to send approved template and media/link messages to consented active members.
  - **Actors**: System, Owner, Trainer.
  - **Expected Outcome**: Reliable, policy-compliant WhatsApp communication channel.
  - **Acceptance Criteria**: Messages use approved templates/endpoints, respect opt-in consent, and authenticate securely via platform credentials.

- **FR-WA-002 — Supported WhatsApp Message Types** `[CONFIRMED]`
  - **Description**: The system must support sending: daily workout messages, daily diet messages, exercise photographs/videos or secure demonstration links (`PC-015`), updated workout notifications, holiday confirmations, monthly photo upload reminders, monthly progress summaries, and monthly PDF report attachments or secure links (`PC-016`).
  - **Actors**: System (automated), Trainer/Owner (manual trigger/approval).
  - **Expected Outcome**: Members receive timely, structured guidance directly on WhatsApp.
  - **Acceptance Criteria**: Each message type is selectable, auditable, and linked to the corresponding member record.

- **FR-WA-003 — Scheduling, Time Zone, Consent, and Duplicate Prevention** `[CONFIRMED]`
  - **Description**: Scheduled messages must run according to the member's active plan, configured gym/member time zone, and WhatsApp consent status, while preventing duplicate dispatches for the same schedule window.
  - **Actors**: System, Owner.
  - **Expected Outcome**: Members receive exactly one scheduled message per intended slot only if opted in and active.
  - **Acceptance Criteria**: Re-running a scheduler job within the same day/window does not send duplicate daily workout or diet messages.

- **FR-WA-004 — Messaging History and Failed Delivery Retry** `[CONFIRMED]`
  - **Description**: The system must maintain a searchable messaging history recording Member, Message Type, Date/Time, Delivery Status (`Queued`, `Sent`, `Delivered`, `Read`, `Failed`), and Failure Details (where returned by the API), and provide a manual/controlled retry facility for failed messages.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Full visibility into communication reliability and recovery from transient errors.
  - **Acceptance Criteria**: Failed messages display API error details and offer a "Retry" action that logs a new attempt without creating ghost duplicates on success.

### 11.12 Settings and Audit (`FR-SET`)

- **FR-SET-001 — Application and WhatsApp Settings Management** `[CONFIRMED]`
  - **Description**: The Owner must be able to configure gym profile details, default scheduling/recovery rules, measurement custom fields, WhatsApp schedule preferences, and feature/visibility toggles (e.g., member diet/report visibility once confirmed).
  - **Actors**: Owner.
  - **Expected Outcome**: Centralised operational control without code changes.
  - **Acceptance Criteria**: Settings changes persist and apply cleanly to subsequent operations.

- **FR-SET-002 — Audit History for Important Modifications** `[PROPOSED]`
  - **Description**: The system should maintain an immutable audit log recording actor, timestamp, entity, and summary of changes for critical operations (member creation/deactivation, health record edits, workout/diet customisations, holiday/schedule overrides, progression approvals, report approvals).
  - **Actors**: System, Owner.
  - **Expected Outcome**: Accountability and traceability across trainer and owner actions.
  - **Acceptance Criteria**: Owner can inspect change history for critical records.

---

## 12. Non-Functional Requirements

| ID | Category | Classification | Requirement Description |
|---|---|---|---|
| **NFR-SEC-001** | Security | CONFIRMED / PROPOSED | **Secure Authentication**: Passwords/credentials for Owner and Trainers must be hashed using industry-standard algorithms (e.g., bcrypt/Argon2 `PROPOSED`) and transmitted strictly over HTTPS/TLS. Sessions/tokens must have expiration and secure revocation. |
| **NFR-SEC-002** | Security | CONFIRMED | **Role-Based Access & Data Isolation**: Every server endpoint and media request must validate user identity, role, and member-level ownership so members can never view other members or access administrative views. |
| **NFR-SEC-003** | Privacy & Security | CONFIRMED | **Private Photo & Video Storage**: Member progress photographs, health records, and private reports must be stored in private cloud object storage and accessed only via short-lived signed URLs or authenticated backend proxies. Public directory listing or unauthenticated URLs are prohibited. |
| **NFR-SEC-004** | Compliance / Ethics | CONFIRMED | **Consent & Medical Disclaimers**: WhatsApp messaging and sensitive health/photo recording require explicit consent flags. Calorie values must be marked as estimates, and the UI/PDFs must avoid diagnostic or medical cure claims. |
| **NFR-SEC-005** | Auditability | PROPOSED | **Audit Trail & Soft Deactivation**: Critical modifications must be logged with user and timestamp; accounts must be deactivated rather than hard-deleted to preserve historical integrity. |
| **NFR-REL-001** | Reliability | CONFIRMED / PROPOSED | **Database Backup & Recovery**: Automated scheduled database backups and media storage redundancy must be configured so historical records and photos can be restored in case of failure. Specific RPO/RTO targets are `PENDING` clarification (`PC-021`). |
| **NFR-REL-002** | Reliability | CONFIRMED | **External API Resilience**: WhatsApp Business Cloud API outages or rate limits must be caught gracefully, logged with failure reasons, and queued for safe retry without crashing core gym dashboard workflows. |
| **NFR-USE-001** | Usability | CONFIRMED | **Responsive Interface**: The management dashboard must work smoothly on desktop and tablet screens used daily by trainers, while the member personal page must be mobile-first and easy to operate on smartphones with one hand during workouts. |
| **NFR-USE-002** | Usability / I18n | CONFIRMED | **Multilingual / Unicode Support**: All text inputs, database fields, WhatsApp templates, and PDF report generators must fully support UTF-8 including Marathi (Devanagari script) and English text. |
| **NFR-PER-001** | Performance | PENDING (`PC-001`, `PC-021`) | **Response Times & Capacity**: Page loads and media previews must be fast enough for daily gym-floor usage; concrete concurrency and latency targets depend on member/trainer counts (`PC-001`, `PC-002`) and hosting tier (`PC-021`). |
| **NFR-MNT-001** | Maintainability | PROPOSED | **Code Quality & Version Control**: Source code must be managed in Git/GitHub with clear modular separation between frontend, backend API, database schema, and WhatsApp worker services. |

---

## 13. Data and Information Requirements

**CONFIRMED**: The system must logically store and relate the following core data entities while preserving historical versions:

1. **User Accounts & Roles**: Owner and Trainer credentials, active status, permissions.
2. **Member Profiles**: Personal details, mobile number, joining date, DOB/age, height, starting weight, active fitness goal, fitness level, food preference, status (Active/Inactive), WhatsApp consent and preferences.
3. **Health Information**: Conditions (diabetes, BP, etc.), dietary restrictions, allergies, member readings, trainer observations, consent records.
4. **Goal History**: Chronological record of goal changes per member.
5. **Exercise Library**: Exercise metadata, instructions, safety notes, reusable photo asset reference, reusable video asset reference.
6. **Templates**: Workout templates (Goal × Fitness Level), 15-Day Beginner Programme template(s), Diet templates (Goal × Veg/Non-Veg) with meal slots.
7. **Member Plan Assignments (Versioned)**: Member-specific workout plans, beginner programme schedules, and diet plans with effective start/end dates and parent template references.
8. **Attendance & Holiday Requests**: Daily attendance entries (`Present`, `Absent`, `Approved leave`, `Scheduled rest day`), member holiday requests, approval metadata, and trainer-approved schedule adjustments.
9. **Workout Performance Logs**: Session date, workout plan version, per-set completion ticks, actual reps, actual weight, workout duration, difficulty feedback, estimated calories burned.
10. **Strength Progression Suggestions**: Generated suggestions, supporting metrics, trainer decision (`Pending`, `Approved`, `Modified`, `Rejected`), decision timestamp.
11. **Body Metrics & Progress Photos**: Timestamped weight entries (with `Member` vs. `Trainer-Verified` source), monthly measurements (Weight, Waist, Chest, Arms, Thighs, custom fields), and monthly Front/Side/Back private photo references.
12. **Monthly Analyses & PDF Reports**: Monthly compiled stats, draft/edited observations, trainer comments, next-month suggestions, approval status, generated PDF reference.
13. **WhatsApp Message Logs**: Recipient member, message type, template/payload reference, scheduled/sent timestamp, delivery status, error code/details, retry count.

---

## 14. Access and Permission Requirements

**CONFIRMED**:
- Only the **Owner** can create/deactivate Trainer accounts, manage global application settings, and configure WhatsApp platform settings.
- **Trainers** can access the management dashboard only while active; member visibility across all members vs. assigned members is `PENDING` (`PC-003`), and exercise/template editing rights are configurable by the Owner.
- **Members** can access only their own restricted personal page via the confirmed authentication method (`PC-009`).
- **Explicit Member Prohibitions**: Members must be technically blocked from viewing owner/trainer dashboards, viewing any other member's profile/photos/data, viewing or modifying common workout/diet templates, editing official trainer observations, or self-approving progression recommendations.

---

## 15. WhatsApp Integration Requirements

**CONFIRMED / PENDING (`PC-012` to `PC-016`)**:
- Must use the **official WhatsApp Business Cloud API** (subject to Meta Business verification, template approval, opt-in consent, and Meta/BSP messaging charges).
- Must capture explicit member opt-in consent prior to automated dispatch.
- Must support automated scheduled dispatches (daily workout, daily diet, monthly photo reminders) and event/trainer-triggered messages (holiday confirmations, updated workout notifications, monthly summaries/PDF links).
- Must enforce gym/member time zone alignment, prevent duplicate sends, log full delivery statuses via webhook updates, and allow manual retry for failed deliveries.
- Template approval lead times, message language(s) (`PC-013`), preferred send times (`PC-014`), video format (`PC-015`: direct media vs. secure link), and report delivery format (`PC-016`: PDF attachment vs. secure link) require confirmation.

---

## 16. Photo and Video Management Requirements

**CONFIRMED / PENDING (`PC-005`)**:
- **Exercise Demonstration Media**: Stored once centrally in private/controlled cloud storage and reused across templates, custom plans, beginner programmes, member personal pages, and WhatsApp links/messages. Content source (gym-supplied vs. curated third-party/stock) is `PENDING` (`PC-005`).
- **Member Progress Photographs**: Strictly private (Front, Side, Back per month). Stored in private cloud object storage with no public URLs, served exclusively via authenticated/time-limited signed access to authorised dashboard users and the owning member (if enabled). Historical monthly sets are never overwritten.

---

## 17. Privacy and Security Requirements

**CONFIRMED**:
- Member photographs, body measurements, and health records are classified as **Sensitive Personal Data**.
- Explicit consent must be recorded for WhatsApp communication and health/photo tracking.
- Access to a member's personal page and WhatsApp notifications must be immediately revocable via member deactivation.
- No personal progress photograph may ever be published publicly or exposed to other members.
- The system must include clear non-medical disclaimers on health notes, diet plans, and calorie estimates, ensuring no automated medical diagnosis or treatment claims are made.
- Audit trails (`PROPOSED`) and regular encrypted backups (`FR-SET-002`, `NFR-REL-001`) protect data integrity and accountability.

---

## 18. Performance and Reliability Requirements

- **CONFIRMED**: Suitable for daily, responsive usage by gym trainers on the gym floor and by members on mobile devices.
- **PROPOSED**: Image compression/optimisation for thumbnails and lazy-loading for photo comparison views and exercise videos to keep mobile pages responsive on cellular networks.
- **PENDING (`PC-001`, `PC-002`, `PC-021`)**: Concrete concurrent user targets, total storage quotas for videos/photos, uptime SLA, and backup retention policies are pending owner confirmation on gym scale and hosting budget.

---

## 19. Reporting Requirements

**CONFIRMED**:
- **On-Screen Dashboards & Graphs**: Weight progress graph, measurement comparison views, attendance/consistency breakdowns, exercise-wise strength progression history, and workout completion percentage views.
- **Monthly PDF Progress Report**: Downloadable, trainer-approved PDF containing all 12 required sections (Section 11.10, `FR-REP-004`), distinguishing recorded factual measurements from trainer observations and marking calorie metrics as estimates.
- **WhatsApp Delivery**: Shareable via WhatsApp only after trainer approval.

---

## 20. Assumptions

**PROPOSED**:
1. **A-001**: The gym owner or authorised gym staff will supply or approve all workout templates, 15-day beginner routines, diet plans, and exercise safety instructions (`PC-006`, `PC-007`). Software developers are not responsible for authoring medically or professionally validated nutrition or training programmes.
2. **A-002**: The gym has (or will obtain) an active Meta Business / WhatsApp Business Platform account, phone number, and payment method for official WhatsApp Cloud API charges (`PC-012`).
3. **A-003**: Trainers and the Owner have access to smartphones, tablets, or computers with reliable internet connectivity during gym operating hours.
4. **A-004**: Members have smartphones capable of opening mobile web links and receiving WhatsApp messages.
5. **A-005**: The initial deployment serves a single gym branch unless multi-branch requirements are confirmed (`PC-004`).

---

## 21. Constraints

**CONFIRMED / PROPOSED**:
1. **C-001 — Team Size**: Development is carried out by a two-developer team; scope and phased delivery must remain realistic and well-governed.
2. **C-002 — WhatsApp Platform Rules**: Automated outbound WhatsApp messages outside the 24-hour customer service window strictly require pre-approved Meta message templates and valid user opt-in consent.
3. **C-003 — Non-Medical Boundary**: The software cannot diagnose diseases, prescribe medical treatments, or claim exercises cure health conditions.
4. **C-004 — Approval Gate**: Strength progression changes, schedule adjustments after holidays, and monthly reports cannot be finalised or auto-applied without trainer review/approval.
5. **C-005 — No Premature Commitments**: Technology choices (Section 6) and the 10-week schedule remain proposed until Week 1 client sign-off.

---

## 22. Dependencies

**CONFIRMED**:
1. **Owner Sign-Off on Pending Clarifications (`PC-001`–`PC-022`)**: Required before finalising database schema, authentication mechanism, and UI flows.
2. **Exercise Demonstration Media (`PC-005`)**: Availability of exercise photos and videos directly affects Exercise Library completion and testing.
3. **Workout & Diet Content (`PC-006`, `PC-007`, `PC-008`)**: Gym-approved templates (including 6 diet combinations and 15-day beginner schedule) are needed to populate seed templates.
4. **WhatsApp Business Account & Template Approvals (`PC-012`, `PC-013`)**: Meta verification and template approval timelines are external to the development team.
5. **Hosting & Cloud Storage Provisioning**: Client/project decision on VPS/cloud hosting and private object storage credentials.

---

## 23. Acceptance Criteria

The Step 1 Requirements and resulting application will be evaluated against the following high-level acceptance criteria (`CONFIRMED` / `PROPOSED`):
1. **Role Isolation Verified**: Owner, Trainer, and Member permissions enforce strict boundaries; members cannot access dashboard views, common templates, or other members' data.
2. **Complete Member Lifecycle**: Members can be registered with all required fields, assigned goals/plans, deactivated without data loss, and transitioned smoothly across goals and out of the 15-day beginner programme.
3. **Template Integrity Preserved**: Customising a member's workout or diet plan never modifies shared templates and preserves historical plan versions.
4. **Human-in-the-Loop Approvals**: Holiday schedule adjustments, strength progression recommendations, and monthly reports all require explicit trainer approval before becoming active or being dispatched.
5. **Accurate Tracking & Non-Assumption**: Set completion requires explicit member ticks; planned rest days are never counted as absences; calories are clearly marked as estimates; weight entries distinguish member vs. trainer-verified sources.
6. **Monthly Analysis & PDF Accuracy**: End-of-month analysis accurately aggregates all 6 dimensions, supports editable observations (including Marathi UTF-8 text), and exports a complete 12-section PDF.
7. **WhatsApp Compliance & Auditability**: Messages send only to consented active members without duplicates, with complete delivery history and working retry for failed messages.

---

## 24. Pending Clarifications

All unresolved business, operational, and policy questions are logged below. **No answers have been assumed or invented.**

| Clarification ID | Question / Open Item | Why It Matters | Impacted Requirements | Status |
|---|---|---|---|---|
| **PC-001** | What is the current and expected number of active gym members? | Determines database sizing, cloud storage capacity, WhatsApp messaging tier/cost, and server sizing. | `NFR-PER-001` | PENDING |
| **PC-002** | How many trainers will use the dashboard concurrently? | Impacts license/seat planning, concurrent session handling, and trainer assignment UI design. | `FR-AUTH-004`, `NFR-PER-001` | PENDING |
| **PC-003** | Should trainers be able to view all gym members or only members specifically assigned to them? | Directly controls RBAC query filtering, dashboard visibility, and holiday/progression approval queues. | `FR-AUTH-002`, `FR-MEM-002`, `FR-ATT-003` | PENDING |
| **PC-004** | Does the gym operate a single branch or multiple branches? | Multi-branch operations require branch-level data isolation, branch settings, and trainer scoping. | `FR-SET-001`, Scope | PENDING |
| **PC-005** | Who will provide and own the exercise demonstration photographs and videos? | Affects project timeline, storage format/size planning, copyright compliance, and seeding effort. | `FR-EXL-001`, `FR-EXL-002` | PENDING |
| **PC-006** | Who will supply and approve the standard goal-based workout templates? | Developers require gym-approved templates to populate and validate the workout module. | `FR-WRK-001` | PENDING |
| **PC-007** | Who will supply and approve the Vegetarian and Non-Vegetarian diet templates? | Developers are not responsible for authoring diet content; approved content is required before testing. | `FR-DIET-001`, `FR-DIET-002` | PENDING |
| **PC-008** | Should the 15-day beginner programme be a single common plan for all beginners, or have separate versions per fitness goal? | Determines data model structure and assignment workflow for new beginner members. | `FR-WRK-005`, `FR-WRK-006` | PENDING |
| **PC-009** | How should members authenticate and access their personal page (e.g., mobile OTP login vs. secure personal link)? | Critical security and UX decision affecting login flow, token expiry, and WhatsApp link structure. | `FR-AUTH-003`, `NFR-SEC-001` | PENDING |
| **PC-010** | Exactly which member-initiated operations require trainer approval (beyond holidays and strength progression)? | Defines approval queues, notifications, and whether weight/health updates or diet requests need sign-off. | `FR-ATT-003`, `FR-STR-003`, `FR-WGT-001` | PENDING |
| **PC-011** | Should members be able to view and download their own monthly PDF progress reports directly on their personal page? | Controls member personal-page UI permissions and private PDF access endpoints. | `FR-REP-004`, `FR-REP-005` | PENDING |
| **PC-012** | Is the gym's official WhatsApp Business Account (WABA) and Meta Business verification already set up? | Meta verification and template approvals often take days/weeks and can block WhatsApp testing/launch. | `FR-WA-001` | PENDING |
| **PC-013** | In which language(s) should WhatsApp messages and monthly observations be sent (English, Marathi, Hindi, or mixed)? | Determines WhatsApp template registration, UI copy, and PDF font embedding requirements. | `FR-WA-001`, `FR-REP-002`, `NFR-USE-002` | PENDING |
| **PC-014** | What is the preferred sending frequency and time of day for daily workout and diet WhatsApp messages? | Governs scheduler cron windows, time zone logic, and member notification experience. | `FR-WA-003` | PENDING |
| **PC-015** | Should exercise demonstration videos be sent directly via WhatsApp media or as secure links to the member's page? | Direct video files have WhatsApp size limits and higher messaging/bandwidth costs than secure links. | `FR-WA-002`, `FR-EXL-002` | PENDING |
| **PC-016** | Should monthly reports be delivered via WhatsApp as direct PDF attachments or as secure download links? | Impacts WhatsApp media template design, file size limits, and authentication flow for links. | `FR-WA-002`, `FR-REP-005` | PENDING |
| **PC-017** | Does the gym want membership fee or payment management included in a future phase? | Clarifies roadmap boundaries and whether basic membership metadata should be prepared later. | Out of Scope | PENDING |
| **PC-018** | Are membership expiry reminders required in the system? | Requires membership end-date/renewal tracking if approved as a scope addition. | Out of Scope | PENDING |
| **PC-019** | Will a qualified nutrition professional review and approve the gym's diet templates? | Clarifies professional oversight and disclaimer wording on diet plans. | `FR-DIET-001`, `NFR-SEC-004` | PENDING |
| **PC-020** | Is integration with any wearable or external fitness device expected in the future? | Confirms whether external device APIs remain excluded or need future architectural consideration. | Out of Scope | PENDING |
| **PC-021** | What are the acceptable response-time expectations, backup retention period, and hosting budget? | Defines concrete SLA targets (`NFR-PER-001`, `NFR-REL-001`) and VPS/cloud tier selection. | `NFR-PER-001`, `NFR-REL-001` | PENDING |
| **PC-022** | Which calorie estimation reference (e.g., standard MET values) and gym-specific body measurements should be configured? | Finalises `FR-LOG-005` estimation formula constants and `FR-PRO-003` default measurement fields. | `FR-LOG-005`, `FR-PRO-003` | PENDING |

---

## 25. Document Approval

| Role | Name | Signature / Approval Status | Date |
|---|---|---|---|
| **Gym Owner (Client)** | *Pending Client Review* | Draft – Pending Client Approval | — |
| **Lead Trainer Representative** | *Optional Client Reviewer* | Pending | — |
| **Developer 1 (Project Team)** | *Project Team* | Submitted for Review | 2026-12-23 |
| **Developer 2 (Project Team)** | *Project Team* | Submitted for Review | 2026-12-23 |
