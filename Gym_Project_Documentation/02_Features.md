# 02. Feature Catalogue — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Feature Catalogue — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-FEAT-002 |
| **Version** | 1.0 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Reference Document** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial 29-module feature catalogue aligned with Step 1 SRS requirements. |

---

## 2. Classification & Data Distinction Guide

### 2.1 Requirement Status Labels
- **CONFIRMED**: Explicitly requested by the gym owner.
- **PROPOSED**: Suggested architectural, UX, or planning approach; requires owner review.
- **PENDING**: Depends on unresolved client decisions (`PC-001`–`PC-022` in [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md#L24-L48)).
- **OUT OF SCOPE**: Excluded from current agreed scope unless separately approved.

### 2.2 Core Data Ownership & Lifecycle Distinctions

To prevent accidental data corruption or unauthorised changes, every module strictly honours five structural boundaries:

| Data Category | Definition & Immutability Rule | Examples |
|---|---|---|
| **Common Templates** | Reusable gym-wide master workout, beginner, and diet blueprints. Editable only from template management views by Owner/permitted Trainers. Never altered when a member's individual plan is edited. | Goal-based workout templates (`MOD-07`), 15-day beginner master plan(s) (`MOD-08`), Veg/Non-Veg diet templates (`MOD-09`, `MOD-10`). |
| **Member-Specific Plans** | Individualised active plan instances assigned to a single member (copied from a template or built custom). Customising these affects only that member. | Assigned daily workouts (`MOD-11`), individualised meal plans (`MOD-11`), shifted schedules (`MOD-14`). |
| **Historical Records** | Immutable/archived snapshots of prior plans, goals, attendance, logs, weights, measurements, photos, and reports. Never overwritten when current plans or goals change. | Past workout/diet versions, historical Bench Press logs, prior month photos, past goal periods. |
| **Trainer-Approved Changes** | System-generated or member-requested proposals that remain in `Pending` state until an authorised Trainer (or Owner) explicitly approves them. | Holiday schedule adjustments (`MOD-14`), strength progression updates (`MOD-18`), final monthly observations/PDF dispatch (`MOD-24`, `MOD-25`). |
| **Member-Entered Information** | Self-reported inputs submitted from the Member Personal Page, clearly tagged with `Member` entry source so trainers can distinguish them from verified gym records. | Set checkmarks, actual lifted weights/reps, workout duration, member-entered body weight (`MOD-20`), holiday requests (`MOD-13`). |

---

## 3. Proposed Initial Release Grouping (For Planning Only)

**PROPOSED**: The following release grouping is proposed by the development team to organise build and testing priorities. *Note: This is a planning proposal only and does not represent client approval for phased delivery.*

| Release Phase | Included Modules | Planning Rationale |
|---|---|---|
| **Core Release** (`PROPOSED`) | `MOD-01` to `MOD-25`, `MOD-27`, `MOD-29` | Delivers the complete operational gym management system, member personal page, templates, beginner programme, customisation, attendance/holidays, workout & weight tracking, progression approvals, photos/measurements, monthly analysis, and PDF reports. |
| **Automation Release** (`PROPOSED`) | `MOD-26`, `MOD-28` (automated WhatsApp scheduling, webhook delivery tracking, retry queues, monthly automated triggers) | Separates external Meta/WhatsApp Business Cloud API template approvals and scheduled automation testing from core gym data workflows while preserving manual/readiness hooks in the Core Release. |

---

## 4. Module Summary Index

| Module ID | Module Name | Primary Classification | Proposed Release |
|---|---|---|---|
| **MOD-01** | Authentication and User Management | CONFIRMED / Auth Method PENDING (`PC-009`) | Core Release |
| **MOD-02** | Dashboard | CONFIRMED / PROPOSED Layout | Core Release |
| **MOD-03** | Member Registration and Management | CONFIRMED | Core Release |
| **MOD-04** | Fitness Goal Management | CONFIRMED | Core Release |
| **MOD-05** | Exercise Library | CONFIRMED | Core Release |
| **MOD-06** | Exercise Photograph and Video Management | CONFIRMED / Source PENDING (`PC-005`) | Core Release |
| **MOD-07** | Goal-Based Workout Templates | CONFIRMED | Core Release |
| **MOD-08** | 15-Day Beginner Programme | CONFIRMED / Variant PENDING (`PC-008`) | Core Release |
| **MOD-09** | Diet Template Management | CONFIRMED | Core Release |
| **MOD-10** | Vegetarian and Non-Vegetarian Diet Plans | CONFIRMED | Core Release |
| **MOD-11** | Trainer Plan Customisation | CONFIRMED | Core Release |
| **MOD-12** | Attendance Management | CONFIRMED | Core Release |
| **MOD-13** | Member Holiday Requests | CONFIRMED | Core Release |
| **MOD-14** | Workout Schedule Adjustment | CONFIRMED | Core Release |
| **MOD-15** | Member Personal Page | CONFIRMED | Core Release |
| **MOD-16** | Daily Workout Checklist | CONFIRMED | Core Release |
| **MOD-17** | Exercise Set and Repetition Tracking | CONFIRMED | Core Release |
| **MOD-18** | Strength Progression | CONFIRMED | Core Release |
| **MOD-19** | Estimated Calorie Tracking | CONFIRMED | Core Release |
| **MOD-20** | Member Weight Tracking | CONFIRMED | Core Release |
| **MOD-21** | Monthly Body Measurements | CONFIRMED | Core Release |
| **MOD-22** | Monthly Progress Photographs | CONFIRMED | Core Release |
| **MOD-23** | Previous and Current Photo Comparison | CONFIRMED | Core Release |
| **MOD-24** | Monthly Performance Analysis | CONFIRMED | Core Release |
| **MOD-25** | PDF Progress Reports | CONFIRMED | Core Release |
| **MOD-26** | WhatsApp Automation | CONFIRMED | Automation Release |
| **MOD-27** | Health Information Management | CONFIRMED | Core Release |
| **MOD-28** | Notifications and Message History | CONFIRMED | Automation Release |
| **MOD-29** | Settings and Access Management | CONFIRMED | Core Release |

---

## 5. Detailed Module Specifications

### Module 1: Authentication and User Management (`MOD-01`)
- **Classification**: `CONFIRMED` (Owner/Trainer login & Member restriction); `PENDING` (`PC-009` Member auth method).
- **Purpose**: Securely authenticate Owner, Trainers, and Members and enforce strict separation between the private management dashboard and the restricted member personal page.
- **Users Involved**: Owner, Trainer, Member.
- **Main Features**:
  - Owner and Trainer username/email/mobile + password login (`PROPOSED`).
  - Trainer account creation, editing, role permission assignment, and activation/deactivation by Owner.
  - Member personal-page access via OTP or secure personal link (`PENDING` `PC-009`).
  - Session management, logout, and password reset/credential rotation (`PROPOSED`).
- **Detailed Operations**: Validate credentials; issue role-scoped session token; block inactive trainers/members immediately; verify member identity prior to loading personal-page endpoints.
- **Inputs Required**: Login identifier, password / OTP / signed token, trainer account details (name, contact, permission flags, status).
- **Expected Outputs**: Authenticated session scoped to role (`Owner`, `Trainer`, or `Member`), error feedback on failed login, updated trainer account list.
- **Related Modules**: `MOD-02`, `MOD-03`, `MOD-15`, `MOD-29`.
- **Important Business Rules**:
  - Members must never access Owner or Trainer dashboard routes or other members' records.
  - Deactivating a user revokes access immediately without deleting historical records.
- **Functional Requirement IDs**: `FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-003`, `FR-AUTH-004`, `FR-AUTH-005`.

---

### Module 2: Dashboard (`MOD-02`)
- **Classification**: `CONFIRMED` (Operational summary views); `PROPOSED` (Specific widget layout).
- **Purpose**: Provide the Owner and Trainers with a clear, daily operational command centre for gym-floor management.
- **Users Involved**: Owner, Trainer.
- **Main Features**:
  - Active/inactive member summary and today's attendance overview (`PROPOSED`).
  - Pending action queues: member holiday requests awaiting review, schedule adjustments pending approval, strength progression suggestions awaiting trainer approval, draft monthly reports awaiting review.
  - Quick links to member search, daily attendance marking, and WhatsApp delivery status alerts (`PROPOSED`).
- **Detailed Operations**: Aggregate daily counts scoped to trainer visibility (`PC-003` pending); surface actionable items requiring trainer decision.
- **Inputs Required**: Logged-in user role and visibility scope, current date/time zone.
- **Expected Outputs**: Real-time summary cards, pending approval lists, and direct navigation links to member records.
- **Related Modules**: `MOD-01`, `MOD-03`, `MOD-12`, `MOD-13`, `MOD-14`, `MOD-18`, `MOD-24`, `MOD-28`.
- **Important Business Rules**:
  - Dashboard data must respect trainer member-visibility permissions (`PC-003`).
  - Members cannot access this module under any circumstance.
- **Functional Requirement IDs**: `FR-AUTH-002`, `FR-ATT-003`, `FR-STR-003`, `FR-REP-003`.

---

### Module 3: Member Registration and Management (`MOD-03`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Maintain complete member profiles, onboarding data, and historical lifecycles from registration through ongoing training or deactivation.
- **Users Involved**: Owner, Trainer (Member views restricted summary on `MOD-15`).
- **Main Features**:
  - Comprehensive member onboarding form (full name, mobile number, joining date, age/DOB, height, initial weight, fitness goal, fitness level, food preference, health info, allergies/dietary restrictions, initial measurements, initial photos, WhatsApp consent/preferences).
  - Member search, filtering (status, goal, beginner vs. regular), and unified profile view.
  - Profile editing and Active/Inactive status toggling.
- **Detailed Operations**: Validate and save new member record; create baseline weight/measurement/photo entries; update editable fields while preserving historical snapshots; deactivate/reactivate member.
- **Inputs Required**: Member personal, physical, goal, dietary, health, consent, and baseline media/measurement inputs.
- **Expected Outputs**: Unique Member ID, unified member profile page with historical tabs, updated search directory.
- **Related Modules**: `MOD-01`, `MOD-04`, `MOD-08`, `MOD-20`, `MOD-21`, `MOD-22`, `MOD-27`.
- **Important Business Rules**:
  - **Historical Records**: Deactivating or editing a member must never erase historical workouts, diets, logs, weights, measurements, or photos.
  - WhatsApp consent must be explicitly recorded prior to automated messaging.
- **Functional Requirement IDs**: `FR-MEM-001`, `FR-MEM-002`, `FR-MEM-003`, `FR-MEM-004`, `FR-MEM-006`.

---

### Module 4: Fitness Goal Management (`MOD-04`)
- **Classification**: `CONFIRMED`.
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
- **Purpose**: Maintain a central, reusable repository of gym exercises with instructions and safety guidance for consistent workout building.
- **Users Involved**: Owner, Trainer (per permissions), Member (read-only on assigned workouts).
- **Main Features**:
  - Exercise catalogue supporting categories: Chest, Back, Shoulders, Biceps, Triceps, Legs, Core, Cardio, Full Body.
  - Detailed fields: exercise name, category, target muscle, instructions, difficulty level, safety guidance, linked demonstration photo and video.
  - Search and filter by category, target muscle, and difficulty level (`PROPOSED`).
- **Detailed Operations**: Create/edit exercise entries; link media from `MOD-06`; reference exercises into templates (`MOD-07`, `MOD-08`) and individual custom plans (`MOD-11`).
- **Inputs Required**: Exercise metadata, category, target muscle, step-by-step instructions, difficulty level, safety notes, media assets.
- **Expected Outputs**: Searchable exercise library; reusable exercise IDs referenced across plans.
- **Related Modules**: `MOD-06`, `MOD-07`, `MOD-08`, `MOD-11`, `MOD-15`.
- **Important Business Rules**:
  - **Common Templates / Central Assets**: Exercises are shared assets; removing an exercise from an individual member plan never removes it from the central library.
- **Functional Requirement IDs**: `FR-EXL-001`, `FR-EXL-002`, `FR-EXL-003`.

---

### Module 6: Exercise Photograph and Video Management (`MOD-06`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-005` media provider, `PC-015` WhatsApp video vs. link).
- **Purpose**: Store, organise, and serve reusable exercise demonstration photographs and videos efficiently without duplicate per-member uploads.
- **Users Involved**: Owner, Trainer (upload/manage), Member (view assigned demonstrations).
- **Main Features**:
  - Central media upload/linking for demonstration photos and videos tied to exercises in `MOD-05`.
  - Reusable media URLs/assets across templates, member personal pages, and WhatsApp demonstrations.
  - Media preview and format/size validation (`PROPOSED`).
- **Detailed Operations**: Upload image/video to private/controlled cloud object storage; attach asset ID to exercise record; generate authorised playback/image links for member personal page and WhatsApp.
- **Inputs Required**: Image file (e.g., JPEG/PNG/WebP `PROPOSED`) or video file/reference, associated Exercise ID.
- **Expected Outputs**: Stored media object, preview thumbnail, secure playback/delivery URL.
- **Related Modules**: `MOD-05`, `MOD-07`, `MOD-08`, `MOD-15`, `MOD-26`.
- **Important Business Rules**:
  - Demonstration media must be stored once and reused across all plans and members.
  - Content ownership/source must be confirmed (`PC-005`).
- **Functional Requirement IDs**: `FR-EXL-002`, `FR-WA-002`.

---

### Module 7: Goal-Based Workout Templates (`MOD-07`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-006` template content supplier).
- **Purpose**: Provide reusable, gym-standard workout plan blueprints tailored to each fitness goal and fitness level.
- **Users Involved**: Owner, Trainer (per permissions).
- **Main Features**:
  - Multiple templates per fitness goal (`Muscle Gain`, `Fat Loss`, `Weight Gain`) and fitness level (e.g., Beginner, Intermediate, Advanced `PROPOSED` labels).
  - Day-wise exercise structure specifying: workout day, exercise (from `MOD-05`), target muscle group, sets, repetitions, recommended weight (where applicable), exercise duration (where applicable), rest interval, instructions, demonstration photo/video, safety instructions.
  - Template duplication/cloning (`PROPOSED`) for rapid template authoring.
- **Detailed Operations**: Create/edit/archive workout templates in dashboard; select template during member onboarding or plan renewal.
- **Inputs Required**: Template name, fitness goal, fitness level, workout days, exercise entries and parameters.
- **Expected Outputs**: Saved common workout template ready for assignment.
- **Related Modules**: `MOD-04`, `MOD-05`, `MOD-06`, `MOD-11`.
- **Important Business Rules**:
  - **Common Templates**: Common workout templates must remain completely unaffected when a trainer customises an assigned plan for an individual member.
  - **Member Restriction**: Members cannot view or modify common templates.
- **Functional Requirement IDs**: `FR-WRK-001`, `FR-WRK-002`, `FR-WRK-003`.

---

### Module 8: 15-Day Beginner Programme (`MOD-08`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-008` single common vs. goal-specific beginner templates).
- **Purpose**: Provide a dedicated 15-day onboarding programme separate from regular workout programmes to safely introduce newly registered beginners to foundational exercises and rest pacing.
- **Users Involved**: Owner, Trainer, Beginner Member (view/log via `MOD-15`).
- **Main Features**:
  - Day-wise structured schedule spanning Day 1 through Day 15, including built-in rest days and gradual progression of basic exercises.
  - Full exercise details, demonstration photos/videos, instructions, and safety guidance.
  - Individual customisation of the 15-day schedule by trainers for specific beginners.
  - Completion tracking and transition workflow to assign a regular goal-based workout plan after Day 15 assessment.
- **Detailed Operations**: Assign 15-day programme to new beginner; customise individual days/exercises if needed; track daily completion; mark programme completed and transition member to `MOD-07`/`MOD-11` regular plan.
- **Inputs Required**: Member ID, beginner template selection, any day-level customisations, post-15-day trainer assessment and next regular plan selection.
- **Expected Outputs**: Active 15-day member schedule, day-by-day checklist on member personal page, preserved 15-day history upon graduation.
- **Related Modules**: `MOD-03`, `MOD-05`, `MOD-06`, `MOD-07`, `MOD-11`, `MOD-15`.
- **Important Business Rules**:
  - Distinct from regular recurring split templates (`MOD-07`).
  - **Common Templates vs. Member-Specific Plans**: Customising a beginner's 15-day plan must not modify the master 15-day template(s).
  - **Historical Records**: Upon transitioning to a regular workout plan, all 15-day logs remain preserved.
- **Functional Requirement IDs**: `FR-WRK-005`, `FR-WRK-006`, `FR-WRK-003`, `FR-WRK-004`.

---

### Module 9: Diet Template Management (`MOD-09`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-007`, `PC-019` diet content approval).
- **Purpose**: Create and manage standard gym-approved diet templates with structured meal slots and optional nutritional details.
- **Users Involved**: Owner, Trainer (per permissions).
- **Main Features**:
  - Structured meal slots: Breakfast, Lunch, Evening Snacks, Dinner, optional Pre-Workout Meal, optional Post-Workout Meal.
  - Food items, recommended quantities, preparation/timing notes, and optional nutrition values (calories/macros if available).
  - Template categorisation by fitness goal and food preference (`MOD-10`).
- **Detailed Operations**: Create/edit/archive common diet templates; copy templates when assigning to members.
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
- **Purpose**: Ensure dedicated template and assignment support across all six Goal × Food Preference combinations.
- **Users Involved**: Owner, Trainer, Member (view own assigned diet if enabled).
- **Main Features**:
  - Explicit 6-cell matrix support:
    - Muscle Gain + Vegetarian / Non-Vegetarian
    - Fat Loss + Vegetarian / Non-Vegetarian
    - Weight Gain + Vegetarian / Non-Vegetarian
  - Filtering by member's recorded food preference (`MOD-03`) and allergy/health alerts (`MOD-27`).
- **Detailed Operations**: Match member's goal and food preference to compatible templates; prevent accidental assignment of Non-Vegetarian templates to Vegetarian members without explicit override warning (`PROPOSED`).
- **Inputs Required**: Member fitness goal, food preference, allergies/restrictions.
- **Expected Outputs**: Filtered list of compatible Veg/Non-Veg diet templates and member diet view.
- **Related Modules**: `MOD-03`, `MOD-04`, `MOD-09`, `MOD-11`, `MOD-27`.
- **Important Business Rules**:
  - Must respect recorded allergies, dietary preferences, and health restrictions.
- **Functional Requirement IDs**: `FR-DIET-001`, `FR-DIET-003`.

---

### Module 11: Trainer Plan Customisation (`MOD-11`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Empower trainers to tailor workout and diet plans to each member's unique ability, schedule, injuries, allergies, and preferences while keeping templates intact and preserving plan history.
- **Users Involved**: Owner, Trainer.
- **Main Features**:
  - Assign predefined workout/diet template to a member or create a completely customised workout/diet plan from scratch.
  - Workout editing: add, remove, or replace exercises; adjust sets, reps, recommended weight, exercise duration, rest intervals, and workout days.
  - Diet editing: modify meals, food items, quantities, and optional pre/post-workout meals with member allergy/health warnings displayed.
  - Plan version history viewer showing current and previously assigned plans.
- **Detailed Operations**: Clone template into a versioned `MemberPlan` record; apply trainer edits; archive superseded plan version with end date when a new plan becomes active.
- **Inputs Required**: Member ID, source template ID (optional for custom), edited workout/diet structure, effective start date.
- **Expected Outputs**: Active **Member-Specific Plan**, archived **Historical Record** of prior plans, updated member view (`MOD-15`).
- **Related Modules**: `MOD-05`, `MOD-07`, `MOD-08`, `MOD-09`, `MOD-10`, `MOD-15`, `MOD-27`.
- **Important Business Rules**:
  - **Common Templates vs. Member-Specific Plans**: Edits here never alter `MOD-07`, `MOD-08`, or `MOD-09` templates.
  - **Historical Records**: Superseded plans must be retained permanently for historical log integrity.
- **Functional Requirement IDs**: `FR-WRK-002`, `FR-WRK-003`, `FR-WRK-004`, `FR-DIET-003`, `FR-DIET-004`.

---

### Module 12: Attendance Management (`MOD-12`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Record and track accurate daily member attendance without misclassifying scheduled rest days or approved holidays as unexcused absences.
- **Users Involved**: Owner, Trainer.
- **Main Features**:
  - Daily attendance register supporting four statuses: `Present`, `Absent`, `Approved leave`, `Scheduled rest day`.
  - Pre-population of `Scheduled rest day` and `Approved leave` based on the member's active schedule and approved holidays (`PROPOSED`).
  - Individual and monthly attendance calendar/summary per member.
- **Detailed Operations**: Mark daily status per active member; update monthly attendance counters; feed attendance consistency metrics into `MOD-18` and `MOD-24`.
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
- **Purpose**: Allow members to self-report planned holidays from their personal page and allow trainers to review and approve/reject them.
- **Users Involved**: Member (submit/view), Trainer, Owner (review/approve/reject).
- **Main Features**:
  - Member holiday request form (single date or date range, optional note) on `MOD-15`.
  - Request status tracking (`Pending`, `Approved`, `Rejected`).
  - Trainer review queue on `MOD-02` with approve/reject actions.
- **Detailed Operations**: Member submits request → status set to `Pending` → Trainer reviews → on Approval, dates become `Approved leave` in `MOD-12` and trigger `MOD-14` schedule adjustment suggestion; confirmation sent via `MOD-26`/`MOD-28`.
- **Inputs Required**: Member ID, holiday date(s), optional reason, trainer decision and remarks.
- **Expected Outputs**: Updated holiday request status, `Approved leave` attendance entry, trigger for schedule review.
- **Related Modules**: `MOD-02`, `MOD-12`, `MOD-14`, `MOD-15`, `MOD-26`, `MOD-28`.
- **Important Business Rules**:
  - **Trainer-Approved Changes**: A member-submitted holiday is a request until reviewed/approved by a trainer (unless configured otherwise per `PC-010`).
- **Functional Requirement IDs**: `FR-ATT-002`, `FR-ATT-003`, `FR-WA-002`.

---

### Module 14: Workout Schedule Adjustment (`MOD-14`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Detect missed workouts caused by holidays and assist trainers in adjusting the member's upcoming workout sequence safely.
- **Users Involved**: Trainer, Owner (approve/modify), Member (view updated schedule).
- **Main Features**:
  - Automatic detection of missed workout days resulting from approved holidays (`MOD-13`).
  - Intelligent adjustment suggestions (e.g., shifting split sequence forward, skipping low-priority accessory day, or inserting recovery buffer) respecting muscle recovery and trainer-defined scheduling rules.
  - Trainer override/edit and explicit approval before publishing to member.
  - Clear "Next Workout" indicator on the member personal page (`MOD-15`).
- **Detailed Operations**: Compare approved holiday dates against member's active workout calendar; generate proposed shifted schedule respecting rest rules; present diff to trainer; publish upon trainer approval and notify member.
- **Inputs Required**: Member's active plan, approved holiday date(s), gym recovery/scheduling rules, trainer approval/edits.
- **Expected Outputs**: **Trainer-Approved** updated workout schedule, updated "Next Workout" display, notification trigger.
- **Related Modules**: `MOD-11`, `MOD-12`, `MOD-13`, `MOD-15`, `MOD-26`.
- **Important Business Rules**:
  - **Trainer-Approved Changes**: System suggestions must never alter a member's active schedule without trainer approval.
  - Schedule adjustments must respect muscle recovery rules and rest days.
- **Functional Requirement IDs**: `FR-ATT-004`, `FR-ATT-005`, `FR-WA-002`.

---

### Module 15: Member Personal Page (`MOD-15`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-009` auth method, `PC-011` PDF visibility).
- **Purpose**: Provide each individual member with a clean, mobile-friendly, strictly isolated self-service portal for daily workouts, media guidance, logging, weight entry, holiday requests, and approved progress views.
- **Users Involved**: Member (strictly own record only).
- **Main Features**:
  - Today's assigned workout and "Next Workout" schedule banner (plus rest day view).
  - Inline access to exercise demonstration photos and videos (`MOD-06`).
  - Diet plan view (if enabled for member view).
  - Interactive Daily Workout Checklist (`MOD-16`) and Set/Rep/Weight logging (`MOD-17`).
  - Estimated calories burned summary (`MOD-19`).
  - Body weight entry and personal weight trend (`MOD-20`).
  - Holiday request submission and status tracker (`MOD-13`).
  - Personal progress & monthly PDF report viewer (if enabled per `PC-011`).
- **Detailed Operations**: Authenticate member (`MOD-01`); fetch strictly scoped data for that `member_id`; accept self-service inputs tagged as `Member-Entered`.
- **Inputs Required**: Member authentication credential/token (`PC-009`), member actions (set ticks, actuals, weight, holiday dates).
- **Expected Outputs**: Mobile-optimised UI displaying strictly personal data; persisted member logs.
- **Related Modules**: `MOD-01`, `MOD-06`, `MOD-13`, `MOD-14`, `MOD-16`, `MOD-17`, `MOD-19`, `MOD-20`, `MOD-25`.
- **Important Business Rules**:
  - Strict isolation: no access to dashboard, other members, common templates, editing trainer observations, or self-approving progressions.
- **Functional Requirement IDs**: `FR-AUTH-002`, `FR-AUTH-003`, `FR-LOG-001`, `FR-ATT-002`, `FR-WGT-001`.

---

### Module 16: Daily Workout Checklist (`MOD-16`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Enable members to explicitly tick each assigned set as completed or skipped during or after a workout session and compute accurate session completion rates.
- **Users Involved**: Member (mark sets), Trainer, Owner (review completion metrics).
- **Main Features**:
  - Per-exercise, per-set completion checkboxes (e.g., Set 1: Completed, Set 2: Completed, Set 3: Not Completed / Skipped).
  - Session summary showing total assigned sets, total completed sets, incomplete sets, and workout completion percentage.
- **Detailed Operations**: Render assigned sets from active workout day; record explicit user ticks (`Completed` / `Skipped` / `Not Completed`); calculate completion percentage for session and month.
- **Inputs Required**: Active workout session, explicit set checkbox states.
- **Expected Outputs**: **Member-Entered** per-set status records, calculated completion percentage on member and trainer views.
- **Related Modules**: `MOD-15`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-24`.
- **Important Business Rules**:
  - Opening the daily workout page must **never** automatically mark any set or workout as completed.
- **Functional Requirement IDs**: `FR-LOG-001`, `FR-LOG-002`, `FR-LOG-004`.

---

### Module 17: Exercise Set and Repetition Tracking (`MOD-17`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Capture granular actual performance—weight lifted, repetitions completed, workout duration, and difficulty feedback—to build an accurate exercise-wise performance history.
- **Users Involved**: Member (enter actuals), Trainer, Owner (review/enter if assisting member).
- **Main Features**:
  - Inputs per set/exercise for: actual repetitions completed, actual weight lifted, completed vs. skipped state, session/exercise duration, optional difficulty feedback.
  - Exercise-wise chronological performance history view (e.g., Bench Press sessions over time).
- **Detailed Operations**: Pre-fill recommended targets as visual hints (`PROPOSED`) without auto-committing until confirmed/submitted; save actuals with timestamp and plan version reference.
- **Inputs Required**: Actual weight, actual reps, duration, completion status, optional difficulty rating/note.
- **Expected Outputs**: **Historical Record** of exercise performance feeding `MOD-18`, `MOD-19`, and `MOD-24`.
- **Related Modules**: `MOD-11`, `MOD-15`, `MOD-16`, `MOD-18`, `MOD-19`, `MOD-24`.
- **Important Business Rules**:
  - **Historical Records**: Recorded session logs remain permanently tied to the weights/reps performed on that date even if the workout plan changes later.
- **Functional Requirement IDs**: `FR-LOG-003`, `FR-LOG-004`, `FR-STR-001`.

---

### Module 18: Strength Progression (`MOD-18`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Analyse longitudinal exercise performance and generate safe, coach-approved progressive overload suggestions.
- **Users Involved**: System (analysis), Trainer, Owner (review/edit/approve).
- **Main Features**:
  - Longitudinal exercise progression chart/table (e.g., Session 1: 20 kg → Session 2: 20 kg → Session 3: 22.5 kg → Session 4: 25 kg).
  - Suggestion engine proposing increases in weight, repetitions, sets, or exercise difficulty based on previous performance, completed sets, actual reps, current strength, fitness level, attendance, recovery, and trainer notes.
  - Trainer review panel to **Approve**, **Modify & Approve**, or **Reject** each suggestion.
- **Detailed Operations**: Evaluate recent exercise logs against progression thresholds; create `Pending` progression suggestion; await trainer decision; upon approval, update the member's active plan (`MOD-11`) while archiving the prior version.
- **Inputs Required**: Historical performance logs (`MOD-17`), attendance/recovery (`MOD-12`), fitness level (`MOD-03`), trainer observations, trainer approval action.
- **Expected Outputs**: Explainable progression suggestion queue; **Trainer-Approved** updates to member's workout targets.
- **Related Modules**: `MOD-02`, `MOD-11`, `MOD-12`, `MOD-17`, `MOD-24`.
- **Important Business Rules**:
  - **Trainer-Approved Changes**: The system must **never** automatically increase weights, sets, or intensity solely because a member ticked completed sets. Trainer approval is strictly mandatory.
  - Members cannot approve their own progression suggestions.
- **Functional Requirement IDs**: `FR-STR-001`, `FR-STR-002`, `FR-STR-003`.

---

### Module 19: Estimated Calorie Tracking (`MOD-19`)
- **Classification**: `CONFIRMED` (Requirement & disclaimer); `PROPOSED` (MET formula structure, exact constants `PENDING` `PC-022`).
- **Purpose**: Provide members and trainers with approximate per-workout and monthly estimated calories burned, clearly distinguished from exact clinical measurements.
- **Users Involved**: Member (view), Trainer, Owner (view).
- **Main Features**:
  - Post-workout estimated calorie display on `MOD-15`.
  - Workout-level and monthly estimated calorie summaries on dashboard and monthly reports (`MOD-24`, `MOD-25`).
  - Clear "Estimated" badge and methodology tooltip/note.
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
- **Purpose**: Record member-entered and trainer-verified body weight readings over time and visualise weight trends.
- **Users Involved**: Member (enter/view own), Trainer, Owner (enter trainer-verified/view history).
- **Main Features**:
  - Weight entry recording Member ID, weight value, date & time, and entry source (`Member` vs. `Trainer-Verified`).
  - Summary metrics: starting weight, current weight, net weight change.
  - Weekly and monthly weight history table and weight progress graph (using Recharts `PROPOSED`).
- **Detailed Operations**: Save timestamped weight reading with immutable source tag; compute deltas against starting weight and prior periods; plot chronological graph distinguishing member vs. trainer entries.
- **Inputs Required**: Member ID, body weight (kg), timestamp, entry source (`Member` or `Trainer`).
- **Expected Outputs**: **Member-Entered** or **Trainer-Verified** weight record, historical table, progress graph.
- **Related Modules**: `MOD-03`, `MOD-15`, `MOD-19`, `MOD-21`, `MOD-24`, `MOD-25`.
- **Important Business Rules**:
  - **Historical Records**: New weight entries append to history; starting weight and prior readings are never overwritten.
  - Must clearly distinguish member-entered readings from trainer-verified measurements.
- **Functional Requirement IDs**: `FR-WGT-001`, `FR-WGT-002`.

---

### Module 21: Monthly Body Measurements (`MOD-21`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Track monthly anatomical measurements to evaluate body composition changes beyond scale weight alone.
- **Users Involved**: Trainer, Owner (record/view), Member (view own if enabled).
- **Main Features**:
  - Standard monthly fields: Weight, Waist, Chest, Arms, Thighs.
  - Configurable additional custom measurement fields required by the gym (`MOD-29`, `PC-022`).
  - Historical measurement table, month-to-month deltas, and trend comparison graphs.
- **Detailed Operations**: Record dated monthly measurement entry; compute change vs. baseline and previous month; display graphs and tables in member profile and monthly PDF report.
- **Inputs Required**: Member ID, measurement month/date, Weight, Waist, Chest, Arms, Thighs, optional custom fields.
- **Expected Outputs**: Timestamped **Historical Record** of body measurements, comparison table, trend graphs.
- **Related Modules**: `MOD-03`, `MOD-20`, `MOD-24`, `MOD-25`, `MOD-29`.
- **Important Business Rules**:
  - Treated as sensitive personal data with restricted access.
  - Historical measurement records must be preserved across all months.
- **Functional Requirement IDs**: `FR-PRO-003`, `FR-MEM-004`, `FR-REP-004`.

---

### Module 22: Monthly Progress Photographs (`MOD-22`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Securely capture and archive three standardised monthly transformation photographs (Front, Side, Back) per member.
- **Users Involved**: Trainer, Owner (upload/view), Member (view own if enabled).
- **Main Features**:
  - Monthly photo set upload with three dedicated slots: `Front`, `Side`, `Back`.
  - Association with Member ID, target month/year, and upload metadata.
  - Private cloud object storage with authenticated/signed access only.
- **Detailed Operations**: Validate image upload; store privately in cloud object storage; save encrypted/private storage key against `(member_id, month, angle)`; serve only via authorised short-lived URLs.
- **Inputs Required**: Member ID, month/year, Front/Side/Back image files, consent verification.
- **Expected Outputs**: Privately stored monthly photo set linked to member timeline.
- **Related Modules**: `MOD-03`, `MOD-23`, `MOD-24`, `MOD-25`, `MOD-26`.
- **Important Business Rules**:
  - **Privacy**: Photographs are strictly private; never publicly accessible or shared with other members.
  - **Historical Records**: Uploading a new month's photos must never overwrite prior months.
- **Functional Requirement IDs**: `FR-PRO-001`, `FR-PRO-002`, `NFR-SEC-003`.

---

### Module 23: Previous and Current Photo Comparison (`MOD-23`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Enable trainers, the owner, and authorised members to visually compare transformation progress across any two selected months.
- **Users Involved**: Owner, Trainer, Member (own photos only, if enabled).
- **Main Features**:
  - Dual month selector (Month A vs. Month B) for any recorded months.
  - Synchronised side-by-side layout displaying Front vs. Front, Side vs. Side, and Back vs. Back.
  - Graceful handling when one angle is missing for a selected month (`PROPOSED`).
- **Detailed Operations**: Fetch authorised signed URLs for both selected months; render paired comparison layout alongside corresponding weight/measurement summaries (`PROPOSED`).
- **Inputs Required**: Member ID, Month A, Month B.
- **Expected Outputs**: Side-by-side private visual comparison screen.
- **Related Modules**: `MOD-21`, `MOD-22`, `MOD-24`, `MOD-25`.
- **Important Business Rules**:
  - Enforces the same strict privacy and ownership boundaries as `MOD-22`.
- **Functional Requirement IDs**: `FR-PRO-002`, `NFR-SEC-003`.

---

### Module 24: Monthly Performance Analysis (`MOD-24`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Automatically compile a multi-dimensional end-of-month performance summary and generate factual, editable observation drafts explaining member results objectively.
- **Users Involved**: System (compile/draft), Trainer, Owner (review/edit/approve).
- **Main Features**:
  - Six analytical pillars:
    1. **Attendance Analysis** (scheduled, attended, absences, approved holidays, planned rest days).
    2. **Workout Completion Analysis** (assigned vs. completed exercises, assigned/completed/incomplete sets, completion %).
    3. **Strength Analysis** (previous vs. current exercise weights/reps and improvements).
    4. **Body Progress Analysis** (initial vs. current weight, weight delta, measurements, photo links).
    5. **Calorie Analysis** (estimated per-workout and monthly calorie totals where data exists).
    6. **Consistency Analysis** (attendance consistency, workout completion consistency, holiday frequency, incomplete workout frequency, weight logging regularity).
  - Factual observation draft generator supporting Marathi and English templates (e.g., positive consistency vs. high holidays/incomplete sets narratives provided by owner).
  - Trainer editing workspace for observations, comments, and next-month suggestions.
- **Detailed Operations**: Aggregate monthly data across `MOD-12`, `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-20`, `MOD-21`, `MOD-22`; generate factual draft text; hold in `Draft` status until trainer edits and approves.
- **Inputs Required**: Member ID, target month/year, logged monthly activity, trainer edits/comments/suggestions.
- **Expected Outputs**: Approved monthly analysis dataset ready for `MOD-25`.
- **Related Modules**: `MOD-12`, `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-20`, `MOD-21`, `MOD-22`, `MOD-25`.
- **Important Business Rules**:
  - Must distinguish recorded data from trainer interpretation.
  - Must **never** make unsupported medical claims or claim attendance alone caused weight loss/gain.
  - **Trainer-Approved Changes**: Observations must be reviewable and editable by a trainer before report finalisation.
- **Functional Requirement IDs**: `FR-REP-001`, `FR-REP-002`, `FR-REP-003`.

---

### Module 25: PDF Progress Reports (`MOD-25`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-011` member portal PDF visibility, `PC-016` WhatsApp PDF attachment vs. link).
- **Purpose**: Generate professional, downloadable 12-section monthly PDF progress reports for trainer records and approved WhatsApp sharing.
- **Users Involved**: Owner, Trainer (generate/approve/download/share), Member (receive via WhatsApp; view on `MOD-15` pending `PC-011`).
- **Main Features**:
  - Complete 12-section layout: (1) Member info, (2) Starting & current weight, (3) Weight changes, (4) Body measurement comparisons, (5) Previous & current photos, (6) Attendance summary, (7) Holiday summary, (8) Workout completion summary, (9) Strength progression, (10) Estimated calorie info, (11) Trainer's comments, (12) Suggestions for next month.
  - Unicode/Devanagari (Marathi) and English PDF rendering.
  - Approval status (`Draft` vs. `Approved`).
- **Detailed Operations**: Render approved analysis (`MOD-24`) and private comparison images (`MOD-22`) into PDF via Node.js PDF library (`PROPOSED`); store privately; provide download and approved WhatsApp dispatch.
- **Inputs Required**: Approved `MOD-24` analysis record, member profile, selected comparison photos/measurements.
- **Expected Outputs**: Downloadable PDF file stored privately, dispatch trigger to `MOD-26`.
- **Related Modules**: `MOD-21`, `MOD-22`, `MOD-24`, `MOD-26`, `MOD-28`.
- **Important Business Rules**:
  - Cannot be sent to a member via WhatsApp before trainer approval.
  - Calorie values inside PDF must be explicitly labelled as estimates.
- **Functional Requirement IDs**: `FR-REP-004`, `FR-REP-005`, `NFR-USE-002`.

---

### Module 26: WhatsApp Automation (`MOD-26`)
- **Classification**: `CONFIRMED`; `PENDING` (`PC-012`–`PC-016`). *Proposed for Automation Release (`PROPOSED`).*
- **Purpose**: Automate and manage compliant member communications via the official WhatsApp Business Cloud API.
- **Users Involved**: System (scheduled sends), Owner (configure), Trainer (approve/trigger).
- **Main Features**:
  - Automated scheduled dispatches: daily workout messages, daily diet messages, monthly photo upload reminders.
  - Event/trainer-triggered dispatches: exercise demonstration photos/videos or links (`PC-015`), updated workout schedule notifications, holiday request confirmations, monthly progress summaries and PDF report links/attachments (`PC-016`).
  - Time zone alignment, opt-in consent check, active member check, and idempotent duplicate-send prevention.
- **Detailed Operations**: Evaluate schedule window and member consent; construct approved Meta template payload; call WhatsApp Business Cloud API; log result in `MOD-28`.
- **Inputs Required**: Consented active member list, member mobile number, approved Meta templates, scheduled/triggered payload data.
- **Expected Outputs**: Outbound WhatsApp messages delivered to member phones; log records in `MOD-28`.
- **Related Modules**: `MOD-03`, `MOD-06`, `MOD-13`, `MOD-14`, `MOD-22`, `MOD-25`, `MOD-28`, `MOD-29`.
- **Important Business Rules**:
  - Must use official WhatsApp Business Cloud API subject to Meta verification, template approval, consent, and applicable charges.
  - Must never send to deactivated or non-consented members, and must prevent duplicate sends.
- **Functional Requirement IDs**: `FR-WA-001`, `FR-WA-002`, `FR-WA-003`.

---

### Module 27: Health Information Management (`MOD-27`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Safely record relevant health conditions, allergies, dietary restrictions, member-provided readings, and trainer observations with strict privacy controls and non-medical boundaries.
- **Users Involved**: Owner, Trainer (record/view), Member (view/consent).
- **Main Features**:
  - Health condition fields (Diabetes, Blood Pressure, other conditions/injuries).
  - Allergies and dietary restrictions flags surfaced during diet planning (`MOD-10`, `MOD-11`).
  - Member-provided readings and trainer observations log.
  - Explicit consent tracking and visible medical disclaimer banners.
- **Detailed Operations**: Capture health data and consent at onboarding or updates; surface allergy/restriction badges in workout and diet assignment screens; restrict visibility to authorised roles.
- **Inputs Required**: Condition details, allergies, readings, trainer notes, consent confirmation.
- **Expected Outputs**: Restricted health profile section, planning warning indicators.
- **Related Modules**: `MOD-03`, `MOD-10`, `MOD-11`, `MOD-29`.
- **Important Business Rules**:
  - Treated as sensitive personal data with restricted access and required consent.
  - System must never diagnose diseases, prescribe treatment, or claim gym workouts cure medical conditions.
- **Functional Requirement IDs**: `FR-MEM-006`, `NFR-SEC-004`.

---

### Module 28: Notifications and Message History (`MOD-28`)
- **Classification**: `CONFIRMED`. *Proposed for Automation Release (`PROPOSED`).*
- **Purpose**: Provide full observability, delivery tracking, and manual retry controls for all WhatsApp messages sent by the system.
- **Users Involved**: Owner, Trainer.
- **Main Features**:
  - Searchable/filterable message log showing: Member, Message Type, Date/Time, Delivery Status (`Queued`, `Sent`, `Delivered`, `Read`, `Failed`), and Failure Details.
  - Webhook status listener updating delivery state from WhatsApp Cloud API.
  - Manual "Retry" action for failed messages and duplicate-prevention safeguards.
- **Detailed Operations**: Log outbound attempt; receive Meta webhook status updates; highlight failed deliveries on dashboard (`MOD-02`); allow trainer/owner to retry failed sends cleanly.
- **Inputs Required**: Outbound dispatch metadata, WhatsApp webhook callbacks, manual retry trigger.
- **Expected Outputs**: Complete audit log of communications, failure diagnostics, retried message execution.
- **Related Modules**: `MOD-02`, `MOD-13`, `MOD-14`, `MOD-25`, `MOD-26`.
- **Important Business Rules**:
  - Failed retries must not generate duplicate messages for already succeeded deliveries.
- **Functional Requirement IDs**: `FR-WA-004`, `NFR-REL-002`.

---

### Module 29: Settings and Access Management (`MOD-29`)
- **Classification**: `CONFIRMED`.
- **Purpose**: Allow the Gym Owner to configure global gym settings, trainer permissions, measurement fields, recovery/scheduling defaults, and WhatsApp integration settings.
- **Users Involved**: Owner (full control), Trainer (no access to global/WhatsApp settings).
- **Main Features**:
  - Gym profile and default time zone settings.
  - Trainer permission controls (`PC-003` member visibility scope, template/exercise edit rights).
  - Configurable body measurement fields (`MOD-21`) and recovery/scheduling rules (`MOD-14`).
  - WhatsApp Business API configuration, default sending times (`PC-014`), and message language preferences (`PC-013`).
  - Feature visibility toggles (e.g., member diet/PDF access once confirmed per `PC-011`).
  - Audit log viewer for critical modifications (`PROPOSED`).
- **Detailed Operations**: Update configuration values; validate WhatsApp API connection; enforce updated rules across modules.
- **Inputs Required**: Configuration parameters, trainer permission flags, API credentials/settings.
- **Expected Outputs**: Persisted system settings, updated permission enforcement, audit trail entries.
- **Related Modules**: `MOD-01`, `MOD-14`, `MOD-21`, `MOD-26`.
- **Important Business Rules**:
  - Restricted exclusively to the **Owner** role.
- **Functional Requirement IDs**: `FR-SET-001`, `FR-SET-002`, `FR-AUTH-004`.
