# 02. Feature Catalogue — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Feature Catalogue — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-FEAT-002 |
| **Version** | 1.2 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Reference Document** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial 29-module feature catalogue aligned with Step 1 SRS requirements. |
| 1.1 | 2026-12-23 | Project Team (BA/PM) | Architecture correction: removed Member Personal Page and all member website access; replaced `MOD-15` with `WhatsApp-Based Member Interaction`; added data-entry source tagging across all modules. |
| 1.2 | 2026-12-23 | Project Team (BA/PM) | Added Module 30 (`Member Subscription Lifecycle and Data Retention`) covering subscription discontinuation, restricted archiving, reactivation, legal exceptions, proposed 90-day retention (`PENDING APPROVAL`), and automatic deletion. |

---

## 2. Classification & Data Distinction Guide

### 2.1 Requirement Status Labels
- **CONFIRMED**: Explicitly requested by the gym owner.
- **PROPOSED**: Suggested architectural, UX, or planning approach; requires owner review.
- **PENDING APPROVAL** (`PENDING`): Depends on unresolved client decisions (`PC-001`–`PC-033` in [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md)).
- **EXCEPTION**: Requires separate legal, regulatory, or business review (e.g., statutory retention or legal holds).
- **OUT OF SCOPE**: Excluded from current agreed scope unless separately approved.

### 2.2 Core Data Ownership & Entry-Source Distinctions

To prevent accidental data corruption or unauthorised changes, every module strictly honours five structural lifecycle boundaries and explicitly tracks **who enters or generates the data** (**Entered by Owner**, **Entered by Trainer**, **Submitted by Member through WhatsApp**, or **Generated Automatically by the System**):

| Data Category | Definition & Immutability Rule | Examples |
|---|---|---|
| **Common Templates** | Reusable gym-wide master workout, beginner, and diet blueprints (Entered by Owner / permitted Trainers on website). Never altered when a member's individual plan is edited. | Goal-based workout templates (`MOD-07`), 15-day beginner master plan(s) (`MOD-08`), Veg/Non-Veg diet templates (`MOD-09`, `MOD-10`). |
| **Member-Specific Plans** | Individualised active plan instances assigned to a single member (Entered by Owner / Trainer on website). Customising these affects only that member. | Assigned daily workouts (`MOD-11`), individualised meal plans (`MOD-11`), shifted schedules (`MOD-14`). |
| **Historical Records** | Immutable/archived snapshots of prior plans, goals, attendance, logs, weights, measurements, photos, and reports. Never overwritten when current plans or goals change. | Past workout/diet versions, historical Bench Press logs, prior month photos, past goal periods. |
| **Trainer-Approved Changes** | System-generated or WhatsApp-submitted proposals that remain in `Pending` state until an authorised Trainer (or Owner) explicitly approves them on the private website. | Holiday schedule adjustments (`MOD-14`), strength progression updates (`MOD-18`), photo classifications (`MOD-22`), final monthly observations/PDF dispatch (`MOD-24`, `MOD-25`). |
| **Member-Submitted Information (WhatsApp Only)** | Self-reported inputs submitted exclusively via WhatsApp (`MOD-15`), validated and clearly tagged as `Member-WhatsApp` so trainers can review and distinguish them from trainer-entered website records. | Set completion reports, actual lifted weights/reps, member-submitted body weight (`MOD-20`), holiday requests (`MOD-13`), monthly progress photos (`MOD-22`). |

---

## 3. Proposed Initial Release Grouping (For Planning Only)

**PROPOSED**: The following release grouping is proposed by the development team to organise build and testing priorities. *Note: This is a planning proposal only and does not represent client approval for phased delivery.*

| Release Phase | Included Modules | Planning Rationale |
|---|---|---|
| **Core Website Release** (`PROPOSED`) | `MOD-01`–`MOD-14`, `MOD-16`–`MOD-25`, `MOD-27`, `MOD-29`, `MOD-30` | Delivers the single private management website for Owner and Trainers: authentication/RBAC, member profiles, health info, exercise library & media, templates, 15-day beginner programme, plan customisation, attendance, holiday & progression review/approval UIs, weight/measurement/photo archives, monthly analysis, PDF generation, trainer submission queues, and member lifecycle/archival/retention management. |
| **Two-Way WhatsApp Release** (`PROPOSED`) | `MOD-15`, `MOD-26`, `MOD-28` | Delivers the exclusive WhatsApp member channel: outgoing daily workouts/diets/schedules/PDFs and incoming webhook processing, member identification, interactive/conversational validation, media ingestion, incoming/outgoing message history, and retry handling. *(Because members do not use the website, full production operation requires both components.)* |

---

## 4. Module Summary Index

| Module ID | Module Name | Primary Classification | Proposed Release |
|---|---|---|---|
| **MOD-01** | Authentication and User Management | CONFIRMED (Owner & Trainer website only; no member accounts) | Core Website Release |
| **MOD-02** | Dashboard | CONFIRMED / PROPOSED Layout | Core Website Release |
| **MOD-03** | Member Registration and Management | CONFIRMED | Core Website Release |
| **MOD-04** | Fitness Goal Management | CONFIRMED | Core Website Release |
| **MOD-05** | Exercise Library | CONFIRMED | Core Website Release |
| **MOD-06** | Exercise Photograph and Video Management | CONFIRMED / Source PENDING (`PC-005`) | Core Website Release |
| **MOD-07** | Goal-Based Workout Templates | CONFIRMED | Core Website Release |
| **MOD-08** | 15-Day Beginner Programme | CONFIRMED / Variant PENDING (`PC-008`) | Core Website Release |
| **MOD-09** | Diet Template Management | CONFIRMED | Core Website Release |
| **MOD-10** | Vegetarian and Non-Vegetarian Diet Plans | CONFIRMED | Core Website Release |
| **MOD-11** | Trainer Plan Customisation | CONFIRMED | Core Website Release |
| **MOD-12** | Attendance Management | CONFIRMED | Core Website Release |
| **MOD-13** | Member Holiday Requests | CONFIRMED | Core Website Release |
| **MOD-14** | Workout Schedule Adjustment | CONFIRMED | Core Website Release |
| **MOD-15** | WhatsApp-Based Member Interaction | CONFIRMED | Two-Way WhatsApp Release |
| **MOD-16** | Daily Workout Checklist | CONFIRMED | Core Website Release |
| **MOD-17** | Exercise Set and Repetition Tracking | CONFIRMED | Core Website Release |
| **MOD-18** | Strength Progression | CONFIRMED | Core Website Release |
| **MOD-19** | Estimated Calorie Tracking | CONFIRMED | Core Website Release |
| **MOD-20** | Member Weight Tracking | CONFIRMED | Core Website Release |
| **MOD-21** | Monthly Body Measurements | CONFIRMED | Core Website Release |
| **MOD-22** | Monthly Progress Photographs | CONFIRMED | Core Website Release |
| **MOD-23** | Previous and Current Photo Comparison | CONFIRMED | Core Website Release |
| **MOD-24** | Monthly Performance Analysis | CONFIRMED | Core Website Release |
| **MOD-25** | PDF Progress Reports | CONFIRMED | Core Website Release |
| **MOD-26** | WhatsApp Automation | CONFIRMED | Two-Way WhatsApp Release |
| **MOD-27** | Health Information Management | CONFIRMED | Core Website Release |
| **MOD-28** | Notifications and Message History | CONFIRMED | Two-Way WhatsApp Release |
| **MOD-29** | Settings and Access Management | CONFIRMED | Core Website Release |
| **MOD-30** | Member Subscription Lifecycle and Data Retention | CONFIRMED (Lifecycle) / 90-Day Default `PROPOSED / PENDING APPROVAL` | Core Website Release (with BullMQ Deletion Worker) |

---

## 5. Detailed Module Specifications

### Module 1: Authentication and User Management (`MOD-01`)
- **Classification**: `CONFIRMED` (Owner & Trainer website access only; zero member website accounts).
- **Data Entry & Generation Source**: **Entered by Owner** (trainer accounts & permissions); **Generated automatically by the system** (sessions & WhatsApp sender identification).
- **Purpose**: Securely authenticate **only** the Gym Owner and Authorised Trainers on the private management website, manage trainer accounts, and enforce that gym members never receive website accounts or logins.
- **Users Involved**: Owner, Trainer (Members are **not** website users; verified only by WhatsApp mobile number in `MOD-15`).
- **Main Features**:
  - Owner and Trainer login on the private management website (`PROPOSED` username/email + password).
  - Trainer account creation, editing, role permission assignment, and activation/deactivation by Owner.
  - Strict server-side RBAC ensuring no member login routes or member website accounts exist.
  - Session management, logout, and password reset/credential rotation (`PROPOSED`).
- **Detailed Operations**: Validate Owner/Trainer credentials; issue role-scoped session token; block inactive trainers immediately; match incoming WhatsApp numbers to active member records (`MOD-15`) without issuing website sessions.
- **Inputs Required**: Owner/Trainer login identifier and password; trainer account details (name, contact, permission flags, status).
- **Expected Outputs**: Authenticated website session scoped strictly to `Owner` or `Trainer`; error feedback on failed login; updated trainer account list.
- **Related Modules**: `MOD-02`, `MOD-03`, `MOD-15`, `MOD-29`.
- **Important Business Rules**:
  - Gym members must **never** receive website login credentials, passwords, or website accounts.
  - Deactivating a trainer revokes website access immediately; deactivating a member halts WhatsApp workflows without deleting historical records.
- **Functional Requirement IDs**: `FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-003`, `FR-AUTH-004`, `FR-AUTH-005`.

---

### Module 2: Dashboard (`MOD-02`)
- **Classification**: `CONFIRMED` (Operational summary views); `PROPOSED` (Specific widget layout).
- **Data Entry & Generation Source**: **Generated automatically by the system** from records **Entered by Owner/Trainer** and **Submitted by Member through WhatsApp**.
- **Purpose**: Provide the Owner and Authorised Trainers with a private, daily operational command centre for gym-floor management and incoming WhatsApp submission review.
- **Users Involved**: Owner, Trainer.
- **Main Features**:
  - Active/inactive member summary and today's attendance overview (`PROPOSED`).
  - Pending action queues: member WhatsApp holiday requests awaiting review, schedule adjustments pending approval, strength progression suggestions awaiting approval, incoming WhatsApp workout/weight/photo submissions awaiting trainer review, and draft monthly reports.
  - Quick links to member search, daily attendance marking, and WhatsApp delivery/incoming message alerts (`PROPOSED`).
- **Detailed Operations**: Aggregate daily counts scoped to trainer visibility (`PC-003` pending); surface actionable items and WhatsApp submissions requiring trainer review/decision.
- **Inputs Required**: Logged-in Owner/Trainer role and visibility scope, current date/time zone.
- **Expected Outputs**: Real-time summary cards, pending approval/review queues, and direct navigation links to member records.
- **Related Modules**: `MOD-01`, `MOD-03`, `MOD-12`, `MOD-13`, `MOD-14`, `MOD-15`, `MOD-18`, `MOD-22`, `MOD-24`, `MOD-28`.
- **Important Business Rules**:
  - Dashboard data must respect trainer member-visibility permissions (`PC-003`).
  - Members cannot access this module under any circumstance.
- **Functional Requirement IDs**: `FR-AUTH-002`, `FR-ATT-003`, `FR-STR-003`, `FR-REP-003`, `FR-WA-008`.

---

### Module 3: Member Registration and Management (`MOD-03`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Owner** or **Entered by Trainer** on the private website (initial profile, edits, status).
- **Purpose**: Maintain complete member profiles, onboarding data, verified WhatsApp numbers, and historical lifecycles from registration through ongoing training or deactivation.
- **Users Involved**: Owner, Trainer (Members have no website profile view).
- **Main Features**:
  - Comprehensive member onboarding form on the private website (full name, verified WhatsApp mobile number, joining date, age/DOB, height, initial weight, fitness goal, fitness level, food preference, health info, allergies/dietary restrictions, initial measurements, initial photos, WhatsApp consent/preferences).
  - Member search, filtering (status, goal, beginner vs. regular), and unified profile view with incoming WhatsApp submission history.
  - Profile editing and Active/Inactive status toggling.
- **Detailed Operations**: Validate and save new member record; register mobile number for WhatsApp matching; create baseline weight/measurement/photo entries; update editable fields while preserving historical snapshots; deactivate/reactivate member.
- **Inputs Required**: Member personal, physical, goal, dietary, health, consent, and baseline media/measurement inputs.
- **Expected Outputs**: Unique Member ID, unified private website member profile page with historical tabs, updated search directory.
- **Related Modules**: `MOD-01`, `MOD-04`, `MOD-08`, `MOD-15`, `MOD-20`, `MOD-21`, `MOD-22`, `MOD-27`.
- **Important Business Rules**:
  - **Historical Records**: Deactivating or editing a member must never erase historical workouts, diets, logs, weights, measurements, or photos.
  - WhatsApp consent and valid WhatsApp mobile number must be recorded prior to automated two-way messaging.
- **Functional Requirement IDs**: `FR-MEM-001`, `FR-MEM-002`, `FR-MEM-003`, `FR-MEM-004`, `FR-MEM-006`.

---

### Module 4: Fitness Goal Management (`MOD-04`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Owner** or **Entered by Trainer** on the private website.
- **Purpose**: Track each member's current and historical fitness goal across Muscle Gain, Fat Loss, and Weight Gain, ensuring goal transitions preserve full history.
- **Users Involved**: Owner, Trainer.
- **Main Features**:
  - Fixed support for three primary goals: `Muscle Gain`, `Fat Loss`, `Weight Gain`.
  - Goal change workflow with effective date and trainer notes (`PROPOSED`).
  - Goal history timeline per member.
- **Detailed Operations**: Assign initial goal at registration; record a goal transition event when changed; archive previous goal period and prompt trainer to review/assign updated workout and diet plans.
- **Inputs Required**: Member ID, selected fitness goal, effective date, optional reason/note.
- **Expected Outputs**: Updated active fitness goal badge on profile, chronological goal history log.
- **Related Modules**: `MOD-03`, `MOD-07`, `MOD-09`, `MOD-10`, `MOD-11`, `MOD-24`.
- **Important Business Rules**:
  - **Historical Records**: Changing a member's goal must never delete or alter historical workout logs, diet plans, weight readings, or monthly reports recorded under the previous goal.
- **Functional Requirement IDs**: `FR-MEM-004`, `FR-MEM-005`.

---

### Module 5: Exercise Library (`MOD-05`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Owner** or **Entered by Trainer** (subject to owner permissions) on the private website.
- **Purpose**: Maintain a central, reusable repository of gym exercises with instructions and safety guidance for consistent workout building and WhatsApp exercise guidance.
- **Users Involved**: Owner, Trainer (manage on website); Member (receives assigned instructions/media via WhatsApp `MOD-15`).
- **Main Features**:
  - Exercise catalogue supporting categories: Chest, Back, Shoulders, Biceps, Triceps, Legs, Core, Cardio, Full Body.
  - Detailed fields: exercise name, category, target muscle, instructions, difficulty level, safety guidance, linked demonstration photo and video.
  - Search and filter by category, target muscle, and difficulty level (`PROPOSED`).
- **Detailed Operations**: Create/edit exercise entries; link media from `MOD-06`; reference exercises into templates (`MOD-07`, `MOD-08`), individual custom plans (`MOD-11`), and outgoing WhatsApp workout messages (`MOD-15`, `MOD-26`).
- **Inputs Required**: Exercise metadata, category, target muscle, step-by-step instructions, difficulty level, safety notes, media assets.
- **Expected Outputs**: Searchable exercise library; reusable exercise IDs referenced across plans and WhatsApp messages.
- **Related Modules**: `MOD-06`, `MOD-07`, `MOD-08`, `MOD-11`, `MOD-15`, `MOD-26`.
- **Important Business Rules**:
  - **Common Templates / Central Assets**: Exercises are shared assets; removing an exercise from an individual member plan never removes it from the central library.
- **Functional Requirement IDs**: `FR-EXL-001`, `FR-EXL-002`, `FR-EXL-003`.

---

### Module 6: Exercise Photograph and Video Management (`MOD-06`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-005` media provider, `PC-015` WhatsApp media vs. public link).
- **Data Entry & Generation Source**: **Entered by Owner** or **Entered by Trainer** on the private website.
- **Purpose**: Store, organise, and serve reusable exercise demonstration photographs and videos efficiently for website previews and WhatsApp member delivery without duplicate per-member uploads.
- **Users Involved**: Owner, Trainer (upload/manage on website); Member (receives demonstrations via WhatsApp or public demonstration link per `PC-015`).
- **Main Features**:
  - Central media upload/linking for demonstration photos and videos tied to exercises in `MOD-05`.
  - Reusable media assets across templates, trainer views, and WhatsApp demonstrations.
  - Media preview and format/size validation (`PROPOSED`).
- **Detailed Operations**: Upload image/video to cloud storage (or attach public demonstration link); attach asset ID to exercise record; deliver media or public demo link inside WhatsApp workout messages (`MOD-15`, `MOD-26`).
- **Inputs Required**: Image file (e.g., JPEG/PNG/WebP `PROPOSED`) or video file/public link, associated Exercise ID.
- **Expected Outputs**: Stored media object, website preview thumbnail, WhatsApp-compatible media payload or public demonstration link (never a member website login link).
- **Related Modules**: `MOD-05`, `MOD-07`, `MOD-08`, `MOD-15`, `MOD-26`.
- **Important Business Rules**:
  - Demonstration media must be stored once and reused across all plans and WhatsApp dispatches.
  - Content ownership/source must be confirmed (`PC-005`).
- **Functional Requirement IDs**: `FR-EXL-002`, `FR-WA-002`.

---

### Module 7: Goal-Based Workout Templates (`MOD-07`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-006` template content supplier).
- **Data Entry & Generation Source**: **Entered by Owner** or **Entered by Trainer** (per permissions) on the private website.
- **Purpose**: Provide reusable, gym-standard workout plan blueprints tailored to each fitness goal and fitness level.
- **Users Involved**: Owner, Trainer (website only).
- **Main Features**:
  - Multiple templates per fitness goal (`Muscle Gain`, `Fat Loss`, `Weight Gain`) and fitness level (e.g., Beginner, Intermediate, Advanced `PROPOSED` labels).
  - Day-wise exercise structure specifying: workout day, exercise (from `MOD-05`), target muscle group, sets, repetitions, recommended weight (where applicable), exercise duration (where applicable), rest interval, instructions, demonstration photo/video, safety instructions.
  - Template duplication/cloning (`PROPOSED`) for rapid template authoring.
- **Detailed Operations**: Create/edit/archive workout templates on website; select template during member onboarding or plan renewal.
- **Inputs Required**: Template name, fitness goal, fitness level, workout days, exercise entries and parameters.
- **Expected Outputs**: Saved common workout template ready for assignment.
- **Related Modules**: `MOD-04`, `MOD-05`, `MOD-06`, `MOD-11`.
- **Important Business Rules**:
  - **Common Templates**: Common workout templates must remain completely unaffected when a trainer customises an assigned plan for an individual member.
  - Members cannot access templates on any website.
- **Functional Requirement IDs**: `FR-WRK-001`, `FR-WRK-002`, `FR-WRK-003`.

---

### Module 8: 15-Day Beginner Programme (`MOD-08`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-008` single common vs. goal-specific beginner templates).
- **Data Entry & Generation Source**: **Entered by Owner / Trainer** (template & assignment on website); **Submitted by Member through WhatsApp** (daily workout completion & feedback via `MOD-15`).
- **Purpose**: Provide a dedicated 15-day onboarding programme separate from regular workout programmes to safely introduce newly registered beginners to foundational exercises and rest pacing via WhatsApp.
- **Users Involved**: Owner, Trainer (manage on website); Beginner Member (receives daily workouts & reports completion via WhatsApp).
- **Main Features**:
  - Day-wise structured schedule spanning Day 1 through Day 15, including built-in rest days and gradual progression of basic exercises.
  - Full exercise details, demonstration photos/videos, instructions, and safety guidance sent via WhatsApp.
  - Individual customisation of the 15-day schedule by trainers on the website for specific beginners.
  - Completion tracking and transition workflow to assign a regular goal-based workout plan after Day 15 assessment.
- **Detailed Operations**: Assign 15-day programme to new beginner on website; customise individual days/exercises if needed; deliver daily sessions and collect completion via WhatsApp (`MOD-15`); mark programme completed and transition member to `MOD-07`/`MOD-11` regular plan.
- **Inputs Required**: Member ID, beginner template selection, any day-level customisations, WhatsApp completion replies, post-15-day trainer assessment and next regular plan selection.
- **Expected Outputs**: Active 15-day member schedule, daily WhatsApp workouts, preserved 15-day history upon graduation.
- **Related Modules**: `MOD-03`, `MOD-05`, `MOD-06`, `MOD-07`, `MOD-11`, `MOD-15`.
- **Important Business Rules**:
  - Distinct from regular recurring split templates (`MOD-07`).
  - **Common Templates vs. Member-Specific Plans**: Customising a beginner's 15-day plan must not modify the master 15-day template(s).
  - **Historical Records**: Upon transitioning to a regular workout plan, all 15-day logs remain preserved.
- **Functional Requirement IDs**: `FR-WRK-005`, `FR-WRK-006`, `FR-WRK-003`, `FR-WRK-004`.

---

### Module 9: Diet Template Management (`MOD-09`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-007`, `PC-019` diet content approval).
- **Data Entry & Generation Source**: **Entered by Owner** or **Entered by Trainer** (per permissions) on the private website.
- **Purpose**: Create and manage standard gym-approved diet templates with structured meal slots and optional nutritional details.
- **Users Involved**: Owner, Trainer (website only).
- **Main Features**:
  - Structured meal slots: Breakfast, Lunch, Evening Snacks, Dinner, optional Pre-Workout Meal, optional Post-Workout Meal.
  - Food items, recommended quantities, preparation/timing notes, and optional nutrition values (calories/macros if available).
  - Template categorisation by fitness goal and food preference (`MOD-10`).
- **Detailed Operations**: Create/edit/archive common diet templates on website; copy templates when assigning to members.
- **Inputs Required**: Template name, fitness goal, food preference, meal slot items, quantities, optional nutritional info.
- **Expected Outputs**: Reusable common diet template library.
- **Related Modules**: `MOD-04`, `MOD-10`, `MOD-11`, `MOD-27`.
- **Important Business Rules**:
  - **Common Templates**: Must not be mutated by individual member diet customisations.
  - Diet content must be supplied/approved by the gym (never auto-prescribed by software or developers as medical advice).
- **Functional Requirement IDs**: `FR-DIET-001`, `FR-DIET-002`, `FR-DIET-003`.

---

### Module 10: Vegetarian and Non-Vegetarian Diet Plans (`MOD-10`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Owner / Trainer** (website assignment/customisation); **Delivered automatically by the system** via WhatsApp (`MOD-15`, `MOD-26`).
- **Purpose**: Ensure dedicated template and assignment support across all six Goal × Food Preference combinations, delivered to members via WhatsApp.
- **Users Involved**: Owner, Trainer (assign on website); Member (receives daily diet plan via WhatsApp).
- **Main Features**:
  - Explicit 6-cell matrix support:
    - Muscle Gain + Vegetarian / Non-Vegetarian
    - Fat Loss + Vegetarian / Non-Vegetarian
    - Weight Gain + Vegetarian / Non-Vegetarian
  - Filtering by member's recorded food preference (`MOD-03`) and allergy/health alerts (`MOD-27`).
- **Detailed Operations**: Match member's goal and food preference to compatible templates; prevent accidental assignment of Non-Vegetarian templates to Vegetarian members without explicit override warning (`PROPOSED`); format daily diet messages for WhatsApp dispatch.
- **Inputs Required**: Member fitness goal, food preference, allergies/restrictions.
- **Expected Outputs**: Filtered list of compatible Veg/Non-Veg diet templates and member WhatsApp diet dispatches.
- **Related Modules**: `MOD-03`, `MOD-04`, `MOD-09`, `MOD-11`, `MOD-15`, `MOD-26`, `MOD-27`.
- **Important Business Rules**:
  - Must respect recorded allergies, dietary preferences, and health restrictions.
- **Functional Requirement IDs**: `FR-DIET-001`, `FR-DIET-003`, `FR-WA-002`.

---

### Module 11: Trainer Plan Customisation (`MOD-11`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Owner** or **Entered by Trainer** on the private website.
- **Purpose**: Empower trainers to tailor workout and diet plans to each member's unique ability, schedule, injuries, allergies, and preferences while keeping templates intact and preserving plan history.
- **Users Involved**: Owner, Trainer (website only).
- **Main Features**:
  - Assign predefined workout/diet template to a member or create a completely customised workout/diet plan from scratch.
  - Workout editing: add, remove, or replace exercises; adjust sets, reps, recommended weight, exercise duration, rest intervals, and workout days.
  - Diet editing: modify meals, food items, quantities, and optional pre/post-workout meals with member allergy/health warnings displayed.
  - Plan version history viewer showing current and previously assigned plans.
- **Detailed Operations**: Clone template into a versioned `MemberPlan` record; apply trainer edits; archive superseded plan version with end date when a new plan becomes active; trigger updated WhatsApp plan notification (`MOD-15`, `MOD-26`).
- **Inputs Required**: Member ID, source template ID (optional for custom), edited workout/diet structure, effective start date.
- **Expected Outputs**: Active **Member-Specific Plan**, archived **Historical Record** of prior plans, updated WhatsApp delivery payload.
- **Related Modules**: `MOD-05`, `MOD-07`, `MOD-08`, `MOD-09`, `MOD-10`, `MOD-15`, `MOD-26`, `MOD-27`.
- **Important Business Rules**:
  - **Common Templates vs. Member-Specific Plans**: Edits here never alter `MOD-07`, `MOD-08`, or `MOD-09` templates.
  - **Historical Records**: Superseded plans must be retained permanently for historical log integrity.
- **Functional Requirement IDs**: `FR-WRK-002`, `FR-WRK-003`, `FR-WRK-004`, `FR-DIET-003`, `FR-DIET-004`.

---

### Module 12: Attendance Management (`MOD-12`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Trainer** or **Entered by Owner** on the private website; `Approved leave` updated **Generated automatically by the system** upon trainer approval of WhatsApp holiday requests (`MOD-13`).
- **Purpose**: Record and track accurate daily member attendance on the private website without misclassifying scheduled rest days or approved holidays as unexcused absences.
- **Users Involved**: Owner, Trainer (website only).
- **Main Features**:
  - Daily attendance register supporting four statuses: `Present`, `Absent`, `Approved leave`, `Scheduled rest day`.
  - Pre-population of `Scheduled rest day` and `Approved leave` based on the member's active schedule and approved WhatsApp holidays (`PROPOSED`).
  - Individual and monthly attendance calendar/summary per member.
- **Detailed Operations**: Mark daily status per active member on website; update monthly attendance counters; feed attendance consistency metrics into `MOD-18` and `MOD-24`.
- **Inputs Required**: Date, Member ID, attendance status, optional trainer note.
- **Expected Outputs**: Daily attendance log, monthly counts (scheduled, attended, absent, holiday, rest days).
- **Related Modules**: `MOD-02`, `MOD-03`, `MOD-13`, `MOD-14`, `MOD-24`.
- **Important Business Rules**:
  - Planned rest days must never be treated as absences.
  - Approved holidays (`MOD-13`) record as `Approved leave`, distinct from unannounced `Absent`.
- **Functional Requirement IDs**: `FR-ATT-001`, `FR-REP-001`.

---

### Module 13: Member Holiday Requests (`MOD-13`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Submitted by Member through WhatsApp** (`MOD-15`); decision **Entered by Trainer** or **Entered by Owner** on the private website.
- **Purpose**: Allow members to submit holiday requests through WhatsApp and allow trainers to review, approve, or reject them from the private management website.
- **Users Involved**: Member (submits & receives decision via WhatsApp); Trainer, Owner (review/approve/reject on website).
- **Main Features**:
  - Incoming WhatsApp holiday parser & clarification flow (verifies member number, asks for holiday date if missing, confirms date) in `MOD-15`.
  - Request status tracking (`Pending`, `Approved`, `Rejected`) stored in database.
  - Trainer review queue on `MOD-02` / `MOD-13` with approve/reject actions and WhatsApp confirmation trigger.
- **Detailed Operations**: Member sends holiday message on WhatsApp → system identifies member & clarifies/confirms date → saves `Pending` request → Trainer reviews on website → on Approval, dates become `Approved leave` in `MOD-12` and trigger `MOD-14` schedule adjustment suggestion; confirmation sent via WhatsApp (`MOD-15`, `MOD-26`).
- **Inputs Required**: Member WhatsApp message/date confirmation, trainer decision and remarks on website.
- **Expected Outputs**: Saved holiday request, `Approved leave` attendance entry, schedule adjustment trigger, WhatsApp confirmation message.
- **Related Modules**: `MOD-02`, `MOD-12`, `MOD-14`, `MOD-15`, `MOD-26`, `MOD-28`.
- **Important Business Rules**:
  - **Trainer-Approved Changes**: A member-submitted WhatsApp holiday is a `Pending` request until reviewed/approved by a trainer on the website (unless configured otherwise per `PC-010`).
- **Functional Requirement IDs**: `FR-ATT-002`, `FR-ATT-003`, `FR-WA-002`, `FR-WA-007`.

---

### Module 14: Workout Schedule Adjustment (`MOD-14`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: Suggestion **Generated automatically by the system**; approval/modification **Entered by Trainer** or **Entered by Owner** on the private website; revised schedule delivered **Generated automatically by the system** via WhatsApp.
- **Purpose**: Detect missed workouts caused by holidays, assist trainers in adjusting the member's upcoming workout sequence safely on the website, and notify the member of their updated schedule via WhatsApp.
- **Users Involved**: Trainer, Owner (review/approve/modify on website); Member (receives updated schedule via WhatsApp).
- **Main Features**:
  - Automatic detection of missed workout days resulting from approved holidays (`MOD-13`).
  - Intelligent adjustment suggestions (e.g., shifting split sequence forward, skipping low-priority accessory day, or inserting recovery buffer) respecting muscle recovery and trainer-defined scheduling rules.
  - Trainer override/edit and explicit approval on the private website before publishing.
  - Automated WhatsApp delivery of the revised workout schedule and "Next Workout" details (`MOD-15`, `MOD-26`).
- **Detailed Operations**: Compare approved holiday dates against member's active workout calendar; generate proposed shifted schedule respecting rest rules; present diff to trainer on website; upon trainer approval, update schedule and send updated workout notice via WhatsApp.
- **Inputs Required**: Member's active plan, approved holiday date(s), gym recovery/scheduling rules, trainer approval/edits.
- **Expected Outputs**: **Trainer-Approved** updated workout schedule, outgoing WhatsApp schedule update message.
- **Related Modules**: `MOD-11`, `MOD-12`, `MOD-13`, `MOD-15`, `MOD-26`.
- **Important Business Rules**:
  - **Trainer-Approved Changes**: System suggestions must never alter a member's active schedule without trainer approval.
  - Schedule adjustments must respect muscle recovery rules and rest days.
- **Functional Requirement IDs**: `FR-ATT-004`, `FR-ATT-005`, `FR-WA-002`.

---

### Module 15: WhatsApp-Based Member Interaction (`MOD-15`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-013`, `PC-015`, `PC-016`, `PC-023`, `PC-024`). *Proposed for Two-Way WhatsApp Release (`PROPOSED`).*
- **Data Entry & Generation Source**: Outgoing content **Generated automatically by the system** / approved by **Trainer**; incoming responses & media **Submitted by Member through WhatsApp** and stored for **Trainer** review on the website.
- **Purpose**: Serve as the **sole digital interaction channel** for gym members via the official WhatsApp Business Platform—replacing any member website, login, or web portal—supporting complete two-way communication, validation, media ingestion, and submission logging.
- **Users Involved**: Gym Member (interacts exclusively on WhatsApp); System (two-way webhook & dispatch engine); Owner & Trainer (review incoming submissions & conversation history on the private website).
- **Main Features**:
  - **Holiday Reporting**: Members message holiday requests; system identifies registered WhatsApp number, prompts for missing/unclear dates, confirms date, and creates a `Pending` request (`MOD-13`).
  - **Daily Workout Communication**: Sends assigned daily workout details (exercises, sets, reps, recommended weight, rest duration, instructions, and demonstration photos/videos or public demo links per `PC-015`).
  - **Set-Completion Reporting**: Supports WhatsApp interactive buttons, lists, or structured multi-step replies (where platform-supported) so members can report exercise completed, set completed, set skipped/incomplete, and workout finished (`MOD-16`).
  - **Actual Repetitions & Weight Submission**: Captures and validates member-reported actual repetitions, actual lifted weights, workout duration, and optional difficulty feedback via guided multi-step replies (`MOD-17`).
  - **Body Weight Submission**: Extracts and validates member weight messages (e.g., `"Today's weight 78.5 kg"` or structured fallback interaction), asks for confirmation if needed, saves timestamped `Member-WhatsApp` weight, and replies with confirmation (`MOD-20`).
  - **Monthly Photograph Submission**: Receives Front, Side, and Back progress images directly on the gym's WhatsApp Business number, saves privately, tags `Member ID`, `Month`, `Photo Type`, `Upload Date`, and `Review Status`, and asks the member if the angle is unclear (`MOD-22`).
  - **Progress Report Delivery**: Delivers trainer-approved monthly PDF progress reports directly as WhatsApp documents or appropriately protected attachments (`MOD-25`).
  - **Two-Way Validation & Clarification**: Rejects/pauses incomplete or invalid inputs, prompts the member for clarification instead of saving corrupt records, and prevents duplicate webhook processing via message IDs.
  - **Incoming Message History & Trainer Submission View**: Logs every inbound and outbound message/media item and surfaces structured member submissions on the private website (`MOD-02`, `MOD-28`) for trainer review.
- **Detailed Operations**: Verify Meta webhook signature; match sender number to active member (`FR-WA-006`); manage multi-step conversation state; validate text/interactive/media payloads (`FR-WA-007`); download incoming media into private storage (`NFR-SEC-003`); commit validated entries to respective modules (`MOD-13`, `MOD-16`, `MOD-17`, `MOD-20`, `MOD-22`); surface submission queues to trainers on website (`FR-WA-008`).
- **Inputs Required**: Verified member WhatsApp mobile number, inbound WhatsApp text/interactive replies/media, outbound approved templates and payloads.
- **Expected Outputs**: Validated database records (`Member-WhatsApp` tagged), private stored media, conversational WhatsApp confirmations/clarifications, trainer submission queues, and full two-way message history (`MOD-28`).
- **Related Modules**: `MOD-01`, `MOD-02`, `MOD-03`, `MOD-06`, `MOD-13`, `MOD-14`, `MOD-16`, `MOD-17`, `MOD-20`, `MOD-22`, `MOD-25`, `MOD-26`, `MOD-28`.
- **Important Business Rules**:
  - **No Member Website Access**: Members never receive website accounts, logins, or links to private website dashboards/forms.
  - **Validation Before Persistence**: Unrecognised, incomplete, or invalid WhatsApp inputs must trigger clarification rather than corrupting core fitness records.
  - **Platform Constraints**: Interactive buttons, lists, media sizes, and 24-hour vs. template messaging windows depend on official Meta WhatsApp Business Platform capabilities (`FR-WA-009`).
- **Functional Requirement IDs**: `FR-AUTH-003`, `FR-WA-001`, `FR-WA-002`, `FR-WA-005`, `FR-WA-006`, `FR-WA-007`, `FR-WA-008`, `FR-WA-009`, `FR-ATT-002`, `FR-LOG-001`, `FR-LOG-002`, `FR-LOG-003`, `FR-WGT-001`, `FR-PRO-001`, `FR-REP-005`.

---

### Module 16: Daily Workout Checklist (`MOD-16`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: Workout schedule **Entered by Trainer** (`MOD-11`); completion statuses **Submitted by Member through WhatsApp** (`MOD-15`) or **Entered by Trainer** on website if assisting; completion percentage **Generated automatically by the system**.
- **Purpose**: Capture explicit set-level completion statuses (Completed, Skipped, Not Completed) reported by members via WhatsApp and compute accurate session completion rates on the private management website.
- **Users Involved**: Member (reports via WhatsApp `MOD-15`); Trainer, Owner (review completion metrics on website).
- **Main Features**:
  - Per-exercise, per-set completion tracking (e.g., Set 1: Completed, Set 2: Completed, Set 3: Not Completed / Skipped) collected through WhatsApp interactive buttons, lists, or structured replies (`MOD-15`).
  - Website dashboard summary showing total assigned sets, total completed sets, incomplete sets, and workout completion percentage.
- **Detailed Operations**: Send assigned daily workout via WhatsApp; receive and validate member completion replies; record explicit set states; calculate completion percentage for session and month on the website.
- **Inputs Required**: Active workout session, validated member WhatsApp set completion responses (or trainer entry on website).
- **Expected Outputs**: `Member-WhatsApp` tagged per-set status records, calculated completion percentage on trainer/owner website views.
- **Related Modules**: `MOD-15`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-24`.
- **Important Business Rules**:
  - Delivering or reading an outgoing WhatsApp workout message must **never** automatically mark any set or workout as completed.
- **Functional Requirement IDs**: `FR-LOG-001`, `FR-LOG-002`, `FR-LOG-004`, `FR-WA-007`.

---

### Module 17: Exercise Set and Repetition Tracking (`MOD-17`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Submitted by Member through WhatsApp** (`MOD-15`) or **Entered by Trainer** on website; historical ledger **Generated automatically by the system**.
- **Purpose**: Capture granular actual performance—weight lifted, repetitions completed, workout duration, and difficulty feedback—submitted via WhatsApp to build an accurate exercise-wise performance history.
- **Users Involved**: Member (submits via WhatsApp); Trainer, Owner (reviews/edits on website).
- **Main Features**:
  - Two-way WhatsApp collection of actual repetitions completed, actual weight lifted, completed vs. skipped state, session/exercise duration, and optional difficulty feedback (`MOD-15`).
  - Clarification prompts if member sends incomplete or invalid numbers.
  - Website exercise-wise chronological performance history view (e.g., Bench Press sessions over time).
- **Detailed Operations**: Validate incoming WhatsApp performance values; save actuals with timestamp, `Member-WhatsApp` tag, and plan version reference; display on trainer review queue (`MOD-02`).
- **Inputs Required**: Actual weight, actual reps, duration, completion status, optional difficulty rating/note via WhatsApp (or trainer entry on website).
- **Expected Outputs**: **Historical Record** of exercise performance feeding `MOD-18`, `MOD-19`, and `MOD-24`.
- **Related Modules**: `MOD-11`, `MOD-15`, `MOD-16`, `MOD-18`, `MOD-19`, `MOD-24`.
- **Important Business Rules**:
  - **Historical Records**: Recorded session logs remain permanently tied to the weights/reps performed on that date even if the workout plan changes later.
- **Functional Requirement IDs**: `FR-LOG-003`, `FR-LOG-004`, `FR-STR-001`, `FR-WA-007`, `FR-WA-008`.

---

### Module 18: Strength Progression (`MOD-18`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: Progression analysis & suggestions **Generated automatically by the system**; final approval/modification **Entered by Trainer** or **Entered by Owner** on the private website.
- **Purpose**: Analyse longitudinal exercise performance on the website and generate safe, coach-approved progressive overload suggestions.
- **Users Involved**: System (analysis), Trainer, Owner (review/edit/approve on website); Member (receives updated plan via WhatsApp once approved).
- **Main Features**:
  - Longitudinal exercise progression chart/table on website (e.g., Session 1: 20 kg → Session 2: 20 kg → Session 3: 22.5 kg → Session 4: 25 kg).
  - Suggestion engine proposing increases in weight, repetitions, sets, or exercise difficulty based on previous performance, completed sets, actual reps, current strength, fitness level, attendance, recovery, and trainer notes.
  - Trainer review panel on website to **Approve**, **Modify & Approve**, or **Reject** each suggestion.
- **Detailed Operations**: Evaluate recent exercise logs against progression thresholds; create `Pending` progression suggestion; await trainer decision on website; upon approval, update member's active plan (`MOD-11`), archive prior version, and notify member via WhatsApp (`MOD-15`, `MOD-26`).
- **Inputs Required**: Historical performance logs (`MOD-17`), attendance/recovery (`MOD-12`), fitness level (`MOD-03`), trainer observations, trainer approval action.
- **Expected Outputs**: Explainable progression suggestion queue on website; **Trainer-Approved** updates to member's workout targets.
- **Related Modules**: `MOD-02`, `MOD-11`, `MOD-12`, `MOD-15`, `MOD-17`, `MOD-24`, `MOD-26`.
- **Important Business Rules**:
  - **Trainer-Approved Changes**: The system must **never** automatically increase weights, sets, or intensity solely because a member reported completed sets. Trainer approval on the website is strictly mandatory.
  - Members have no website access and cannot approve progression suggestions.
- **Functional Requirement IDs**: `FR-STR-001`, `FR-STR-002`, `FR-STR-003`.

---

### Module 19: Estimated Calorie Tracking (`MOD-19`)
- **Classification**: `CONFIRMED` (Requirement & disclaimer); `PROPOSED` (MET formula structure, exact constants `PENDING` `PC-022`).
- **Data Entry & Generation Source**: **Generated automatically by the system** from weight (`MOD-20`) and workout logs (`MOD-16`, `MOD-17`).
- **Purpose**: Calculate approximate per-workout and monthly estimated calories burned for trainer dashboards, post-workout WhatsApp summaries, and monthly PDF reports, clearly distinguished from exact clinical measurements.
- **Users Involved**: Trainer, Owner (view on website), Member (receives in WhatsApp/PDF summaries).
- **Main Features**:
  - Workout-level and monthly estimated calorie summaries on the private website dashboard and monthly reports (`MOD-24`, `MOD-25`).
  - Optional post-workout summary reply via WhatsApp (`MOD-15`).
  - Clear "Estimated" badge and methodology note.
- **Detailed Operations**: Retrieve member's latest body weight (`MOD-20`), workout type, logged workout duration (`MOD-17`), and estimated intensity/completion factor; compute estimate; store alongside session log.
- **Inputs Required**: Current body weight, workout/exercise type, workout duration, completion percentage/intensity.
- **Expected Outputs**: Estimated kcal per workout and monthly total (or "Insufficient data" when duration/weight is unavailable).
- **Related Modules**: `MOD-15`, `MOD-17`, `MOD-20`, `MOD-24`, `MOD-25`.
- **Important Business Rules**:
  - Must always be explicitly labelled as an **estimate**, never as an exact measurement.
- **Functional Requirement IDs**: `FR-LOG-005`, `FR-REP-001`, `FR-REP-004`.

---

### Module 20: Member Weight Tracking (`MOD-20`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Submitted by Member through WhatsApp** (`MOD-15`, tagged `Member-WhatsApp`) or **Entered by Trainer / Owner** on the private website (tagged `Trainer-Verified`); deltas & graphs **Generated automatically by the system**.
- **Purpose**: Record member-submitted (WhatsApp) and trainer-verified (website) body weight readings over time and visualise weight trends on the private management website.
- **Users Involved**: Member (submits & receives confirmation via WhatsApp); Trainer, Owner (enter trainer-verified weight & view history/charts on website).
- **Main Features**:
  - Two-way WhatsApp weight ingestion (e.g., `"Today's weight 78.5 kg"` or structured reply) with validation, confirmation prompt if needed, and confirmation reply (`MOD-15`).
  - Weight entry storing Member ID, weight value, date & time, and entry source (`Member-WhatsApp` vs. `Trainer-Verified`).
  - Website summary metrics: starting weight, current weight, net weight change, weekly/monthly table, and Recharts (`PROPOSED`) weight progress graph.
- **Detailed Operations**: Save timestamped weight reading with immutable source tag; compute deltas against starting weight and prior periods; plot chronological graph on website distinguishing WhatsApp vs. trainer-verified entries.
- **Inputs Required**: Member ID, body weight (kg), timestamp, entry source (`Member-WhatsApp` or `Trainer-Verified`).
- **Expected Outputs**: Tagged weight record, historical table, website progress graph, WhatsApp confirmation message.
- **Related Modules**: `MOD-03`, `MOD-15`, `MOD-19`, `MOD-21`, `MOD-24`, `MOD-25`.
- **Important Business Rules**:
  - **Historical Records**: New weight entries append to history; starting weight and prior readings are never overwritten.
  - Must clearly distinguish WhatsApp member-submitted readings from trainer-verified measurements.
- **Functional Requirement IDs**: `FR-WGT-001`, `FR-WGT-002`, `FR-WA-007`.

---

### Module 21: Monthly Body Measurements (`MOD-21`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Trainer** or **Entered by Owner** on the private website; deltas & trend graphs **Generated automatically by the system**.
- **Purpose**: Track monthly anatomical measurements on the private website to evaluate body composition changes beyond scale weight alone.
- **Users Involved**: Trainer, Owner (record/view on website); Member (receives comparison inside monthly PDF delivered via WhatsApp).
- **Main Features**:
  - Standard monthly fields: Weight, Waist, Chest, Arms, Thighs.
  - Configurable additional custom measurement fields required by the gym (`MOD-29`, `PC-022`).
  - Website historical measurement table, month-to-month deltas, and trend comparison graphs.
- **Detailed Operations**: Record dated monthly measurement entry on website; compute change vs. baseline and previous month; display graphs and tables in member profile and monthly PDF report (`MOD-25`).
- **Inputs Required**: Member ID, measurement month/date, Weight, Waist, Chest, Arms, Thighs, optional custom fields.
- **Expected Outputs**: Timestamped **Historical Record** of body measurements, comparison table, trend graphs.
- **Related Modules**: `MOD-03`, `MOD-20`, `MOD-24`, `MOD-25`, `MOD-29`.
- **Important Business Rules**:
  - Treated as sensitive personal data with restricted website access.
  - Historical measurement records must be preserved across all months.
- **Functional Requirement IDs**: `FR-PRO-003`, `FR-MEM-004`, `FR-REP-004`.

---

### Module 22: Monthly Progress Photographs (`MOD-22`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Submitted by Member through WhatsApp** (`MOD-15`, primary channel) or **Entered by Trainer / Owner** manually on the private website; classification prompts & metadata **Generated automatically by the system** and reviewed by **Trainer**.
- **Purpose**: Securely receive, classify, and archive three standardised monthly transformation photographs (Front, Side, Back) per member without requiring any website upload by members.
- **Users Involved**: Member (sends photos to gym WhatsApp Business number); Trainer, Owner (reviews, reclassifies, or uploads manually on website).
- **Main Features**:
  - Incoming WhatsApp photo ingestion storing private images associated with `Member ID`, `Month`, `Photograph type (Front, Side, or Back)`, `Upload date`, and `Review status`.
  - Automated WhatsApp clarification prompt asking the member whether an unclear photo is Front, Side, or Back (`MOD-15`).
  - Trainer website queue to inspect received WhatsApp photos, correct Front/Side/Back classification if needed, and manually upload photos on behalf of a member when required.
  - Private cloud object storage with authenticated/signed website access only.
- **Detailed Operations**: Receive WhatsApp image → store privately → match member & month → classify or prompt member → queue for trainer review on website → preserve alongside historical monthly sets.
- **Inputs Required**: Member ID, month/year, Front/Side/Back image files (via WhatsApp or manual trainer upload), consent verification.
- **Expected Outputs**: Privately stored monthly photo set linked to member timeline with review status.
- **Related Modules**: `MOD-02`, `MOD-03`, `MOD-15`, `MOD-23`, `MOD-24`, `MOD-25`, `MOD-26`.
- **Important Business Rules**:
  - **No Website Upload by Members**: Members never upload photographs through a website.
  - **Privacy**: Photographs are strictly private; never publicly accessible or shared with other members.
  - **Historical Records**: Receiving or uploading a new month's photos must never overwrite prior months.
- **Functional Requirement IDs**: `FR-PRO-001`, `FR-PRO-002`, `FR-WA-005`, `FR-WA-007`, `FR-WA-008`, `NFR-SEC-003`.

---

### Module 23: Previous and Current Photo Comparison (`MOD-23`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: Comparison view **Generated automatically by the system** on the private website from stored photos (`MOD-22`).
- **Purpose**: Enable the Owner and Authorised Trainers on the private website to visually compare transformation progress across any two selected months (and include selected comparisons in monthly PDF reports sent via WhatsApp).
- **Users Involved**: Owner, Trainer (website only).
- **Main Features**:
  - Dual month selector (Month A vs. Month B) for any recorded months on the private website.
  - Synchronised side-by-side layout displaying Front vs. Front, Side vs. Side, and Back vs. Back.
  - Graceful handling when one angle is missing for a selected month (`PROPOSED`).
- **Detailed Operations**: Verify Owner/Trainer session; fetch short-lived signed URLs for both selected months; render paired comparison layout alongside corresponding weight/measurement summaries (`PROPOSED`).
- **Inputs Required**: Member ID, Month A, Month B.
- **Expected Outputs**: Side-by-side private visual comparison screen on the management website.
- **Related Modules**: `MOD-21`, `MOD-22`, `MOD-24`, `MOD-25`.
- **Important Business Rules**:
  - Enforces the same strict privacy and website-only access boundaries as `MOD-22`.
- **Functional Requirement IDs**: `FR-PRO-002`, `NFR-SEC-003`.

---

### Module 24: Monthly Performance Analysis (`MOD-24`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: Metrics & factual drafts **Generated automatically by the system**; observations, remarks & approval **Entered by Trainer** or **Entered by Owner** on the private website.
- **Purpose**: Automatically compile a multi-dimensional end-of-month performance summary and generate factual, editable observation drafts explaining member results objectively for trainer review on the website.
- **Users Involved**: System (compile/draft), Trainer, Owner (review/edit/approve on website).
- **Main Features**:
  - Six analytical pillars:
    1. **Attendance Analysis** (scheduled, attended, absences, approved holidays, planned rest days).
    2. **Workout Completion Analysis** (assigned vs. completed exercises, assigned/completed/incomplete sets, completion %).
    3. **Strength Analysis** (previous vs. current exercise weights/reps and improvements).
    4. **Body Progress Analysis** (initial vs. current weight, weight delta, measurements, photo links).
    5. **Calorie Analysis** (estimated per-workout and monthly calorie totals where data exists).
    6. **Consistency Analysis** (attendance consistency, workout completion consistency, holiday frequency, incomplete workout frequency, weight logging regularity).
  - Factual observation draft generator supporting Marathi and English templates (e.g., positive consistency vs. high holidays/incomplete sets narratives provided by owner).
  - Trainer editing workspace on website for observations, trainer remarks, and next-month suggestions.
- **Detailed Operations**: Aggregate monthly data across `MOD-12`, `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-20`, `MOD-21`, `MOD-22`; generate factual draft text; hold in `Draft` status until trainer edits and approves on the website.
- **Inputs Required**: Member ID, target month/year, logged monthly activity, trainer edits/remarks/suggestions.
- **Expected Outputs**: Approved monthly analysis dataset ready for `MOD-25`.
- **Related Modules**: `MOD-12`, `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-20`, `MOD-21`, `MOD-22`, `MOD-25`.
- **Important Business Rules**:
  - Must distinguish recorded data from trainer interpretation.
  - Must **never** make unsupported medical claims or claim attendance alone caused weight loss/gain.
  - **Trainer-Approved Changes**: Observations must be reviewable and editable by a trainer on the website before report finalisation.
- **Functional Requirement IDs**: `FR-REP-001`, `FR-REP-002`, `FR-REP-003`.

---

### Module 25: PDF Progress Reports (`MOD-25`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-016` direct PDF vs. password-protected PDF attachment).
- **Data Entry & Generation Source**: PDF document **Generated automatically by the system** after approval **Entered by Trainer / Owner** on the website; delivered to member via WhatsApp (`MOD-15`, `MOD-26`).
- **Purpose**: Generate professional, downloadable 12-section monthly PDF progress reports for trainer records and deliver them directly to members through WhatsApp without requiring website login.
- **Users Involved**: Owner, Trainer (generate/approve/download/dispatch on website); Member (receives PDF directly via WhatsApp).
- **Main Features**:
  - Complete 12-section layout: (1) Member info, (2) Starting & current weight, (3) Weight changes, (4) Body measurement comparisons, (5) Previous & current photos, (6) Attendance summary, (7) Holiday summary, (8) Workout completion summary, (9) Strength progression, (10) Estimated calorie info, (11) Trainer's comments, (12) Suggestions for next month.
  - Unicode/Devanagari (Marathi) and English PDF rendering.
  - Approval status (`Draft` vs. `Approved`).
- **Detailed Operations**: Render approved analysis (`MOD-24`) and private comparison images (`MOD-22`) into PDF via Node.js PDF library (`PROPOSED`); store privately; allow trainer website download and direct WhatsApp delivery as a document or protected attachment.
- **Inputs Required**: Approved `MOD-24` analysis record, member profile, selected comparison photos/measurements.
- **Expected Outputs**: Private PDF file, direct WhatsApp PDF delivery via `MOD-15`/`MOD-26`.
- **Related Modules**: `MOD-15`, `MOD-21`, `MOD-22`, `MOD-24`, `MOD-26`, `MOD-28`.
- **Important Business Rules**:
  - Cannot be sent to a member via WhatsApp before trainer approval.
  - Do not require members to visit any website to read or download the report.
  - Calorie values inside PDF must be explicitly labelled as estimates.
- **Functional Requirement IDs**: `FR-REP-004`, `FR-REP-005`, `NFR-USE-002`.

---

### Module 26: WhatsApp Automation (`MOD-26`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-012`–`PC-016`, `PC-023`, `PC-024`). *Proposed for Two-Way WhatsApp Release (`PROPOSED`).*
- **Data Entry & Generation Source**: Scheduled dispatches & webhooks **Generated automatically by the system**; settings & manual triggers **Entered by Owner / Trainer** on the website; incoming member replies **Submitted by Member through WhatsApp**.
- **Purpose**: Orchestrate compliant outgoing and incoming official WhatsApp Business Cloud API communications, scheduling, template enforcement, and webhook routing.
- **Users Involved**: System (scheduled sends & webhook processing), Owner (controls credentials & settings), Trainer (approves/triggers).
- **Main Features**:
  - Automated outgoing scheduled dispatches: daily workout messages, daily diet messages, monthly photo upload reminders.
  - Event/trainer-triggered dispatches: exercise demonstration photos/videos or public demonstration links (`PC-015`), updated workout schedule notifications, holiday request confirmations, monthly progress summaries and PDF report documents/protected attachments (`PC-016`).
  - Inbound webhook dispatcher routing text, interactive responses, and media into `MOD-15`.
  - Time zone alignment, opt-in/opt-out consent enforcement, active member check, 24-hour vs. template window compliance, and idempotent duplicate-send/duplicate-receive prevention.
- **Detailed Operations**: Evaluate schedule window and member consent; construct approved Meta template payload; call WhatsApp Business Cloud API; ingest inbound webhooks; log every inbound/outbound event in `MOD-28`.
- **Inputs Required**: Consented active member list, verified member mobile number, approved Meta templates, scheduled/triggered payload data, incoming Meta webhooks.
- **Expected Outputs**: Outbound WhatsApp messages delivered to member phones; inbound events routed to `MOD-15`; log records in `MOD-28`.
- **Related Modules**: `MOD-03`, `MOD-06`, `MOD-13`, `MOD-14`, `MOD-15`, `MOD-22`, `MOD-25`, `MOD-28`, `MOD-29`.
- **Important Business Rules**:
  - Must use official WhatsApp Business Cloud API controlled by Gym Owner credentials, subject to Meta verification, template approval, messaging windows, consent, and applicable charges.
  - Must never send to deactivated or non-consented members, and must prevent duplicate outgoing or incoming processing.
- **Functional Requirement IDs**: `FR-WA-001`, `FR-WA-002`, `FR-WA-003`, `FR-WA-005`, `FR-WA-009`.

---

### Module 27: Health Information Management (`MOD-27`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Trainer** or **Entered by Owner** on the private website (including member-disclosed conditions/readings and consent).
- **Purpose**: Safely record relevant health conditions, allergies, dietary restrictions, member-provided readings, and trainer observations on the private website with strict privacy controls and non-medical boundaries.
- **Users Involved**: Owner, Trainer (record/view on website only).
- **Main Features**:
  - Health condition fields (Diabetes, Blood Pressure, other conditions/injuries).
  - Allergies and dietary restrictions flags surfaced during diet planning (`MOD-10`, `MOD-11`).
  - Member-provided readings and trainer observations log.
  - Explicit consent tracking and visible medical disclaimer banners.
- **Detailed Operations**: Capture health data and consent at onboarding or updates; surface allergy/restriction badges in workout and diet assignment screens; restrict visibility strictly to authorised Owner/Trainer roles.
- **Inputs Required**: Condition details, allergies, readings, trainer notes, consent confirmation.
- **Expected Outputs**: Restricted health profile section on private website, planning warning indicators.
- **Related Modules**: `MOD-03`, `MOD-10`, `MOD-11`, `MOD-29`.
- **Important Business Rules**:
  - Treated as sensitive personal data with restricted website access and required consent.
  - System must never diagnose diseases, prescribe treatment, or claim gym workouts cure medical conditions.
- **Functional Requirement IDs**: `FR-MEM-006`, `NFR-SEC-004`.

---

### Module 28: Notifications and Message History (`MOD-28`)
- **Classification**: `CONFIRMED`. *Proposed for Two-Way WhatsApp Release (`PROPOSED`).*
- **Data Entry & Generation Source**: Logs & delivery statuses **Generated automatically by the system**; retry triggers & submission reviews **Entered by Trainer / Owner** on the website.
- **Purpose**: Provide full observability, **both incoming and outgoing** message history, delivery failure tracking, manual retry controls, and trainer visibility into member WhatsApp submissions on the private website.
- **Users Involved**: Owner, Trainer (website only).
- **Main Features**:
  - Searchable/filterable two-way message log showing: Member, Direction (`Inbound` / `Outbound`), Message Type, Date/Time, Delivery/Processing Status (`Queued`, `Sent`, `Delivered`, `Read`, `Failed`, `Received`, `Processed`, `Needs Clarification`), and Failure Details.
  - Webhook status listener updating delivery state from WhatsApp Cloud API.
  - Dedicated view of parsed member WhatsApp submissions (`FR-WA-008`) linked to `MOD-02` and member profiles.
  - Manual "Retry" action for failed outbound messages and duplicate-prevention safeguards.
- **Detailed Operations**: Log outbound and inbound events; receive Meta webhook status updates; highlight failed deliveries and unverified submissions on dashboard (`MOD-02`); allow trainer/owner to retry failed outbound sends cleanly.
- **Inputs Required**: Outbound dispatch metadata, inbound webhook payloads, WhatsApp status callbacks, manual retry trigger.
- **Expected Outputs**: Complete two-way audit log of communications, failure diagnostics, retried message execution, trainer submission feed.
- **Related Modules**: `MOD-02`, `MOD-13`, `MOD-14`, `MOD-15`, `MOD-25`, `MOD-26`.
- **Important Business Rules**:
  - Failed retries must not generate duplicate messages for already succeeded deliveries.
  - Incoming duplicate webhooks (same `message_id`) must be deduplicated cleanly.
- **Functional Requirement IDs**: `FR-WA-004`, `FR-WA-005`, `FR-WA-008`, `NFR-REL-002`.

---

### Module 29: Settings and Access Management (`MOD-29`)
- **Classification**: `CONFIRMED`.
- **Data Entry & Generation Source**: **Entered by Owner** on the private website; audit logs **Generated automatically by the system**.
- **Purpose**: Allow the Gym Owner to configure global gym settings, trainer permissions, measurement fields, recovery/scheduling defaults, and WhatsApp Business Account credentials and two-way interaction settings.
- **Users Involved**: Owner (full control on website), Trainer (no access to global/WhatsApp settings).
- **Main Features**:
  - Gym profile and default time zone settings.
  - Trainer account & permission controls (`PC-003` member visibility scope, template/exercise edit rights).
  - Configurable body measurement fields (`MOD-21`) and recovery/scheduling rules (`MOD-14`).
  - Owner-controlled WhatsApp Business Cloud API credentials, default sending times (`PC-014`), message language preferences (`PC-013`), and two-way validation/reply format rules (`PC-023`, `PC-024`).
  - Audit log viewer for critical modifications (`PROPOSED`).
- **Detailed Operations**: Update configuration values; validate WhatsApp API & webhook connection; enforce updated rules across website and WhatsApp modules.
- **Inputs Required**: Configuration parameters, trainer permission flags, Owner-controlled WABA credentials/settings.
- **Expected Outputs**: Persisted system settings, updated permission enforcement, audit trail entries.
- **Related Modules**: `MOD-01`, `MOD-14`, `MOD-15`, `MOD-21`, `MOD-26`, `MOD-28`.
- **Important Business Rules**:
  - Restricted exclusively to the **Owner** role on the private website.
  - No member web visibility or portal toggles exist because members never access the website.
- **Functional Requirement IDs**: `FR-SET-001`, `FR-SET-002`, `FR-AUTH-004`, `FR-WA-009`.

---

### Module 30: Member Subscription Lifecycle and Data Retention (`MOD-30`)
- **Classification**: `CONFIRMED` (Discontinuation, Archiving, Reactivation & Automatic Deletion); `PROPOSED / PENDING APPROVAL` (90-day default retention `PC-025`, countdown anchor `PC-026`, advance WhatsApp notices `PC-027`–`PC-029`, archive viewer roles `PC-030`, backup retention `PC-032`); `EXCEPTION` (Legal Retention Exceptions & Legal Holds `PC-031`, `PC-033`).
- **Data Entry & Generation Source**: Subscription edits, discontinuations, reactivations, policy approvals, and legal holds **Entered by Owner** or **Entered by Authorised Trainer** on the private website; expiry transitions, retention countdowns, scheduled deletions, and minimal non-PII deletion logs **Generated automatically by the system** (Redis + BullMQ worker `PROPOSED`).
- **Purpose**: Govern the complete lifecycle of member personal data from `ACTIVE` membership through `ARCHIVED` (`PENDING_DELETION`) retention, optional reactivation, legal retention exceptions, and automatic permanent deletion (`DELETED`) across PostgreSQL, private cloud object storage, caches, and stored WhatsApp data.
- **Users Involved**: Gym Owner (policy config, legal holds, deletion failure review, archive view), Authorised Trainers (discontinuation, reactivation, archive access subject to `PC-030`), System (scheduled expiry, retention notifications if approved, permanent deletion & backup reconciliation).
- **Main Features**:
  - **Active-Member Management**: Tracks `subscription_start_date`, `subscription_end_date`, and `ACTIVE` membership status (`MOD-03`).
  - **Subscription Expiry & Discontinuation**: Transitions expired or manually discontinued members to `INACTIVE` / `ARCHIVED`, records `discontinued_at` and `archived_at`, removes them from active lists, immediately disables daily workout/diet WhatsApp messages (`MOD-26`), cancels pending non-essential notifications, stops automatic scheduling, blocks new active workout assignments, and prevents routine active-member progress submissions.
  - **Restricted Archived Record Access (`PENDING_DELETION`)**: Retains historical workouts, weights, measurements, private photos, and monthly reports in restricted archive views accessible only to authorised staff (`PC-030`).
  - **Retention Countdown & Central Policy**: Displays membership status, subscription end date, archive date, scheduled deletion date, remaining retention days, and deletion status (`NOT_SCHEDULED`, `PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`). Retention duration (proposed **90 days** `PROPOSED / PENDING APPROVAL`) is managed centrally with policy name, duration, effective date, approval status, and last updated timestamp (`MOD-29`).
  - **Optional Advance WhatsApp Notification (`PENDING APPROVAL`)**: Supports configurable pre-deletion WhatsApp notice (e.g., Marathi renewal/notice message) only if approved under `PC-027`–`PC-029`.
  - **Reactivation Before Deletion**: Allows authorised staff to find archived members by registered WhatsApp number, verify identity, reactivate the profile without creating duplicates, cancel pending deletion, update subscription dates, restore `ACTIVE` status, preserve prior fitness history, and resume WhatsApp after confirming consent. Post-deletion returning members register as new profiles.
  - **Permanent Deletion & Shared Resource Protection**: Scheduled BullMQ background worker deletes member-owned PostgreSQL rows (profile, goals, health, plans, sessions, sets, weights, measurements, attendance, leaves, remarks, member WhatsApp history/webhook PII) and physical files in private cloud storage (Front/Side/Back photos, uploaded videos, member PDFs, WhatsApp media), while strictly preserving shared Exercise Library media (`MOD-05`, `MOD-06`) and common templates (`MOD-07`–`MOD-09`).
  - **Deletion Exceptions (`EXCEPTION`)**: Supports legal holds and separation of statutory/accounting records (`PC-031`, `PC-033`) so generic retention never wipes legally required data.
  - **Deletion Status Monitoring, Retries & Backup Reconciliation**: Tracks `PROCESSING`/`COMPLETED`/`FAILED` jobs, retries safely without duplication, records minimal non-PII deletion confirmation logs, documents external Meta/WhatsApp retention limitations, and enforces deletion reconciliation during backup restoration (`NFR-REL-001`).
- **Detailed Operations**: Discontinue/expire subscription → disable routine automation & compute `deletion_scheduled_at` → hold in `PENDING_DELETION` archive → if reactivated, cancel job & restore `ACTIVE` → if retention expires without legal hold, execute atomic multi-store purge (`Cloud Storage` + `PostgreSQL` + `Caches/Logs`) → write minimal non-PII deletion event.
- **Inputs Required**: Subscription dates, discontinuation action/reason, central retention policy (`PC-025`, `PC-026`), identity verification on reactivation, legal hold flags (`PC-031`).
- **Expected Outputs**: Updated membership/deletion statuses, active retention countdowns, reactivated member profiles, purged storage/database records on completion, failure alerts, and minimal deletion logs.
- **Related Modules**: `MOD-01`, `MOD-02`, `MOD-03`, `MOD-15`, `MOD-22`, `MOD-25`, `MOD-26`, `MOD-28`, `MOD-29`.
- **Important Business Rules**:
  - Proposed 90-day retention duration is **not** a confirmed policy or statutory Indian legal claim (`PENDING APPROVAL`).
  - Never use uncontrolled database cascades that could delete shared exercise library media or common templates.
  - Never mark a failed deletion as `COMPLETED`.
  - Do not claim local database deletion removes messages already delivered to a member's phone or held by Meta.
- **Functional Requirement IDs**: `FR-RET-001`, `FR-RET-002`, `FR-RET-003`, `FR-RET-004`, `FR-RET-005`, `FR-RET-006`, `FR-RET-007`, `FR-RET-008`, `FR-RET-009`, `FR-AUTH-005`, `NFR-REL-001`.
