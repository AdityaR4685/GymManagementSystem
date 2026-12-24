# 01. Software Requirements Specification (SRS) — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Software Requirements Specification (SRS) — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-SRS-001 |
| **Version** | 1.2 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Target Audience** | Gym Owner, Head/Authorised Trainers, Software Development Team |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial comprehensive Step 1 SRS prepared from owner discovery discussions. |
| 1.1 | 2026-12-23 | Project Team (BA/PM) | Architecture correction per owner clarification: removed all member website/personal-page access; established single private website for Owner and Authorised Trainers only, plus two-way WhatsApp interaction for all gym members. |
| 1.2 | 2026-12-23 | Project Team (BA/PM) | Added Member Subscription Lifecycle, Restricted Archive Period, Reactivation, Legal Retention Exceptions, Backup Reconciliation, and Automatic Permanent Deletion requirements (`FR-RET-001`–`FR-RET-009`, `PC-025`–`PC-033`) with proposed 90-day retention period marked `PROPOSED / PENDING APPROVAL`. |

### Requirement Status Labels Used Throughout This Document

Every requirement, feature, or technical decision in this documentation set uses one of the following classification labels:

- **CONFIRMED**: Explicitly requested by the gym owner during requirements discussions.
- **PROPOSED**: Suggested by the project team as an architectural, retention default, or implementation approach; requires owner review.
- **PENDING APPROVAL** (or **PENDING**): Open business, policy, or operational decision awaiting explicit confirmation from the gym owner (cross-referenced to Section 24).
- **EXCEPTION**: Requires separate legal, regulatory, or business review (such as statutory/accounting obligations or authorised legal holds).
- **OUT OF SCOPE**: Explicitly excluded from the currently agreed project scope unless separately contracted.

---

## 2. Project Overview

**CONFIRMED**: The Gym Management and Fitness Progress Tracking System is a custom web-based and WhatsApp-integrated application designed for a gym to manage member profiles, fitness goals, workout and diet plans, daily workout performance, attendance, member-initiated holiday requests, body weight and measurement tracking, monthly progress photographs, monthly progress analysis, PDF progress reports, and two-way WhatsApp communication.

**CONFIRMED Access Architecture**: There is strictly **ONE** website:
1. **Private Gym Management Website (Owner & Authorised Trainers Only)**: Accessible exclusively to the Gym Owner and Authorised Trainers for managing all gym operations, member records, plans, attendance, member WhatsApp submissions, analytics, reports, and system settings.
2. **Exclusive WhatsApp Member Channel (Gym Members)**: Gym subscription members **never** log in to, open, or access the website. They do not receive website accounts, passwords, dashboards, or personal web pages. All outgoing guidance and incoming member submissions (holiday requests, set completion, actual weights/repetitions, body weight, and monthly progress photographs) occur exclusively through two-way communication on the gym's official WhatsApp Business number.

---

## 3. Business Background

**CONFIRMED**: This project is the first commercial software development engagement for a two-developer team, commissioned directly by a gym owner.

The gym owner has explicitly confirmed the final access architecture: **the management website must be accessible ONLY to the gym owner and authorised gym trainers, and gym subscription members must NEVER access or log in to the website.**

At the same time, members still perform interactive actions such as:
- Requesting holidays.
- Reporting completed workout sets, actual repetitions, and actual weights lifted.
- Submitting their current body weight.
- Sending monthly progress photographs (Front, Side, Back).

To satisfy both strict website privacy and member interactivity, all member-facing interactions must take place exclusively through **two-way WhatsApp messaging** via the gym's official WhatsApp Business number. The backend processes incoming member WhatsApp messages and media, identifies the registered member, validates the data, stores it in the database, and displays it to authorised trainers on the private management website.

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
5. Enable members to submit holiday requests, completed workout sets, actual lifted weights/repetitions, current body weight, and monthly progress photographs exclusively through two-way WhatsApp interaction.
6. Provide data-driven strength progression suggestions and schedule adjustment suggestions that strictly require trainer review and approval on the private website before taking effect.
7. Automate monthly performance analysis and generate downloadable, trainer-approved PDF progress reports for direct delivery via WhatsApp.
8. Automate and process two-way member communications via the official WhatsApp Business Cloud API with member identification, input validation, consent enforcement, delivery/incoming logs, and retry handling.

---

## 6. Proposed Solution

**CONFIRMED / PROPOSED**:
- **Private Gym Management Website (Owner & Authorised Trainers Only)**: A single, responsive private web dashboard for owner login, trainer login, member management, workout and diet management, exercise library, attendance management, reviewing incoming WhatsApp member submissions, workout performance tracking, strength progression approval, weight tracking, progress photographs, body measurements, monthly analysis, PDF reports, WhatsApp management, and application settings.
- **Two-Way WhatsApp Business Integration (Exclusive Member Interaction Channel)**: Both outgoing and incoming official WhatsApp Business Cloud API workflows. Outbound messages deliver daily workouts, daily diets, exercise demonstration photos/videos (or public demonstration links where applicable), updated schedules, holiday confirmations, photo reminders, and monthly PDF progress reports. Inbound handlers receive member text, interactive replies, and media, identify the member by verified WhatsApp number, validate inputs (asking for clarification if invalid or incomplete), save records to the database, and surface submissions to trainers on the private website.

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
| Background Jobs & Scheduler | Redis and BullMQ (`PROPOSED`) | PROPOSED |
| Source-Code Management | Git and GitHub | PROPOSED |
| Hosting | VPS or suitable cloud hosting | PROPOSED |

---

## 7. Scope of the Project

**CONFIRMED / PROPOSED**: The project encompasses the design and development of **one private responsive management website** (exclusively for the Gym Owner and Authorised Trainers) and a **two-way official WhatsApp Business Cloud API integration** (exclusively for member interaction) covering member management, workout/diet planning, 15-day beginner onboarding, attendance/holiday scheduling, performance tracking, trainer-approved strength progression, body metrics/photo comparison, monthly analytics, PDF reporting, and incoming/outgoing message history tracking.

**PROPOSED (Phased Release Grouping for Planning Only — Not Yet Client-Approved)**:
- **Core Website & Data Foundation (`Core Release`)**: Owner and trainer authentication, private management dashboard, member registration and profiles, health info, fitness goals, exercise library and media, workout/diet templates, 15-day beginner programme, trainer customisation, attendance, schedule adjustment and progression approval UIs, trainer review queues for incoming member data, weight/measurement/photo storage and comparison, monthly analysis, PDF report generation, and settings.
- **Two-Way WhatsApp Integration (`WhatsApp Release`)**: Outbound scheduled daily workout/diet dispatches, monthly photo reminders, PDF report delivery, plus incoming WhatsApp webhook processing, member identification, conversational/interactive parsing and validation for holidays, workout set/weight/rep logging, body weight submission, monthly photo classification, message history, duplicate prevention, and failure/retry workflows.

---

## 8. In-Scope Features

**CONFIRMED**:
1. Single private management website accessible exclusively to the Gym Owner and Authorised Trainers (strictly zero member website access, accounts, or logins).
2. Complete member registration, search, editing, activation/deactivation, and full history preservation.
3. Three fitness goals: Muscle Gain, Fat Loss, and Weight Gain (with historical preservation on goal change).
4. Reusable exercise library across 9+ categories with instructions, safety guidance, demonstration photographs, and demonstration videos.
5. Goal-based workout templates across multiple fitness levels plus trainer customisation without mutating templates.
6. Special day-wise 15-day beginner programme with trainer customisation and transition to regular plans.
7. Goal- and food-preference-based diet templates (Vegetarian and Non-Vegetarian for all 3 goals) with meal slots and trainer customisation.
8. Daily attendance recording on the website (Present, Absent, Approved leave, Scheduled rest day) and member-initiated holiday requests via WhatsApp with trainer-approved schedule adjustment delivered via WhatsApp.
9. Daily workout and diet delivery via WhatsApp, plus two-way WhatsApp reporting by members for completed/skipped sets, actual repetitions, actual weight lifted, workout duration, and current body weight.
10. Strength-based progression analysis and suggestions requiring mandatory trainer approval on the private website.
11. Estimated calories burned per workout and monthly summary (explicitly labelled as an estimate).
12. Monthly body measurements (entered by trainer on website) and monthly Front/Side/Back progress photographs (sent by members via WhatsApp or uploaded manually by trainers) with private storage, trainer classification review, and two-month side-by-side comparison on the website.
13. Monthly performance analysis (attendance, workout completion, strength, body progress, estimated calories, consistency) with factual, editable trainer observations and downloadable/WhatsApp-delivered PDF reports.
14. Restricted-access health information management with consent and non-medical disclaimers.
15. Official two-way WhatsApp Business Platform integration supporting incoming and outgoing text/media, member number identification, validation, duplicate protection, incoming/outgoing history, and failure/retry handling.
16. **Member Data Retention and Automatic Deletion Management (`CONFIRMED` lifecycle; 90-day duration `PROPOSED / PENDING APPROVAL`)**: Four-stage subscription lifecycle (`ACTIVE`, `ARCHIVED / RETENTION PERIOD ACTIVE`, `PENDING_DELETION`, `DELETED`), stopping routine WhatsApp/workout schedules upon discontinuation, restricted archive access, reactivation before deletion, legal retention exceptions, backup reconciliation, and automatic permanent deletion of member-owned database records, stored WhatsApp data, and private cloud files while preserving shared exercise library resources.

---

## 9. Out-of-Scope Features

**OUT OF SCOPE**: Unless separately scoped, quoted, and approved by the gym owner via a formal change request, the following features are explicitly excluded from the current project:

| Feature / Capability | Status | Rationale |
|---|---|---|
| Online payment gateways | OUT OF SCOPE | Not requested in initial scope; introduces payment compliance overhead. |
| Membership fee collection & invoicing | OUT OF SCOPE | Pending clarification (`PC-017`) for potential future phase. |
| Membership expiry reminders | OUT OF SCOPE | Pending clarification (`PC-018`) for potential future phase. |
| Biometric / RFID attendance hardware integration | OUT OF SCOPE | Attendance is recorded digitally by trainers and holiday requests by members. |
| Native Android or iOS mobile applications | OUT OF SCOPE | Private management website is responsive; all member interactions occur via WhatsApp. |
| Any member-facing website, login, or web portal | OUT OF SCOPE | Explicitly excluded per owner's final architecture requirement. |
| AI-generated diet prescriptions | OUT OF SCOPE | Diet content must be supplied/approved by the gym (`PC-007`, `PC-019`). |
| AI-generated medical advice or diagnosis | OUT OF SCOPE | System must not diagnose diseases or prescribe medical treatments. |
| Doctor or clinical consultation services | OUT OF SCOPE | Medical guidance must come from qualified healthcare professionals. |
| Multi-branch gym management | OUT OF SCOPE | Pending confirmation (`PC-004`); current design assumes single gym context unless updated. |
| Wearable / external fitness device integration | OUT OF SCOPE | Pending clarification (`PC-020`) for potential future phase. |

---

## 10. User Roles and Responsibilities

### 10.1 Role Summary Matrix

| Capability Area | Owner — Website User (CONFIRMED) | Trainer — Website User (CONFIRMED) | Gym Member — Non-Website / WhatsApp Only (CONFIRMED) |
|---|---|---|---|
| Private Management Website Access | Full access | Authorised dashboard access | **Strictly Prohibited (No account/login)** |
| Trainer Account Management | Add, edit, activate/deactivate | **Prohibited** | **Prohibited** |
| Member Registration & Profiles | View/manage all members | Register & manage permitted members (`PC-003`) | **No website access** |
| Exercise Library & Media | Full management | Manage subject to permissions | Receives exercise photos/videos or public demo links via WhatsApp |
| Common Workout & Diet Templates | Full management | View/use templates; manage per permissions | **No website access** |
| Individual Plan Customisation | Full access | Assign and customise for members | **No website access** |
| Attendance & Holiday Approval | Full view/override | Record attendance on website; review/approve WhatsApp holidays & schedule shifts | Submits holiday requests & receives updated schedule via **WhatsApp** |
| Daily Workout & Set/Weight Logging | View all records | View & review member WhatsApp submissions on website | Receives daily workout & reports completed sets, actual reps/weight via **WhatsApp** |
| Body Weight Tracking | View all; record verified weight | View all; record trainer-verified weight on website | Submits current body weight via **WhatsApp** |
| Strength Progression | View/approve | Review & approve/reject suggestions on website | **No website access; cannot self-approve** |
| Monthly Photos & Measurements | Full view | Upload/classify photos; record body measurements on website | Sends Front/Side/Back photos via **WhatsApp** |
| Monthly Analysis & PDF Reports | View/approve all reports | Add remarks, review & approve monthly reports on website | Receives approved PDF report directly via **WhatsApp** |
| Health Information | View/manage | Record & view with restricted access | Disclosed to trainer / consented (no website access) |
| WhatsApp & App Settings | Manage all settings & credentials | Send/manage authorised WhatsApp communications | Opt-in/opt-out consent via WhatsApp or trainer |

### 10.2 Detailed Role Definitions

- **Role 1: Gym Owner (`CONFIRMED` — Website User)**: Holds supreme administrative authority across the entire private management website: manages trainers, manages all members, views all records, manages templates, reviews attendance, reviews member workout performance, reviews strength progression, reviews monthly analysis, approves reports, manages WhatsApp integration and credentials, and manages application settings.
- **Role 2: Gym Trainer (`CONFIRMED` — Website User)**: Operational daily user of the private management website. Registers and manages permitted members (`PC-003` pending), assigns and customises workout and diet plans, maintains the exercise library (subject to owner permissions), records attendance, reviews WhatsApp holiday requests and schedule adjustments, reviews member workout submissions, reviews and classifies incoming progress photographs, adds body measurements, approves workout progression, adds trainer remarks, reviews and approves monthly reports, and sends or manages authorised WhatsApp communications.
- **Gym Members (`CONFIRMED` — NOT Website Users)**: Members have **zero access to the website**. They have no website accounts, no website passwords, cannot log in to the website, cannot access any dashboard, cannot access other members' information, and cannot access website forms or personal pages. Their **only digital interaction channel** with the system is through the gym's official **WhatsApp Business number**, via which they receive workouts, diets, schedules, and reports, and send holiday requests, completed set/weight/rep reports, body weight submissions, and monthly progress photographs.

---

## 11. Functional Requirements

### 11.1 Authentication and Access Management (`FR-AUTH`)

- **FR-AUTH-001 — Owner and Trainer Website Authentication** `[CONFIRMED]`
  - **Description**: The system must provide secure login authentication exclusively for the Gym Owner and Authorised Trainers to access the private management website.
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Authenticated Owner/Trainer users are granted a role-scoped session; invalid credentials are rejected with a generic error message without leaking account existence.
  - **Acceptance Criteria**: Valid credentials redirect to the role-appropriate website dashboard; invalid login attempts are denied and rate-limited (`PROPOSED`).

- **FR-AUTH-002 — Strict Website Role-Based Access Enforcement** `[CONFIRMED]`
  - **Description**: The system must enforce strict server-side role-based access control (RBAC) across the only two website roles (`Owner` and `Trainer`), including trainer visibility scoping once confirmed (`PC-003`).
  - **Actors**: Owner, Trainer.
  - **Expected Outcome**: Only authenticated Owner and active Trainer sessions can access website pages or API endpoints; any unauthenticated or unauthorised request is rejected.
  - **Acceptance Criteria**: A Trainer attempting Owner-only actions (such as trainer management or WhatsApp settings) or viewing unpermitted members (`PC-003`) receives HTTP 403 Forbidden (`PROPOSED` implementation check).

- **FR-AUTH-003 — Prohibition of Member Website Accounts & WhatsApp Number Identification** `[CONFIRMED]`
  - **Description**: Gym members must **never** be issued website accounts, logins, passwords, dashboards, or personal web portals. All member interactions must occur via WhatsApp, where the system identifies active members strictly using their registered and verified WhatsApp mobile number (`FR-WA-006`).
  - **Actors**: System (validating incoming WhatsApp sender), Owner/Trainer (maintaining member mobile numbers).
  - **Expected Outcome**: Zero member website access surface exists; only active registered members can interact via WhatsApp.
  - **Acceptance Criteria**: No member login route or member web session exists in the application; incoming WhatsApp messages from unregistered or inactive numbers do not modify member records.

- **FR-AUTH-004 — Trainer Account Management** `[CONFIRMED]`
  - **Description**: The Owner must be able to create, edit, assign permissions to, activate, and deactivate Trainer accounts on the private website.
  - **Actors**: Owner.
  - **Expected Outcome**: Trainers can access the website only while active and within owner-configured permissions.
  - **Acceptance Criteria**: Deactivating a trainer immediately revokes website access while preserving historical records attributed to that trainer.

- **FR-AUTH-005 — Deactivation & Discontinuation Without Immediate Record Deletion** `[CONFIRMED]`
  - **Description**: Deactivating a trainer account must revoke website login immediately; discontinuing or deactivating a member profile must transition the member into the archived retention lifecycle (`FR-RET-001`), pause/stop scheduled outgoing workout and diet WhatsApp messages, cancel pending non-essential notifications, and stop accepting incoming WhatsApp workout/holiday/weight/photo submissions as active-member data, while preserving existing records during the approved retention period (`PENDING APPROVAL`) until either reactivation (`FR-RET-004`) or permanent deletion (`FR-RET-002`).
  - **Actors**: Owner, Trainer (for members), System.
  - **Expected Outcome**: Access and routine automation stop immediately while records remain preserved in restricted archive during the approved retention period.
  - **Acceptance Criteria**: Archived/discontinued member receives no daily workout or diet WhatsApp messages, cannot receive new active workout assignments unless reactivated, and remains accessible only to authorised personnel (`PC-030`) during the retention period.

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
  - **Description**: Demonstration photographs and videos stored in the exercise library must be reusable across multiple workout templates, beginner plans, individual member plans, and WhatsApp exercise demonstrations (sent as WhatsApp media or public/external demonstration links per `PC-015`, never as member website pages) without re-uploading per member.
  - **Actors**: Owner, Trainer (manage on website); Member (receives via WhatsApp).
  - **Expected Outcome**: Updating or referencing an exercise links directly to the central library media asset.
  - **Acceptance Criteria**: Assigning an exercise to 50 members stores 1 shared media asset rather than 50 duplicate uploads.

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
  - **Description**: The system must support a dedicated 15-day beginner programme, separate from regular templates, maintaining day-wise schedules (Day 1 to Day 15) that gradually introduce basic exercises, include demonstration photos/videos, instructions, and scheduled rest days, and allow trainer customisation per beginner on the website (with daily workouts and completion reporting handled via WhatsApp).
  - **Actors**: Owner, Trainer (manage on website); Beginner Member (receives workouts & reports completion via WhatsApp).
  - **Expected Outcome**: Newly registered beginners receive a structured 15-day onboarding programme via WhatsApp without any website login.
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

- **FR-ATT-002 — Member-Initiated Holiday Request via WhatsApp** `[CONFIRMED]`
  - **Description**: Members must be able to submit holiday requests exclusively through WhatsApp. The system must identify the member via their registered WhatsApp number, ask for the holiday date if missing, ask the member to confirm the date, save the request (`Pending`), and queue it for trainer review on the private website.
  - **Actors**: Member (via WhatsApp), System.
  - **Expected Outcome**: Holiday request is captured accurately via WhatsApp conversation and appears in the trainer's website review queue.
  - **Acceptance Criteria**: Confirmed WhatsApp holiday requests appear in the trainer's pending approval queue on the website; missing or ambiguous dates trigger a WhatsApp clarification prompt before saving.

- **FR-ATT-003 — Trainer Holiday Review and Approval on Private Website** `[CONFIRMED]`
  - **Description**: Trainers must be able to review pending member WhatsApp holiday requests on the private management website and approve or reject them (with optional remarks). Approved holidays update attendance to `Approved leave` and send a confirmation message to the member via WhatsApp.
  - **Actors**: Owner, Trainer (via website).
  - **Expected Outcome**: Member receives decision confirmation via WhatsApp and attendance updates accurately.
  - **Acceptance Criteria**: Approving a holiday marks the requested date(s) as `Approved leave`, triggers schedule adjustment review, and dispatches a WhatsApp confirmation.

- **FR-ATT-004 — Missed Workout Detection and Schedule Adjustment Suggestions** `[CONFIRMED]`
  - **Description**: When a member takes one or more approved holidays, the system must identify missed workout sessions and suggest suitable schedule adjustments (such as shifting upcoming workout days or resuming the missed split) while respecting muscle recovery intervals and trainer-defined scheduling rules.
  - **Actors**: System, Trainer (via website).
  - **Expected Outcome**: Trainer is presented with a proposed adjusted schedule on the website rather than silently dropping or double-booking heavy muscle groups.
  - **Acceptance Criteria**: Suggested schedule avoids violating configured rest/recovery constraints and clearly shows which workout day is scheduled next.

- **FR-ATT-005 — Trainer Final Authority on Schedule Changes & WhatsApp Delivery** `[CONFIRMED]`
  - **Description**: The trainer must approve, modify, or reject suggested schedule adjustments on the private website before they take effect. Once approved, the revised workout schedule and updated "next workout" details must be sent directly to the member through WhatsApp.
  - **Actors**: Owner, Trainer (via website); Member (receives via WhatsApp).
  - **Expected Outcome**: Schedule changes are trainer-verified and clearly communicated to the member via WhatsApp.
  - **Acceptance Criteria**: Revised schedule is dispatched via WhatsApp only after explicit trainer approval on the website.

### 11.7 Workout Performance Tracking and Estimated Calories (`FR-LOG`)

- **FR-LOG-001 — Daily Assigned Workout Delivery via WhatsApp** `[CONFIRMED]`
  - **Description**: Members must receive their assigned workout for the current day via WhatsApp, showing each exercise's name, demonstration photo/video (or demonstration link per `PC-015`), assigned sets, assigned repetitions, recommended weight (where applicable), rest duration, and instructions.
  - **Actors**: System (sends via WhatsApp), Member (receives on WhatsApp).
  - **Expected Outcome**: Member has clear instructions and media guidance for the day's session directly in WhatsApp without visiting any website.
  - **Acceptance Criteria**: Daily workout message includes all scheduled exercises in order; scheduled rest days or approved holidays send an appropriate rest/holiday notice rather than an active workout checklist.

- **FR-LOG-002 — Workout & Set Completion Reporting via WhatsApp** `[CONFIRMED]`
  - **Description**: Members must be able to respond via WhatsApp (using WhatsApp interactive buttons, lists, or structured multi-step conversational replies where supported) to report exercise completed, set completed, set skipped/incomplete, or workout finished. The system must never mark sets or workouts as completed automatically simply because an outgoing workout message was delivered or read.
  - **Actors**: Member (via WhatsApp), System.
  - **Expected Outcome**: Accurate set-by-set completion tracking saved in the database and visible to trainers on the private website.
  - **Acceptance Criteria**: Delivering or reading a WhatsApp workout message records 0 completed sets until the member explicitly submits completion responses and the system validates them.

- **FR-LOG-003 — Actual Weight, Repetitions, Duration, and Difficulty Reporting via WhatsApp** `[CONFIRMED]`
  - **Description**: Through two-way WhatsApp conversation (or interactive/structured replies), members must be able to report actual repetitions completed, actual weight lifted, workout duration, completion/skipped status, and optional difficulty feedback. Authorised trainers may also record or correct logs on the private website. If a member submits incomplete or invalid values, the system must ask for clarification rather than saving bad records.
  - **Actors**: Member (via WhatsApp), Trainer (reviews/logs on website).
  - **Expected Outcome**: Validated actual performance data is stored alongside the assigned targets and surfaced in the trainer's submission view.
  - **Acceptance Criteria**: Validated actuals persist with timestamp and associate with the exact assigned exercise and plan version; invalid/incomplete replies prompt clarification before saving.

- **FR-LOG-004 — Workout Completion Metrics** `[CONFIRMED]`
  - **Description**: The private management website dashboard must calculate and display total assigned sets, total completed sets, incomplete sets, workout completion percentage, and exercise-wise performance history.
  - **Actors**: Owner, Trainer (via website).
  - **Expected Outcome**: Trainers can immediately assess workout adherence per session and over time.
  - **Acceptance Criteria**: If 12 sets are assigned and 9 are reported completed via WhatsApp, the website dashboard displays 12 assigned, 9 completed, 3 incomplete, and 75% completion.

- **FR-LOG-005 — Estimated Calories Burned Calculation** `[CONFIRMED]`
  - **Description**: After workout completion data is recorded, the system must calculate estimated calories burned for the workout and aggregate monthly estimated calories on the private management website, post-workout WhatsApp summaries (where configured), and monthly PDF reports. This value must always be explicitly labelled as an **estimate**, not an exact measurement.
  - **Actors**: System, Trainer, Owner (view on website), Member (receives in WhatsApp/PDF summaries).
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

- **FR-WGT-001 — Body Weight Submission via WhatsApp & Trainer Entry** `[CONFIRMED]`
  - **Description**: Members must be able to submit their current body weight through WhatsApp (e.g., `"Today's weight 78.5 kg"` or a structured WhatsApp interaction where free-text parsing is not reliable). The system must identify the member, extract and validate the weight value, request confirmation if necessary, save the entry with Member ID, recorded weight, date and time, and entry source (`Member-WhatsApp`), and send a WhatsApp confirmation. Trainers can also record `Trainer-Verified` weight entries on the private website.
  - **Actors**: Member (via WhatsApp), Trainer, Owner (via website).
  - **Expected Outcome**: Clear separation between member WhatsApp submissions and trainer-verified gym weigh-ins.
  - **Acceptance Criteria**: Every weight entry displays its source tag (`Member-WhatsApp` vs. `Trainer-Verified`) and timestamp; invalid weights prompt WhatsApp clarification instead of saving.

- **FR-WGT-002 — Weight History and Progress Graph** `[CONFIRMED]`
  - **Description**: The private website must display starting weight, current weight, net weight change, weekly and monthly weight history, and a visual weight progress chart for Owner and Trainer review (with summaries included in monthly PDF reports sent via WhatsApp).
  - **Actors**: Owner, Trainer (via website).
  - **Expected Outcome**: Clear visual tracking of weight trajectory relative to fitness goal.
  - **Acceptance Criteria**: Weight chart accurately plots chronological readings and distinguishes entry sources.

- **FR-PRO-001 — Monthly Progress Photographs Submission via WhatsApp & Trainer Upload** `[CONFIRMED]`
  - **Description**: Members must send their monthly progress photographs (**Front**, **Side**, and **Back**) directly to the gym's registered WhatsApp Business number (never through a website upload). The system must identify the member, store received images privately, and associate them with `Member ID`, `Month`, `Photograph type (Front, Side, or Back)`, `Upload date`, and `Review status`. If the photograph type is unclear, the system must ask the member via WhatsApp to specify Front, Side, or Back. Authorised trainers must also be able to review received photos on the private website, correct their classification when necessary, and manually upload photographs on behalf of a member when required.
  - **Actors**: Member (sends via WhatsApp), Trainer, Owner (reviews/reclassifies/uploads on website).
  - **Expected Outcome**: Organised monthly visual archive stored privately without overwriting prior months.
  - **Acceptance Criteria**: Incoming WhatsApp photos link to the sender's member record and target month; unclear types trigger a classification prompt; trainers see pending photos in a website review queue and can reclassify or manually upload Front/Side/Back sets.

- **FR-PRO-002 — Historical Photo Preservation and Side-by-Side Comparison** `[CONFIRMED]`
  - **Description**: The system must preserve all monthly photographs historically and provide a private side-by-side comparison view on the management website allowing the Owner and Authorised Trainers to select any two different months and compare Front, Side, and Back angles.
  - **Actors**: Owner, Trainer (via website).
  - **Expected Outcome**: Visual comparison between any two recorded months (e.g., Month 1 vs. Month 4).
  - **Acceptance Criteria**: Selecting Month A and Month B renders aligned Front/Side/Back comparisons without overwriting older sets; member photos are never publicly exposed.

- **FR-PRO-003 — Monthly Body Measurement Tracking** `[CONFIRMED]`
  - **Description**: Trainers/Owner must be able to record monthly body measurements on the private website including Weight, Waist, Chest, Arms, Thighs, and configurable additional measurements required by the gym, displaying historical tables, month-to-month deltas, and trend graphs.
  - **Actors**: Owner, Trainer (via website).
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
  - **Actors**: Owner, Trainer (generate/download on website), Member (receives directly via WhatsApp).
  - **Expected Outcome**: Clean, print-ready, branded PDF file suitable for trainer download and direct WhatsApp delivery.
  - **Acceptance Criteria**: Generated PDF renders all 12 sections accurately, handles missing optional data gracefully (e.g., if a photo was not uploaded), and supports Unicode/Marathi text rendering.

- **FR-REP-005 — Report Delivery Approval & Direct WhatsApp Dispatch** `[CONFIRMED]`
  - **Description**: Monthly PDF reports must only be sent to a member via WhatsApp (as a WhatsApp document or an appropriately protected report attachment, without requiring the member to visit the management website) after explicit trainer approval on the website.
  - **Actors**: Owner, Trainer (via website); Member (receives on WhatsApp).
  - **Expected Outcome**: No unreviewed automated report is dispatched to members; members read their report directly via WhatsApp.
  - **Acceptance Criteria**: WhatsApp send action is restricted to approved reports, delivers the document/protected attachment directly in WhatsApp, and logs the dispatch event.

### 11.11 Two-Way WhatsApp Integration and Messaging (`FR-WA`)

- **FR-WA-001 — Official WhatsApp Business Cloud API Integration** `[CONFIRMED]`
  - **Description**: The system must integrate with the official WhatsApp Business Cloud API for **both outgoing and incoming** communication, using credentials controlled by the Gym Owner and subject to Meta Business verification, approved template requirements, messaging windows, opt-in consent, and applicable charges.
  - **Actors**: System, Owner, Trainer.
  - **Expected Outcome**: Reliable, policy-compliant two-way WhatsApp communication channel.
  - **Acceptance Criteria**: Outgoing messages respect 24-hour session windows and approved templates; incoming webhooks authenticate signatures securely under Owner-controlled credentials.

- **FR-WA-002 — Supported Outgoing WhatsApp Message Types** `[CONFIRMED]`
  - **Description**: The system must support sending: daily workout messages, daily diet messages, exercise photographs/videos or public demonstration links (`PC-015`), updated workout notifications, holiday confirmations, monthly photo upload reminders, monthly progress summaries, monthly PDF report documents/protected attachments (`PC-016`), and interactive/clarification replies during active member conversations.
  - **Actors**: System (automated), Trainer/Owner (manual trigger/approval).
  - **Expected Outcome**: Members receive timely, structured guidance and report deliverables directly on WhatsApp.
  - **Acceptance Criteria**: Each message type is selectable, auditable, and linked to the corresponding member record without directing members to any website login or portal.

- **FR-WA-003 — Scheduling, Time Zone, Consent, and Duplicate Prevention** `[CONFIRMED]`
  - **Description**: Scheduled outgoing messages must run according to the member's active plan, configured gym/member time zone, and WhatsApp opt-in/opt-out consent status, while preventing duplicate dispatches for the same schedule window.
  - **Actors**: System, Owner.
  - **Expected Outcome**: Members receive exactly one scheduled message per intended slot only if opted in and active.
  - **Acceptance Criteria**: Re-running a scheduler job within the same day/window does not send duplicate daily workout or diet messages.

- **FR-WA-004 — Messaging History and Failed Delivery Retry** `[CONFIRMED]`
  - **Description**: The system must maintain a searchable messaging history recording both **incoming and outgoing** messages—including Member, Direction (`Inbound` / `Outbound`), Message Type, Date/Time, Delivery/Processing Status (`Queued`, `Sent`, `Delivered`, `Read`, `Failed`, `Received`, `Processed`, `Needs Clarification`), and Failure Details (where returned by the API)—and provide a manual/controlled retry facility for failed outbound messages.
  - **Actors**: Owner, Trainer (via website).
  - **Expected Outcome**: Full visibility into communication reliability and recovery from transient errors.
  - **Acceptance Criteria**: Failed messages display API error details and offer a "Retry" action that logs a new attempt without creating ghost duplicates on success.

- **FR-WA-005 — Incoming WhatsApp Webhook, Media Ingestion & Duplicate Protection** `[CONFIRMED]`
  - **Description**: The system must receive and process incoming WhatsApp text messages, interactive button/list selections, and media messages (progress photographs) via official WhatsApp Business Platform webhooks, store downloaded member media in private cloud object storage, and prevent duplicate processing using unique platform message IDs.
  - **Actors**: System (automated webhook handler).
  - **Expected Outcome**: Reliable, idempotent capture of member replies and media without double-recording workouts, weights, holidays, or photos.
  - **Acceptance Criteria**: Re-delivery of an identical webhook `message_id` is detected and ignored cleanly; member media is saved privately with zero public exposure.

- **FR-WA-006 — Member Identification via Verified WhatsApp Number** `[CONFIRMED]`
  - **Description**: Upon receiving an incoming WhatsApp message, the system must match the verified sender phone number against registered active gym members before processing any workout, holiday, weight, or photo action.
  - **Actors**: System.
  - **Expected Outcome**: Incoming submissions map accurately to the correct member record; unrecognised or inactive numbers cannot alter member data.
  - **Acceptance Criteria**: Registered active numbers resolve to exact `member_id`; unrecognised or deactivated numbers are logged safely and handled according to policy (`PC-024`) without corrupting database records.

- **FR-WA-007 — Incoming Message Validation & Multi-Step Clarification** `[CONFIRMED]`
  - **Description**: The system must validate all incoming member data (holiday dates, set completion details, actual weights/reps, current body weight, and photo Front/Side/Back classification) before updating core records. It may use multi-step conversations, WhatsApp interactive buttons/lists (where supported by the platform), or structured text replies, and must ask the member for clarification if input is incomplete, ambiguous, or invalid rather than saving corrupt records.
  - **Actors**: System, Member (via WhatsApp).
  - **Expected Outcome**: High data integrity for member-submitted information without requiring website forms.
  - **Acceptance Criteria**: Incomplete/invalid replies (e.g., missing holiday date, ambiguous photo angle, out-of-range body weight) trigger a clear WhatsApp clarification prompt instead of committing invalid database values.

- **FR-WA-008 — Trainer Review View for Member WhatsApp Submissions** `[CONFIRMED]`
  - **Description**: The private management website must provide trainers and the owner with dedicated views/queues to inspect all member-submitted information received via WhatsApp—including holiday requests, reported workout sets/weights/reps, body weight entries, and received progress photographs (with ability to review and reclassify Front/Side/Back tags)—alongside full incoming/outgoing conversation logs.
  - **Actors**: Owner, Trainer (via website).
  - **Expected Outcome**: Complete trainer visibility and governance over all member-submitted WhatsApp data.
  - **Acceptance Criteria**: Every validated member WhatsApp submission appears promptly in the corresponding member profile and trainer review queue on the website.

- **FR-WA-009 — WhatsApp Platform Constraints & Owner Credential Control** `[CONFIRMED]`
  - **Description**: The system must record and isolate WhatsApp Business Account credentials under Gym Owner control (`MOD-29`), adhere to official Meta messaging windows (24-hour customer service window vs. pre-approved templates), and document interactive message/media constraints as platform dependencies rather than promising unsupported capabilities.
  - **Actors**: Owner, System.
  - **Expected Outcome**: Compliant, owner-governed WhatsApp integration with transparent platform boundaries.
  - **Acceptance Criteria**: Only the Owner role can view/update WABA credentials on the website; outbound messages outside the 24-hour reply window strictly use approved Meta templates.

### 11.12 Settings and Audit (`FR-SET`)

- **FR-SET-001 — Application and WhatsApp Settings Management** `[CONFIRMED]`
  - **Description**: The Owner must be able to configure gym profile details, default scheduling/recovery rules, measurement custom fields, WhatsApp Business API credentials, outgoing schedule preferences, and two-way WhatsApp conversation/validation settings on the private website.
  - **Actors**: Owner.
  - **Expected Outcome**: Centralised operational control without code changes.
  - **Acceptance Criteria**: Settings changes persist and apply cleanly to subsequent operations.

- **FR-SET-002 — Audit History for Important Modifications** `[PROPOSED]`
  - **Description**: The system should maintain an immutable audit log recording actor, timestamp, entity, and summary of changes for critical operations (member creation/deactivation, health record edits, workout/diet customisations, holiday/schedule overrides, progression approvals, report approvals, retention policy updates, legal holds, and reactivation/deletion events).
  - **Actors**: System, Owner.
  - **Expected Outcome**: Accountability and traceability across trainer and owner actions.
  - **Acceptance Criteria**: Owner can inspect change history for critical records.

### 11.13 Member Subscription Lifecycle, Data Retention & Automatic Deletion (`FR-RET`)

#### Four-Stage Member Data Lifecycle (`CONFIRMED` Lifecycle / 90-Day Duration `PROPOSED / PENDING APPROVAL`)

| Stage | Status Label | Behaviour & Access Rules |
|---|---|---|
| **Stage 1: Active Member** | `ACTIVE` | Profile visible to authorised trainers; workout & diet plans assigned; daily WhatsApp messages sent per preferences; attendance, workouts, weights, measurements, photos, and monthly reports maintained normally. |
| **Stage 2: Subscription Discontinued** | `INACTIVE` / `ARCHIVED` *(Retention Period Active)* | Triggered on subscription expiry or formal discontinuation. Status moves off active lists; records discontinuation/end date and archive timestamp; stops future scheduled workout/diet WhatsApp messages, cancels pending non-essential workout notifications, stops automatic workout scheduling, prevents new workout assignments unless reactivated, and blocks new routine WhatsApp progress submissions as active-member data. Existing history is preserved. |
| **Stage 3: Restricted Archive Period** | `PENDING_DELETION` | Proposed duration: **90 days** (`PROPOSED / PENDING APPROVAL` `PC-025`). Member excluded from normal active-member views; records remain stored and accessible only to authorised Owner/permitted Trainers (`PC-030`). Daily workout/diet automation disabled; no unnecessary WhatsApp messages sent. Website clearly displays membership status, subscription end date, archive date, scheduled deletion date, remaining retention days, and deletion status. |
| **Stage 4: Automatic Deletion** | `DELETED` | Triggered automatically via scheduled background job once approved retention period expires (unless reactivated or under `EXCEPTION` legal hold). Permanently removes member-owned PostgreSQL records, private cloud files (photos, videos, PDFs), and stored WhatsApp copies/media/PII payloads. Shared exercise library photos/videos are **never** deleted. |

- **FR-RET-001 — Member Archiving Upon Subscription Discontinuation** `[CONFIRMED]`
  - **Description**: When a member's subscription expires or is formally discontinued, the system must immediately transition the member out of `ACTIVE` status into `ARCHIVED` (`PENDING_DELETION`), record the subscription end/discontinuation date and archive timestamp, remove the member from active-member views, disable future scheduled workout/diet WhatsApp messages, cancel pending non-essential notifications, stop automatic workout scheduling, prevent new active workout assignments unless reactivated, and prevent incoming WhatsApp progress replies from updating active-member workflows.
  - **Actors**: Owner, Authorised Trainer (manual discontinuation), System (expiry transition).
  - **Expected Outcome**: Discontinued members immediately enter restricted archive with all routine automation halted and historical data preserved for the approved retention period.
  - **Acceptance Criteria**: Discontinuing a member stops daily WhatsApp sends immediately, hides the member from default active lists, calculates `deletion_scheduled_at` from the approved policy (`PC-025`, `PC-026`), and retains all historical workouts, weights, measurements, photos, and reports during the retention period.

- **FR-RET-002 — Automatic Permanent Deletion After Approved Retention Period** `[CONFIRMED / 90-Day Default PROPOSED / PENDING APPROVAL]`
  - **Description**: When a member's approved retention period (proposed default: **90 days** after subscription expiry or confirmed discontinuation, `PENDING APPROVAL` `PC-025`, `PC-026`) expires and no reactivation or legal retention exception (`FR-RET-008`) applies, a scheduled backend job (Redis + BullMQ `PROPOSED`) must automatically permanently delete all personal member records from PostgreSQL—including name, mobile number, DOB/age, fitness goals, food preferences, health information, contact details, member-specific workout/diet plans, workout sessions, completed sets, actual reps/weights, strength history, attendance history, leave requests, weight logs, body measurements, calorie estimates, trainer remarks, and application-stored member WhatsApp message history and personally identifiable webhook payloads.
  - **Actors**: System (authorised scheduled deletion worker only — never a publicly accessible endpoint).
  - **Expected Outcome**: All eligible discontinued member personal records are permanently purged from the primary database without leaving orphaned personal data.
  - **Acceptance Criteria**: Eligible archived member past `deletion_scheduled_at` (with no reactivation or legal hold) has all member-owned database rows permanently deleted without using uncontrolled cascades that could touch shared templates or exercise library tables.

- **FR-RET-003 — Permanent Deletion of Private Member Media, Reports & Shared Resource Protection** `[CONFIRMED]`
  - **Description**: During permanent deletion (`FR-RET-002`), the system must delete actual physical files in private cloud object storage—including Front, Side, and Back progress photographs, any member-uploaded videos, generated member-specific PDF reports, and member-submitted WhatsApp media attachments—alongside database file references. Shared gym Exercise Library photographs and videos (`MOD-05`, `MOD-06`) and common workout/diet templates must **never** be deleted when a member discontinues or is deleted.
  - **Actors**: System (deletion worker).
  - **Expected Outcome**: Zero orphaned private member files remain in cloud storage, while shared gym exercise assets remain 100% intact.
  - **Acceptance Criteria**: Post-deletion verification confirms private bucket keys for that member return not-found while all shared `exercise_media` and `workout_templates` / `diet_templates` remain unaffected.

- **FR-RET-004 — Member Reactivation Before Scheduled Deletion** `[CONFIRMED]`
  - **Description**: If a discontinued member rejoins during the restricted archive period before permanent deletion executes, the Owner or Authorised Trainer must be able to locate the archived profile (via registered mobile number or approved identifier), verify identity, reactivate the existing profile, cancel the scheduled deletion job, update subscription start/end dates, restore `ACTIVE` status, preserve all previous workout/weight/measurement/photo history, assign new plans if needed, and resume WhatsApp communication after confirming opt-in consent. No duplicate member profile should be created when identity is verified. After permanent deletion is `COMPLETED`, restoration is not guaranteed and a returning individual must be registered as a new member (unless separate legally required records exist).
  - **Actors**: Owner, Authorised Trainer, System.
  - **Expected Outcome**: Returning members within the retention window seamlessly keep their history without duplicate profiles.
  - **Acceptance Criteria**: Reactivating a `PENDING_DELETION` member cancels any queued deletion job, clears scheduled deletion flags, restores `ACTIVE` visibility, and retains 100% of prior history.

- **FR-RET-005 — Deletion Job Failure Handling & Safe Retries** `[CONFIRMED / PROPOSED]`
  - **Description**: If any step of the automatic deletion job (e.g., private object storage API timeout or database lock) fails, the system must **not** falsely mark deletion as `COMPLETED`. It must transition deletion status to `FAILED`, record diagnostic error details, retry safely with idempotent/non-duplicating steps (Redis + BullMQ backoff `PROPOSED`), and surface unresolved failures for administrator review.
  - **Actors**: System (worker), Owner / Authorised Admin.
  - **Expected Outcome**: Partial failures never leave silent orphaned files or corrupt state, and failed deletions are safely retried or escalated.
  - **Acceptance Criteria**: Simulated storage deletion failure marks status `FAILED` (not `COMPLETED`), preserves remaining deletion manifest for safe idempotent retry, and appears in the administrator failure queue.

- **FR-RET-006 — Administrator Deletion-Status Monitoring & Restricted Archive View** `[CONFIRMED]`
  - **Description**: The private management website must provide authorised staff (`PC-030`) with a restricted Archived Members view and Owner/Admin deletion monitoring dashboard displaying membership status, subscription end/discontinuation date, archive date, scheduled deletion date, remaining retention days, deletion status (`NOT_SCHEDULED`, `PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`), and retry controls for failed deletions.
  - **Actors**: Owner, Authorised Trainer (subject to `PC-030`).
  - **Expected Outcome**: Complete operational transparency over upcoming and failed deletions.
  - **Acceptance Criteria**: Archived view displays accurate countdown days remaining and filters `PENDING` / `FAILED` / `EXCEPTION` records cleanly.

- **FR-RET-007 — Advance WhatsApp Deletion Notification** `[PENDING APPROVAL PC-027, PC-028, PC-029]`
  - **Description**: Consider sending an advance WhatsApp notification before permanent deletion informing the discontinued member that their stored personal records will be removed after the configured period unless membership is renewed (e.g., *"नमस्कार! आपल्या जिमची सदस्यता बंद झाल्यामुळे आपली जुनी वैयक्तिक माहिती ठरवलेल्या कालावधीनंतर हटवली जाणार आहे. सदस्यत्व पुन्हा सुरू करायचे असल्यास कृपया जिमशी संपर्क साधा."*). Whether notifications are sent, lead days before deletion, single vs. multiple reminders, and whether members can request an extension remain `PENDING APPROVAL`.
  - **Actors**: System (if approved), Member (receives on WhatsApp).
  - **Expected Outcome**: Clear member communication prior to permanent deletion if approved by the gym owner.
  - **Acceptance Criteria**: Configurable/toggleable feature disabled or gated until owner confirms `PC-027`–`PC-029` and Meta template approval (`PC-012`).

- **FR-RET-008 — Centralised Retention Policy Configuration & Legal Retention Exceptions** `[PROPOSED / PENDING APPROVAL / EXCEPTION]`
  - **Description**: The Gym Owner should manage a centralised retention policy (policy name, retention duration in days, effective date, approval status, last updated date) rather than ad-hoc per-member durations, and must be able to place or manage **Legal Retention Exceptions / Legal Holds** (`EXCEPTION`) on specific records or categories (e.g., applicable financial/accounting records separated from fitness/health data) that must not be purged by the generic retention timer. The system must not invent statutory Indian retention periods or claim a blanket 90-day legal mandate.
  - **Actors**: Owner (or authorised legal/compliance approver per `PC-031`).
  - **Expected Outcome**: Policy-driven governance ensuring legally required records are never wiped prematurely while fitness/health data follows owner-approved retention.
  - **Acceptance Criteria**: Records marked under an active legal hold or separated statutory category are skipped by the automatic deletion worker and logged as `EXCEPTION` until the hold is lifted.

- **FR-RET-009 — Minimal Deletion Audit Record** `[PROPOSED]`
  - **Description**: Upon completing permanent deletion (`COMPLETED`), the system should write a minimal, non-PII deletion audit record (e.g., internal reference/anonymised hash, deletion completion timestamp, policy applied, job ID, and count of purged records/files) without retaining the member's name, mobile number, health notes, or photos.
  - **Actors**: System.
  - **Expected Outcome**: Proof that scheduled deletion occurred without defeating deletion by storing personal data inside the audit log.
  - **Acceptance Criteria**: Post-deletion audit entry confirms deletion occurred while containing zero personal profile, health, contact, or photo data.

---

## 12. Non-Functional Requirements

| ID | Category | Classification | Requirement Description |
|---|---|---|---|
| **NFR-SEC-001** | Security | CONFIRMED / PROPOSED | **Secure Authentication**: Passwords/credentials for Owner and Trainers must be hashed using industry-standard algorithms (e.g., bcrypt/Argon2 `PROPOSED`) and transmitted strictly over HTTPS/TLS. Sessions/tokens must have expiration and secure revocation. |
| **NFR-SEC-002** | Security | CONFIRMED | **Role-Based Access & Website Boundary**: Every website route, API endpoint, and media request must validate authenticated Owner or Trainer identity and role permissions. Gym members have zero website accounts, passwords, or web access. |
| **NFR-SEC-003** | Privacy & Security | CONFIRMED | **Private Photo & Video Storage**: Member progress photographs (including media received via WhatsApp), health records, and private PDF reports must be stored in private cloud object storage and accessed on the website only via short-lived signed URLs or authenticated backend proxies. Public directory listing or unauthenticated URLs are prohibited. |
| **NFR-SEC-004** | Compliance / Ethics | CONFIRMED | **Consent & Medical Disclaimers**: WhatsApp messaging and sensitive health/photo recording require explicit consent flags. Calorie values must be marked as estimates, and the UI/PDFs must avoid diagnostic or medical cure claims. |
| **NFR-SEC-005** | Auditability | PROPOSED | **Audit Trail, Minimal Deletion Logs & PII Scrubbing**: Critical modifications must be logged with user and timestamp. Application logs, caches, and Redis/BullMQ job payloads must avoid retaining sensitive PII indefinitely, and permanent deletion (`FR-RET-009`) must record only minimal non-PII confirmation metadata. |
| **NFR-REL-001** | Reliability | CONFIRMED / PROPOSED | **Database Backup, Retention & Deletion Reconciliation**: Automated scheduled database backups and media storage redundancy must be configured with a defined backup retention period (`PENDING APPROVAL` `PC-032`). Because deleted member records may persist temporarily in prior backup snapshots until snapshots expire, backup restoration procedures must prevent deleted members from being unintentionally restored as active data and must reapply pending/completed deletion reconciliation records post-restore. |
| **NFR-REL-002** | Reliability | CONFIRMED | **External API Resilience**: WhatsApp Business Cloud API outages or rate limits must be caught gracefully, logged with failure reasons, and queued for safe retry without crashing core gym dashboard workflows. |
| **NFR-USE-001** | Usability | CONFIRMED | **Responsive Private Website & Clear WhatsApp UX**: The private management website must work smoothly on desktop and tablet screens (and responsive mobile browsers) used daily by the Owner and Trainers, while member interactions via WhatsApp must use concise, mobile-friendly interactive or structured messages. |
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
11. **Body Metrics & Progress Photos**: Timestamped weight entries (with `Member-WhatsApp` vs. `Trainer-Verified` source), monthly measurements (Weight, Waist, Chest, Arms, Thighs, custom fields), and monthly Front/Side/Back private photo references (storing Member ID, Month, Photo Type, Upload Date, and Trainer Review Status).
12. **Monthly Analyses & PDF Reports**: Monthly compiled stats, draft/edited observations, trainer comments, next-month suggestions, approval status, generated PDF reference.
13. **Two-Way WhatsApp Message Logs & Conversation State**: Recipient/sender member, direction (`Inbound` / `Outbound`), message type, template/payload reference, platform message ID (for duplicate protection), scheduled/sent/received timestamp, delivery/processing status, error code/details, retry count, and active multi-step conversation state.
14. **Subscription Lifecycle, Retention Policy, Deletion Jobs & Legal Exceptions**: Membership status, subscription start/end dates, discontinuation/archive timestamps, approved central retention policy metadata, scheduled deletion dates and job states, reactivation history, legal hold/exception records, and minimal non-PII deletion confirmation logs.

---

## 14. Access and Permission Requirements

**CONFIRMED**:
- **Single Private Website Only**: The website is exclusively for the **Gym Owner** and **Authorised Trainers**.
- Only the **Owner** can create/deactivate Trainer accounts, manage global application settings, and manage WhatsApp Business account settings and credentials.
- **Trainers** can access the private management website only while active; member visibility across all members vs. assigned members is `PENDING` (`PC-003`), and exercise/template editing rights are configurable by the Owner.
- **Explicit Member Website Prohibition**: Gym members **never** receive website accounts, login credentials, dashboards, or personal web pages. Members interact solely via WhatsApp using their registered and verified WhatsApp mobile number (`FR-WA-006`).

---

## 15. WhatsApp Integration Requirements

**CONFIRMED / PENDING (`PC-012`–`PC-016`, `PC-023`, `PC-024`)**:
- Must use the **official WhatsApp Business Cloud API** for **two-way** (outgoing and incoming) communication, with credentials controlled by the Gym Owner and subject to Meta Business verification, template approval, opt-in consent, messaging windows, and applicable charges.
- Must capture explicit member opt-in consent prior to automated dispatch and honour opt-out requests.
- **Outgoing**: Automated scheduled dispatches (daily workout, daily diet, monthly photo reminders) and event/trainer-triggered messages (exercise demos/public links, holiday confirmations, updated workout schedules, monthly summaries/PDF documents or protected attachments).
- **Incoming**: Webhook handling for incoming text, interactive replies (buttons/lists where supported), and member progress photographs; verified WhatsApp number matching (`FR-WA-006`); multi-step validation and clarification prompts (`FR-WA-007`); idempotent duplicate message protection (`FR-WA-005`); and private storage for received member media (`NFR-SEC-003`).
- Must enforce gym/member time zone alignment, maintain complete incoming and outgoing message history, log delivery failures, support safe retries, and surface all validated member submissions to trainers on the private website (`FR-WA-008`).
- Platform constraints—such as interactive button/list limits, 24-hour customer service window vs. approved template rules, and media file size limits—are documented as implementation dependencies (`FR-WA-009`).

---

## 16. Photo and Video Management Requirements

**CONFIRMED / PENDING (`PC-005`)**:
- **Exercise Demonstration Media**: Stored once centrally and reused across templates, custom plans, beginner programmes, and WhatsApp demonstrations (sent as WhatsApp media or public demonstration links per `PC-015`—never via a member website login). Content source is `PENDING` (`PC-005`).
- **Member Progress Photographs**: Strictly private (Front, Side, Back per month). Submitted by members directly via WhatsApp (or uploaded manually by trainers on the website), ingested into private cloud object storage with no public URLs, associated with Member ID, Month, Photo Type, Upload Date, and Review Status, and viewable/comparable exclusively by the Owner and Authorised Trainers on the private website (plus included in approved monthly PDF reports delivered via WhatsApp). Historical monthly sets are never overwritten.

---

## 17. Privacy, Data Retention, Backups & External Service Limitations

**CONFIRMED / PROPOSED / EXCEPTION**:
- Member photographs, body measurements, and health records are classified as **Sensitive Personal Data**.
- Explicit consent must be recorded for WhatsApp communication and health/photo tracking.
- Access to automated WhatsApp dispatches and active incoming submission processing is immediately halted upon subscription discontinuation (`FR-RET-001`), while trainer website access is revocable via trainer deactivation.
- No personal progress photograph may ever be published publicly, exposed on an unauthenticated URL, or sent to other members.
- The system must include clear non-medical disclaimers on health notes, diet plans, and calorie estimates, ensuring no automated medical diagnosis or treatment claims are made.
- **Comprehensive Permanent Deletion Scope (`FR-RET-002`, `FR-RET-003`)**: When retention expires, permanent deletion covers PostgreSQL member records, private cloud progress photographs, member-uploaded videos, generated member PDFs, stored WhatsApp media attachments, application caches, Redis/BullMQ job payloads, and PII-containing application logs (via log rotation/scrubbing). Shared gym exercise library photos/videos and templates are strictly preserved.
- **Backup Snapshots & Deletion Reconciliation (`NFR-REL-001`)**: Deleted member data may remain temporarily inside existing encrypted backup snapshots until those snapshots expire according to the approved backup retention window (`PC-032`). Restoration runbooks must maintain a minimal deletion reconciliation registry (non-PII member UUID/tombstone) so restored backups never resurrect deleted members as active records and immediately re-purge deleted data.
- **External WhatsApp / Meta Platform Limitations (`CONFIRMED` Constraint)**: Deletion from the gym's PostgreSQL database and private cloud storage **does not** automatically delete messages, photographs, or PDFs already delivered to a member's personal WhatsApp device or copies retained independently by Meta/WhatsApp under Meta's platform policies.
- **Legal & Regulatory Review (`EXCEPTION`)**: The proposed 90-day retention period is **not** presented as a mandatory statutory duration under Indian law. Financial/accounting records (if any are ever managed, `PC-033`) and records under an authorised legal hold must be separated from fitness/health data and reviewed/approved by the gym owner against applicable data protection and record-keeping laws.

---

## 18. Performance and Reliability Requirements

- **CONFIRMED**: Suitable for daily, responsive usage by the Owner and Trainers on the private website and timely two-way WhatsApp message processing for members.
- **PROPOSED**: Image compression/optimisation for website thumbnails, asynchronous queue processing for incoming WhatsApp media ingestion and outbound scheduled batches, and idempotent webhook handling.
- **PENDING (`PC-001`, `PC-002`, `PC-021`)**: Concrete concurrent user targets, total storage quotas for videos/photos, uptime SLA, and backup retention policies are pending owner confirmation on gym scale and hosting budget.

---

## 19. Reporting Requirements

**CONFIRMED**:
- **On-Screen Website Dashboards & Graphs (Owner & Trainers Only)**: Weight progress graph, measurement comparison views, attendance/consistency breakdowns, exercise-wise strength progression history, workout completion percentage views, and incoming WhatsApp submission summaries.
- **Monthly PDF Progress Report**: Downloadable by Owner/Trainers on the website and delivered directly to the member via WhatsApp (as a document or appropriately protected attachment) only after trainer approval. Contains all 12 required sections (Section 11.10, `FR-REP-004`), distinguishes recorded factual measurements from trainer observations, and marks calorie metrics as estimates.

---

## 20. Assumptions

**PROPOSED**:
1. **A-001**: The gym owner or authorised gym staff will supply or approve all workout templates, 15-day beginner routines, diet plans, and exercise safety instructions (`PC-006`, `PC-007`). Software developers are not responsible for authoring medically or professionally validated nutrition or training programmes.
2. **A-002**: The gym has (or will obtain) an active Meta Business / WhatsApp Business Platform account, dedicated business phone number, and payment method for official WhatsApp Cloud API charges (`PC-012`), controlled by the Gym Owner.
3. **A-003**: Trainers and the Owner have access to smartphones, tablets, or computers with reliable internet connectivity during gym operating hours to operate the private management website.
4. **A-004**: Members have active WhatsApp accounts on smartphones capable of receiving messages/PDFs and sending text replies and progress photographs.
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
1. **Owner Sign-Off on Pending Clarifications (`PC-001`–`PC-024`)**: Required before finalising database schema, two-way WhatsApp conversation flows, and dashboard UI screens.
2. **Exercise Demonstration Media (`PC-005`)**: Availability of exercise photos and videos directly affects Exercise Library completion and testing.
3. **Workout & Diet Content (`PC-006`, `PC-007`, `PC-008`)**: Gym-approved templates (including 6 diet combinations and 15-day beginner schedule) are needed to populate seed templates.
4. **WhatsApp Business Account & Template Approvals (`PC-012`, `PC-013`)**: Meta verification, webhook setup, and template approval timelines are external to the development team and directly affect two-way WhatsApp testing.
5. **Hosting & Cloud Storage Provisioning**: Client/project decision on VPS/cloud hosting and private object storage credentials.

---

## 23. Acceptance Criteria

The Step 1 Requirements and resulting application will be evaluated against the following high-level acceptance criteria (`CONFIRMED` / `PROPOSED`):
1. **Single Private Website & Zero Member Web Access Verified**: Only the Owner and active Authorised Trainers can log in to the website; no member login, website account, or member web interface exists anywhere in the system.
2. **Two-Way WhatsApp Integration Verified**: Outgoing daily workouts, diets, schedules, holiday confirmations, photo reminders, and monthly PDF reports deliver cleanly, and incoming WhatsApp text, interactive replies, and progress photographs resolve to the verified registered member, validate inputs (asking for clarification when invalid/incomplete), prevent duplicate processing, and surface accurately to trainers on the website.
3. **Complete Member Lifecycle**: Members can be registered with all required fields, assigned goals/plans, deactivated without data loss, and transitioned smoothly across goals and out of the 15-day beginner programme.
4. **Template Integrity Preserved**: Customising a member's workout or diet plan never modifies shared templates and preserves historical plan versions.
5. **Human-in-the-Loop Approvals**: Holiday schedule adjustments, strength progression recommendations, and monthly reports all require explicit trainer approval on the website before taking effect or being sent via WhatsApp.
6. **Accurate Tracking & Non-Assumption**: Delivering/reading a WhatsApp workout never auto-marks sets complete; planned rest days are never counted as absences; calories are clearly marked as estimates; weight entries distinguish `Member-WhatsApp` vs. `Trainer-Verified` sources; incoming monthly photos preserve history and support trainer classification review.
7. **Monthly Analysis & PDF Accuracy**: End-of-month analysis accurately aggregates all 6 dimensions, supports editable observations (including Marathi UTF-8 text), and exports a complete 12-section PDF delivered directly via WhatsApp.
8. **WhatsApp Compliance & Auditability**: Messages send only to consented active members without duplicates, with complete incoming/outgoing history and working retry for failed outbound messages.
9. **Member Retention, Reactivation & Permanent Deletion Verified**: Discontinuing a member stops daily WhatsApp automation immediately and moves the member to restricted archive (`PENDING_DELETION`); reactivation before deletion cancels scheduled deletion and preserves history without duplicate profiles; expired retention triggers scheduled deletion across PostgreSQL and private cloud storage without deleting shared exercise media; deletion failures retry safely; legal holds prevent deletion; and minimal non-PII deletion logs + backup reconciliation rules are verified.

---

## 24. Pending Clarifications

All unresolved business, operational, and policy questions are logged below, alongside items resolved by the owner's final access architecture clarification. **No answers have been assumed or invented.**

| Clarification ID | Question / Open Item | Why It Matters | Impacted Requirements | Status |
|---|---|---|---|---|
| **PC-001** | What is the current and expected number of active gym members? | Determines database sizing, cloud storage capacity, WhatsApp messaging tier/cost, and server sizing. | `NFR-PER-001` | PENDING |
| **PC-002** | How many trainers will use the private website concurrently? | Impacts concurrent session handling and trainer assignment UI design. | `FR-AUTH-004`, `NFR-PER-001` | PENDING |
| **PC-003** | Should trainers be able to view all gym members or only members specifically assigned to them? | Directly controls RBAC query filtering, dashboard visibility, and holiday/progression/photo review queues. | `FR-AUTH-002`, `FR-MEM-002`, `FR-ATT-003` | PENDING |
| **PC-004** | Does the gym operate a single branch or multiple branches? | Multi-branch operations require branch-level data isolation, branch settings, and trainer scoping. | `FR-SET-001`, Scope | PENDING |
| **PC-005** | Who will provide and own the exercise demonstration photographs and videos? | Affects project timeline, storage format/size planning, copyright compliance, and seeding effort. | `FR-EXL-001`, `FR-EXL-002` | PENDING |
| **PC-006** | Who will supply and approve the standard goal-based workout templates? | Developers require gym-approved templates to populate and validate the workout module. | `FR-WRK-001` | PENDING |
| **PC-007** | Who will supply and approve the Vegetarian and Non-Vegetarian diet templates? | Developers are not responsible for authoring diet content; approved content is required before testing. | `FR-DIET-001`, `FR-DIET-002` | PENDING |
| **PC-008** | Should the 15-day beginner programme be a single common plan for all beginners, or have separate versions per fitness goal? | Determines data model structure and assignment workflow for new beginner members. | `FR-WRK-005`, `FR-WRK-006` | PENDING |
| **PC-009** | *(Resolved by Final Access Clarification)* Previously asked how members authenticate on a website. **Final Owner Decision**: Members never access the website; they are identified solely via their registered WhatsApp number. | Eliminates member web authentication and confirms WhatsApp number matching. | `FR-AUTH-003`, `FR-WA-006` | **RESOLVED** |
| **PC-010** | Beyond holiday requests and strength progression, which WhatsApp-submitted member updates (e.g., weight edits or workout log corrections) require trainer approval before finalisation? | Defines trainer review queues and automated vs. trainer-verified flags on the website. | `FR-ATT-003`, `FR-STR-003`, `FR-WGT-001` | PENDING |
| **PC-011** | *(Resolved by Final Access Clarification)* Previously asked if members download monthly PDF reports from a website. **Final Owner Decision**: Members do not access the website; approved PDFs are delivered directly via WhatsApp (`FR-REP-005`). | Confirms direct WhatsApp document/attachment delivery with zero website access. | `FR-REP-004`, `FR-REP-005` | **RESOLVED** |
| **PC-012** | Is the gym's official WhatsApp Business Account (WABA) and Meta Business verification already set up? | Meta verification, webhook approval, and template approvals often take days/weeks and can block two-way WhatsApp testing/launch. | `FR-WA-001`, `FR-WA-005` | PENDING |
| **PC-013** | In which language(s) should WhatsApp messages, interactive prompts, and monthly observations be sent (English, Marathi, Hindi, or mixed)? | Determines WhatsApp template registration, conversational parsing rules, and PDF font embedding requirements. | `FR-WA-001`, `FR-WA-007`, `FR-REP-002`, `NFR-USE-002` | PENDING |
| **PC-014** | What is the preferred sending frequency and time of day for daily workout and diet WhatsApp messages? | Governs scheduler cron windows, time zone logic, and member notification experience. | `FR-WA-003` | PENDING |
| **PC-015** | Should exercise demonstration videos be sent directly via WhatsApp media or as public/external demonstration video links (never member website links)? | Direct video files have WhatsApp size limits and higher messaging/bandwidth costs than public demonstration links. | `FR-WA-002`, `FR-EXL-002` | PENDING |
| **PC-016** | Should monthly reports be delivered via WhatsApp as direct PDF document attachments or as appropriately password-protected PDF attachments? | Impacts PDF generation options (e.g., optional PDF password protection) and WhatsApp document size compliance. | `FR-WA-002`, `FR-REP-005` | PENDING |
| **PC-017** | Does the gym want membership fee or payment management included in a future phase? | Clarifies roadmap boundaries and whether basic membership metadata should be prepared later. | Out of Scope | PENDING |
| **PC-018** | Are membership expiry reminders required in the system? | Requires membership end-date/renewal tracking if approved as a scope addition. | Out of Scope | PENDING |
| **PC-019** | Will a qualified nutrition professional review and approve the gym's diet templates? | Clarifies professional oversight and disclaimer wording on diet plans. | `FR-DIET-001`, `NFR-SEC-004` | PENDING |
| **PC-020** | Is integration with any wearable or external fitness device expected in the future? | Confirms whether external device APIs remain excluded or need future architectural consideration. | Out of Scope | PENDING |
| **PC-021** | What are the acceptable response-time expectations, backup retention period, and hosting budget? | Defines concrete SLA targets (`NFR-PER-001`, `NFR-REL-001`) and VPS/cloud tier selection. | `NFR-PER-001`, `NFR-REL-001` | PENDING |
| **PC-022** | Which calorie estimation reference (e.g., standard MET values) and gym-specific body measurements should be configured? | Finalises `FR-LOG-005` estimation formula constants and `FR-PRO-003` default measurement fields. | `FR-LOG-005`, `FR-PRO-003` | PENDING |
| **PC-023** | For two-way WhatsApp workout logging and weight/holiday replies, does the owner prefer WhatsApp interactive buttons/lists (subject to Meta limits), structured text commands, or guided multi-step replies? | Directly shapes incoming parser logic, conversation state design, and Meta API feature requirements. | `FR-WA-007`, `FR-LOG-002`, `FR-LOG-003` | PENDING |
| **PC-024** | How should the system respond when an unrecognised or unregistered phone number messages the gym's WhatsApp Business number? | Ensures unknown inquiries do not trigger errors or leak member workflows while maintaining polite gym communication. | `FR-WA-006` | PENDING APPROVAL |
| **PC-025** | What is the final approved member data retention period after discontinuation? *(Proposed default: **90 days**; NOT a confirmed policy or statutory claim.)* | Governs central retention policy configuration and `deletion_scheduled_at` calculations. | `FR-RET-002`, `FR-RET-008` | **PENDING APPROVAL** |
| **PC-026** | Should the retention countdown start from the subscription expiry date (`subscription_end_date`) or the formal discontinuation/cancellation date (`discontinued_at`)? | Determines exact start anchor for calculating `deletion_scheduled_at`. | `FR-RET-001`, `FR-RET-002` | **PENDING APPROVAL** |
| **PC-027** | Should discontinued members receive an advance WhatsApp notification before permanent deletion? | Determines whether `FR-RET-007` outbound template dispatch is enabled and requires Meta template approval. | `FR-RET-007` | **PENDING APPROVAL** |
| **PC-028** | If advance deletion notifications are enabled, how many days before scheduled deletion should the notice be sent, and should it be sent once or multiple times? | Governs BullMQ notification scheduling and Meta template messaging frequency. | `FR-RET-007` | **PENDING APPROVAL** |
| **PC-029** | Should a member be allowed to request a retention extension (or should reactivation be the only way to stop deletion)? | Impacts WhatsApp reply options and trainer approval flows during the archive period. | `FR-RET-007`, `FR-RET-004` | **PENDING APPROVAL** |
| **PC-030** | Which website users (Gym Owner only, or both Owner and Authorised Trainers) may view archived members (`PENDING_DELETION`) during the retention period? | Controls RBAC access to archived member profiles, photos, and reports. | `FR-RET-006`, `FR-AUTH-002` | **PENDING APPROVAL** |
| **PC-031** | Who has authority to place, review, and lift a Legal Retention Exception / Legal Hold (`EXCEPTION`)? | Prevents premature deletion while restricting override authority to authorised roles (e.g., Owner only). | `FR-RET-008` | **PENDING APPROVAL** |
| **PC-032** | What is the final approved backup snapshot retention duration (e.g., 14/30/90 days) for PostgreSQL and private object storage? | Defines how long deleted member data may persist in encrypted backup snapshots before natural expiry and reconciliation. | `NFR-REL-001`, `FR-RET-002` | **PENDING APPROVAL** |
| **PC-033** | Are any non-fitness financial or accounting records managed by this application, or remain strictly external (`PC-017`)? | Ensures statutory financial records (if ever included) are separated from fitness/health deletion rules (`EXCEPTION`). | `FR-RET-008`, Scope | **PENDING APPROVAL** |

---

## 25. Document Approval

| Role | Name | Signature / Approval Status | Date |
|---|---|---|---|
| **Gym Owner (Client)** | *Pending Client Review* | Draft – Pending Client Approval | — |
| **Lead Trainer Representative** | *Optional Client Reviewer* | Pending | — |
| **Developer 1 (Project Team)** | *Project Team* | Submitted for Review | 2026-12-23 |
| **Developer 2 (Project Team)** | *Project Team* | Submitted for Review | 2026-12-23 |
