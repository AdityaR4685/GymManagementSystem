# 04. Preliminary Project Timeline — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Preliminary Project Development Timeline — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-TIM-004 |
| **Version** | 1.2 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Reference Documents** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md), [02_Features.md](file:///d:/gym_management_system/Gym_Project_Documentation/02_Features.md), [03_User_Workflows.md](file:///d:/gym_management_system/Gym_Project_Documentation/03_User_Workflows.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial 10-week preliminary planning schedule for a two-developer team. |
| 1.1 | 2026-12-23 | Project Team (BA/PM) | Architecture correction: removed member website/personal-page tasks; reallocated effort to two-way WhatsApp integration, incoming message/media processing, validation, and trainer submission queues; added timeline feasibility warning. |
| 1.2 | 2026-12-23 | Project Team (BA/PM) | Added Member Subscription Lifecycle & Data Retention tasks (`MOD-30`): subscription status/expiry, immediate archival, retention countdown (`PC-025`–`PC-033`), reactivation, Redis + BullMQ scheduled permanent deletion, private storage purge, failure/retry monitoring, legal holds, and backup reconciliation; updated schedule contingency. |

---

## 2. Planning Disclaimer & Timeline Feasibility Review

> [!IMPORTANT]
> **Preliminary Planning Estimate — Not Guaranteed (`PROPOSED`)**: This 10-week roadmap is a **preliminary planning target** for a two-person development team undertaking its first commercial software project. It does **not** represent guaranteed calendar delivery dates or fixed individual hourly commitments.
>
> **Feasibility Assessment After Two-Way WhatsApp & Data Retention Scope Updates**:
> Combining **full two-way WhatsApp integration** with **Member Subscription Lifecycle, Restricted Archival, Reactivation, and Redis + BullMQ Scheduled Permanent Deletion** (covering PostgreSQL records, private cloud object storage purges, failure/retry handling, legal retention holds, minimal non-PII deletion audits, and backup restore reconciliation) substantially expands backend engineering, state-machine, and testing scope.
>
> Because this is a two-developer team's first commercial project, **the original 10-week preliminary target cannot be guaranteed and is unlikely to absorb both two-way WhatsApp edge cases and destructive-deletion safety testing without contingency**. Depending on Meta Business verification/template approval speed, interactive reply complexity (`PC-023`), timely resolution of retention policy clarifications (`PC-025`–`PC-033`), and UAT feedback, an additional **3–4 weeks of schedule contingency (`PROPOSED`)** is recommended before production launch.
>
> **The final project schedule depends directly on:**
> 1. Timely owner sign-off on Step 1 documentation and resolution of pending clarifications (`PC-001`–`PC-033`).
> 2. Availability of gym-approved workout templates, 15-day beginner routines, and Veg/Non-Veg diet plans (`PC-006`, `PC-007`, `PC-008`).
> 3. Availability of exercise demonstration photographs and videos (`PC-005`).
> 4. Official WhatsApp Business Account (WABA) setup, Meta Business verification, webhook setup, and template approval lead times (`PC-012`, `PC-013`).
> 5. Prompt client feedback during weekly/milestone reviews and User Acceptance Testing (UAT).

---

## 3. Team Structure & Responsibility Split (`PROPOSED`)

To ensure steady parallel progress across a two-developer team without single-point bottlenecks, responsibilities are structured cleanly between Frontend Focus, Backend Focus, and Shared Engineering Duties.

### 3.1 Frontend vs. Backend Focus

| Focus Area | Primary Scope (`PROPOSED` Technical Direction) |
|---|---|
| **Developer 1 — Frontend & UX Focus (Private Website Only)** | Responsive Private Management Website for Owner & Authorised Trainers (React.js + Tailwind CSS): Role-Scoped Login & RBAC Guards (`MOD-01`), Operational Dashboard & Trainer Queues for Incoming WhatsApp Submissions (`MOD-02`), Member Profiles, Archive Directory, Reactivation & History (`MOD-03`, `MOD-30`), Exercise Library & Media Manager (`MOD-05`, `MOD-06`), Template & Custom Plan Editors (`MOD-07`–`MOD-11`), Attendance & Holiday/Schedule Review UIs (`MOD-12`–`MOD-14`), Strength Progression Review (`MOD-18`), Recharts Weight/Measurement Graphs (`MOD-20`, `MOD-21`), Side-by-Side Photo Comparison & Classification UI (`MOD-22`, `MOD-23`), Monthly Analysis Editor (`MOD-24`), Two-Way WhatsApp Message History & Retry UI (`MOD-28`), Retention Policy, Legal Hold & Deletion Monitoring UIs (`MOD-29`, `MOD-30`). |
| **Developer 2 — Backend, Data & Two-Way WhatsApp Focus** | Express.js REST API, PostgreSQL + Prisma Schema & Migrations, Redis + BullMQ Worker Infrastructure, Owner/Trainer Authentication & RBAC (`MOD-01`), Plan Cloning & Versioning (`MOD-11`), Schedule Adjustment & Progression Analysis (`MOD-14`, `MOD-18`), Calorie Estimation (`MOD-19`), Private Cloud Object Storage & Signed URLs (`MOD-06`, `MOD-22`), Node.js PDF Generation (`MOD-25`), **Member Subscription Lifecycle, Retention Countdown, Reactivation, Legal Holds, Scheduled Permanent Deletion Workers, Private Storage Purge & Minimal Audit (`MOD-30`)**, and **Two-Way WhatsApp Business Cloud API Integration (`MOD-15`, `MOD-26`, `MOD-28`)** covering outbound scheduler/templates, inbound webhooks, verified WhatsApp number member identification, member-specific conversation state, holiday/workout/weight validation & clarification, WhatsApp media download/storage, and failure/retry handling. |

### 3.2 Shared Developer Responsibilities
Both developers jointly share responsibility for:
- Step 1 documentation walkthrough and owner clarification sessions (`Week 1`).
- Git/GitHub branching, pull-request code reviews, and merge conflict resolution.
- API contract alignment (request/response schemas, validation rules, error codes).
- End-to-end integration testing, security/privacy verification, and UAT bug fixing (`Week 10`).
- Deployment readiness, database backup verification, trainer training, and client handover documentation.

---

## 4. Ten-Week Preliminary Development Plan (`PROPOSED`)

### Summary Roadmap Overview

| Week | Primary Theme | Key Modules Covered |
|---|---|---|
| **Week 1** | Requirement Finalisation & UI/UX + WhatsApp Conversation Design | Scope Lock, `PC-001`–`PC-033`, Website Wireframes (incl. Archive/Retention Views), WhatsApp Flow Design |
| **Week 2** | Architecture, DB Design (incl. Retention & BullMQ Setup), Repo & Auth | `MOD-01`, Infrastructure Foundation |
| **Week 3** | Member Management, Subscription Lifecycle/Archival, Health Info & RBAC | `MOD-02` (shell), `MOD-03`, `MOD-04`, `MOD-27`, `MOD-29`, `MOD-30` (lifecycle/archive) |
| **Week 4** | Exercise Library & Private Media Management | `MOD-05`, `MOD-06` |
| **Week 5** | Workout Templates, Diet Plans & 15-Day Beginner | `MOD-07`, `MOD-08`, `MOD-09`, `MOD-10` |
| **Week 6** | Plan Customisation, Attendance, Schedule Adjustment & WhatsApp Foundation | `MOD-11`, `MOD-12`, `MOD-13`, `MOD-14`, `MOD-15` / `MOD-26` (base) |
| **Week 7** | Two-Way WhatsApp Conversations: Holidays, Workout Logging, Weight & Progression | `MOD-15`–`MOD-20`, `MOD-28` (inbound logs) |
| **Week 8** | WhatsApp Progress Photos, Body Measurements, Photo Comparison & Monthly Analysis | `MOD-21`–`MOD-24`, `MOD-15` (media ingestion) |
| **Week 9** | PDF Reports, Outbound Scheduling, Retention Deletion Workers, Legal Holds & Retries | `MOD-25`, `MOD-26`, `MOD-28`, `MOD-30` (deletion/reactivation/backup policy) |
| **Week 10** | Integration, Security, Deletion/Restore Testing, E2E WhatsApp, UAT & Handover | All Modules (`MOD-01`–`MOD-30`) |

---

### Week 1: Requirement Finalisation, Owner Clarification, Documentation Approval & UI/UX Planning
- **Objectives**: Lock Step 1 requirements, resolve pending client decisions, align on proposed technical direction, and design private website wireframes and WhatsApp conversation scripts before writing application code.
- **Tasks**:
  - Conduct structured clarification workshop with the gym owner covering `PC-001` through `PC-033` (including trainer visibility `PC-003`, 15-day beginner structure `PC-008`, media source `PC-005`, WhatsApp readiness `PC-012`–`PC-016`, two-way reply format `PC-023`–`PC-024`, and **data retention period, countdown anchor, advance deletion notifications, archive visibility, legal holds, and backup retention `PC-025`–`PC-033`**).
  - Confirm proposed technology stack (including Redis + BullMQ) and hosting/storage/backup retention budget (`PC-021`, `PC-032`).
  - Incorporate owner feedback into `01_Requirements.md`, `02_Features.md`, `03_User_Workflows.md`, and `04_Project_Timeline.md`.
  - Create low/mid-fidelity UI wireframes for the Private Management Website (`MOD-02`, `MOD-03`, Archived Members & Deletion Monitoring `MOD-30`, Trainer Submission Review Queues) and Monthly PDF Report layout (`MOD-25`), plus structured WhatsApp conversation flowcharts.
  - Initiate Meta Business / WhatsApp Business Cloud API onboarding and webhook verification checklist early (`PC-012`) to minimise downstream delays.
- **Expected Deliverables**:
  - Signed-off Step 1 Documentation Suite (`v1.2` approved).
  - Resolved Pending Clarifications log (`PC-001`–`PC-033`).
  - Approved private website wireframes and WhatsApp message/conversation blueprints.
  - Confirmed technical stack and hosting plan.
- **Dependencies**: Owner availability for review meeting and decision sign-off.
- **Testing / Approval Criteria**: Formal written/documented approval from the Gym Owner on SRS, Scope, Wireframes, WhatsApp conversation flows, and Milestone Plan (**Milestone M1**).

---

### Week 2: Database Design, Project Setup, GitHub Setup & Owner/Trainer Authentication
- **Objectives**: Establish the engineering foundation, data model supporting full historical preservation and two-way WhatsApp state, and Owner/Trainer-only website authentication (`MOD-01`).
- **Tasks**:
  - **Shared**: Initialise GitHub repository, branch protection, PR workflow, environment variable standards, and repo structure.
  - **Backend**: Design relational PostgreSQL schema via Prisma covering Owner/Trainer users/roles, member profiles (with verified WhatsApp number and **subscription status, expiry/discontinuation/archive dates, retention policy reference, scheduled deletion date, and deletion status**), **central retention policies, reactivation history, deletion job state, legal retention holds, minimal non-PII deletion audit logs**, goal history, versioned plans, exercise library, attendance/holidays, set logs, weights, measurements, photos (with Front/Side/Back classification & review status), reports, audit logs, two-way WhatsApp message history, and member conversation state.
  - **Backend**: Configure **Redis + BullMQ** background job infrastructure (`PROPOSED`) alongside initial Prisma setup.
  - **Backend**: Implement secure Owner/Trainer login (`FR-AUTH-001`), password hashing (`NFR-SEC-001`), and session/JWT handling (confirming zero member login routes or accounts exist per `FR-AUTH-003`).
  - **Frontend**: Scaffold React + Tailwind CSS private management website, routing structure, Owner/Trainer Login screen, and protected route guards.
- **Expected Deliverables**:
  - Active GitHub repository with CI/linting baseline (`PROPOSED`).
  - Initial Prisma schema and database migrations.
  - Working Owner and Trainer website authentication endpoints and login screen.
- **Dependencies**: Week 1 sign-off (`M1`), especially `PC-004` (branch scope) and `PC-003` (trainer visibility).
- **Testing / Approval Criteria**: Successful login/logout tests for Owner and Trainer roles; verified rejection of invalid credentials and inactive trainer accounts (`FR-AUTH-005`); confirmed absence of any member web login surface.

---

### Week 3: Member Management, Subscription Lifecycle/Archival, Health Info & Roles/Permissions
- **Objectives**: Deliver complete Member Registration, Profile Management, **Subscription Status Handling & Member Archival (`MOD-30`)**, Fitness Goal History, Health Info privacy, and Owner-controlled Trainer/Role permissions on the private website (`MOD-02` shell, `MOD-03`, `MOD-04`, `MOD-27`, `MOD-29`, `MOD-30`).
- **Tasks**:
  - **Backend**: Implement Owner Trainer-Management APIs (`FR-AUTH-004`), strict RBAC middleware enforcing `PC-003` and `PC-030` member/archive visibility rules (`FR-AUTH-002`), Member CRUD/Search APIs (`FR-MEM-001`–`FR-MEM-003`), **Subscription Status Handling, Expiry/Discontinuation Transition, Archive State & Retention Date Calculation (`FR-RET-001`)**, Goal Change history API (`FR-MEM-005`), Health Information & Consent API (`FR-MEM-006`), and Audit Log writer (`FR-SET-002`).
  - **Frontend**: Build Dashboard navigation shell (`MOD-02`), Member Directory & Search, **Discontinue Subscription & Archived Members Read-Only View with Retention Countdown (`MOD-30`)**, Multi-section Member Registration Form (including verified WhatsApp number, subscription dates, & consent), Unified Member Profile with History tabs, Goal Change modal, Health Info tab (with medical disclaimer banner), and Owner Settings/Trainer Management views (`MOD-29`).
- **Expected Deliverables**:
  - Complete Member Registration, Search, Discontinuation, Restricted Archive View, Retention Date Calculation, and Goal Change functionality.
  - Owner Trainer-Management and RBAC permission controls.
- **Dependencies**: Week 2 authentication & database schema; `PC-003`, `PC-025`, `PC-026`, `PC-030` confirmations.
- **Testing / Approval Criteria**: Role isolation tests proving Trainers see only permitted active/archived members (`PC-003`, `PC-030`), Trainers cannot alter Owner-only settings (`HTTP 403`), discontinuing/expiring a member moves them into restricted archive cleanly while preserving historical records, and archived members are excluded from active daily rosters.

---

### Week 4: Exercise Library & Exercise Photograph and Video Management
- **Objectives**: Build the central reusable Exercise Library and private cloud object storage pipeline for demonstration photos and videos (`MOD-05`, `MOD-06`).
- **Tasks**:
  - **Backend**: Configure private cloud object storage client, file upload validation (type/size limits), signed URL / WhatsApp media delivery helpers (`NFR-SEC-003`), and Exercise Library CRUD/Filter APIs (`FR-EXL-001`–`FR-EXL-003`).
  - **Frontend**: Build Exercise Library list/filter views across all 9 categories (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Legs`, `Core`, `Cardio`, `Full Body`), Exercise creation/edit forms, and media upload/preview components for demonstration photos and videos.
  - **Shared**: Test reusable media linking so one uploaded exercise asset serves multiple plans and WhatsApp messages (`PC-015`) without duplication.
- **Expected Deliverables**:
  - Searchable Exercise Library with central photo and video upload/playback.
  - Cloud storage integration verified for demonstration media.
- **Dependencies**: Cloud storage credentials; initial sample exercise photos/videos (`PC-005`).
- **Testing / Approval Criteria**: Create exercises across categories with photo and video; verify media reuse across multiple plans without duplicate file storage (`FR-EXL-002`) and verify graceful fallback if media is large/slow.

---

### Week 5: Workout Templates, Diet Templates (Veg/Non-Veg) & 15-Day Beginner Programme
- **Objectives**: Implement all common template systems—Goal-Based Workout Templates (`MOD-07`), 15-Day Beginner Programme (`MOD-08`), and Goal × Veg/Non-Veg Diet Templates (`MOD-09`, `MOD-10`).
- **Tasks**:
  - **Backend**: Build APIs for Goal-Based Workout Templates (multi-level, day-wise exercises from `MOD-05`), 15-Day Beginner Programme master structure (`Day 1`–`Day 15` with rest days per `PC-008`), and Diet Templates supporting all 6 Goal × Veg/Non-Veg combinations with mandatory/optional meal slots (`FR-DIET-001`, `FR-DIET-002`).
  - **Frontend**: Build Template Management UIs for Workout Templates, 15-Day Beginner Programme builder, and Veg/Non-Veg Diet Template editor (including optional nutrition fields and allergy tag awareness).
  - **Shared**: Seed initial gym-supplied templates once received (`PC-006`, `PC-007`, `PC-008`).
- **Expected Deliverables**:
  - Complete Common Template management suite for Workouts, 15-Day Beginner Programme, and Veg/Non-Veg Diets.
- **Dependencies**: Week 4 Exercise Library; gym-supplied/approved workout, beginner, and diet templates (`PC-006`, `PC-007`, `PC-008`).
- **Testing / Approval Criteria**: Verify all 6 Diet Goal × Food Preference combinations; verify Day 1–15 beginner schedule creation (**Milestone M2 — Templates & Foundation Demo**).

---

### Week 6: Plan Customisation, Attendance, Schedule Adjustment & Two-Way WhatsApp Integration Foundation
- **Objectives**: Deliver individualised plan assignment/customisation, daily attendance, holiday/schedule adjustment review on the private website, and core two-way WhatsApp webhook + member identification infrastructure (`MOD-11`–`MOD-15`, `MOD-26`).
- **Tasks**:
  - **Backend (Plans & Attendance)**: Implement template-cloning & versioned member workout/diet assignment APIs (`FR-WRK-002`–`FR-WRK-004`, `FR-DIET-003`–`FR-DIET-004`), Beginner-to-Regular transition (`FR-WRK-006`), Daily Attendance APIs (`FR-ATT-001`), and Schedule Adjustment suggestion & trainer approval engine (`FR-ATT-004`, `FR-ATT-005`).
  - **Backend (Two-Way WhatsApp Foundation)**: Implement official WhatsApp Business Cloud API client, inbound webhook signature verification, duplicate `message_id` protection (`FR-WA-005`), **WhatsApp member identification** by verified phone number (`FR-WA-006`), **member-specific WhatsApp conversation state** manager, and Owner credential configuration (`FR-WA-009`).
  - **Frontend**: Build Trainer Plan Customisation workspace (showing member allergy/health warnings), Daily Attendance Register, Trainer Holiday & Schedule Adjustment review queue (`MOD-13`, `MOD-14`), and Owner WhatsApp Settings (`MOD-29`).
- **Expected Deliverables**:
  - Full plan cloning, customisation, and version history without altering common templates.
  - Working Attendance and Trainer-Approved Schedule Adjustment engine.
  - Verified inbound WhatsApp webhook pipeline with member identification and conversation state tracking.
- **Dependencies**: Week 5 templates; WABA webhook/credential readiness (`PC-012`); recovery/scheduling rules from Week 1.
- **Testing / Approval Criteria**: Verify customising a member plan leaves master templates unchanged; verify planned rest days are never marked absent; verify inbound webhook identifies registered members, ignores duplicate message IDs, and handles unrecognised numbers safely (`WF-015`).

---

### Week 7: Two-Way WhatsApp Workflows (Holidays, Workout Reporting, Weight Submission) & Strength Progression
- **Objectives**: Deliver incoming WhatsApp message processing & validation for member holiday requests, daily workout completion/actual weights & reps, body weight submissions, plus website Strength Progression review and Estimated Calorie tracking (`MOD-15`–`MOD-20`, `MOD-28`).
- **Tasks**:
  - **Backend (Two-Way WhatsApp Conversations & Validation)**:
    - **Holiday request handling**: Parse WhatsApp holiday requests, prompt for missing/ambiguous dates, confirm date, save `Pending` request (`FR-ATT-002`).
    - **Workout completion reporting**: Format daily workout messages (interactive buttons/lists or structured prompts per `PC-023`), process set completed/skipped, actual reps, actual weight lifted, duration, and difficulty feedback (`FR-LOG-001`–`FR-LOG-003`).
    - **Member weight submission**: Parse & validate WhatsApp weight messages (e.g., `"Today's weight 78.5 kg"` or structured fallback), confirm if needed, save `Member-WhatsApp` tagged weight, and send confirmation (`FR-WGT-001`).
    - **Message validation & error handling**: Implement `FR-WA-007` validation and clarification prompts for invalid/unrecognised replies without saving corrupt data.
  - **Backend (Analytics & Progression)**: Implement Exercise Performance History & Strength Progression suggestion engine with mandatory Trainer Approval (`FR-STR-001`–`FR-STR-003`) and Estimated Calories Burned calculator (`FR-LOG-005`).
  - **Frontend**: Build Trainer Submission Review views (`FR-WA-008`) for WhatsApp workout logs and holiday requests, Strength Progression approval panel (`MOD-18`), Estimated Calorie badges (`MOD-19`), and Weight History/Recharts graph distinguishing `Member-WhatsApp` vs. `Trainer-Verified` (`MOD-20`).
- **Expected Deliverables**:
  - Working two-way WhatsApp workflows for holidays, workout reporting, and weight submissions with validation/clarification.
  - Website Trainer review screens for submissions, strength progression approvals, weights, and estimated calories.
- **Dependencies**: Week 6 WhatsApp webhook foundation; `PC-023` (reply format), `PC-022` (calorie formula), and `PC-010` (approval rules).
- **Testing / Approval Criteria**: Test multi-step WhatsApp holiday, set/weight/rep, and body weight conversations; verify invalid/incomplete replies prompt clarification without saving bad data; verify delivering a workout never auto-completes sets; verify progression never applies without trainer approval (`WF-014`–`WF-026`, `WF-037`, `WF-038`).

---

### Week 8: WhatsApp Progress Photographs, Media Handling, Body Measurements, Photo Comparison & Monthly Analysis
- **Objectives**: Implement incoming WhatsApp progress photograph receipt & classification, private media handling, monthly body measurements, side-by-side photo comparison, and the six-pillar Monthly Performance Analysis engine (`MOD-21`–`MOD-24`, `MOD-15`).
- **Tasks**:
  - **Backend (WhatsApp Media Handling & Photo Receipt)**: Implement **progress photograph receipt** via WhatsApp (`FR-PRO-001`), **WhatsApp media handling** (authenticated media download from Meta API into private cloud object storage with zero public exposure per `NFR-SEC-003`), automatic association with `Member ID`, `Month`, `Upload date`, and `Review status`, plus interactive/text clarification when Front/Side/Back angle is unclear (`WF-028`).
  - **Backend (Measurements & Monthly Analysis)**: Implement Monthly Body Measurements APIs with custom fields (`FR-PRO-003`), dual-month signed URL photo comparison API (`FR-PRO-002`), and the Monthly Performance Analysis compiler & factual Marathi/English observation draft generator (`FR-REP-001`–`FR-REP-003`).
  - **Frontend**: Build Trainer Submitted Photos Review & Reclassification Queue + manual upload fallback (`MOD-22`), Two-Month Side-by-Side Photo Comparison view (`MOD-23`), Body Measurement tables & Recharts graphs (`MOD-21`), and Trainer Monthly Analysis Review & Observation Editor (`MOD-24`).
- **Expected Deliverables**:
  - Two-way WhatsApp monthly photo ingestion & Front/Side/Back classification flow.
  - Private photo review/comparison UI, measurement tracking, and 6-pillar Monthly Analysis editor.
- **Dependencies**: Week 7 workout/weight data; `PC-013` (observation language) and `PC-022` (custom measurement fields).
- **Testing / Approval Criteria**: Verify WhatsApp photos save privately with correct Member/Month/Angle metadata; verify unclear angles trigger WhatsApp clarification; verify trainers can reclassify or manually upload photos on website without overwriting prior months; verify Marathi UTF-8 text saves cleanly (**Milestone M3 — Website & Two-Way Core Complete**).

---

### Week 9: PDF Progress Reports, Scheduled Outbound Messages, Automatic Deletion & Reactivation (`MOD-25`, `MOD-26`, `MOD-28`, `MOD-30`)
- **Objectives**: Implement 12-section downloadable PDF reports delivered directly via WhatsApp, automated daily/monthly outbound scheduling, failure/retry handling, and **complete Member Retention, Reactivation, Scheduled Permanent Deletion, Legal Holds, and Minimal Audit Records** (`MOD-25`, `MOD-26`, `MOD-28`, `MOD-30`).
- **Tasks**:
  - **Backend (Reports & WhatsApp)**: Build Node.js PDF Progress Report generator covering all 12 required sections including Marathi/Devanagari font support (`FR-REP-004`, `FR-REP-005`). Complete automated WhatsApp scheduler (respecting `ACTIVE`-only status, time zones, opt-in consent, 24-hour vs. approved template windows, and duplicate-send prevention `FR-WA-001`–`004`, `009`), plus optional advance deletion notice job (`FR-RET-007`, `PENDING APPROVAL` `PC-027`–`PC-029`).
  - **Backend (Retention, Reactivation & Scheduled Permanent Deletion)**:
    - **Subscription expiry job**: Daily BullMQ scan transitioning expired memberships cleanly to `ARCHIVED` and cancelling routine pending WhatsApp jobs (`FR-RET-001`).
    - **Scheduled deletion jobs**: Daily BullMQ scanner + deletion worker verifying eligibility, preventing duplicate `PROCESSING` jobs, checking legal holds, and handling failures with safe retries (`FR-RET-002`, `FR-RET-005`).
    - **File-storage deletion**: Service deleting member private progress photos, member videos, WhatsApp media copies, and PDFs from cloud storage while strictly protecting shared `exercise-media/` assets (`FR-RET-003`).
    - **Database deletion & minimal audit records**: Ordered PostgreSQL transaction removing all eligible member records and PII webhook/message data without uncontrolled cross-table cascades, recording only a minimal non-PII deletion audit/reconciliation entry (`FR-RET-002`).
    - **Reactivation & Legal Holds**: Website-triggered member reactivation cancelling pending BullMQ deletion jobs and restoring history (`FR-RET-004`), plus Owner Legal Retention Hold creation/release (`PC-031`).
  - **Frontend**: Add PDF download/preview & direct WhatsApp dispatch (`MOD-25`), Two-Way WhatsApp Message History & Failed Retry UI (`MOD-28`), **Archived Member Reactivation workflow, Owner Retention Policy Settings, Legal Hold Controls, and Scheduled/Failed Deletion Monitoring Dashboard (`MOD-30`)**.
- **Expected Deliverables**:
  - Branded 12-section Monthly PDF Report generator with direct WhatsApp delivery.
  - Complete two-way WhatsApp scheduler, history log, and failure/retry workflow.
  - Complete Redis + BullMQ retention deletion engine, storage purge, reactivation flow, legal hold controls, and admin deletion monitoring.
- **Dependencies**: Week 8 Approved Monthly Analysis; external Meta Business verification & approved WhatsApp templates (`PC-012`–`PC-016`); finalised retention decisions (`PC-025`–`PC-033`).
- **Testing / Approval Criteria**: Verify PDF renders cleanly; verify archival halts daily WhatsApp sends; verify reactivation cancels pending deletion and preserves history; verify simulated retention expiry deletes PostgreSQL member PII + private storage files while leaving shared exercise media intact; verify failed storage deletion marks job `FAILED` (never `COMPLETED`) and retries safely (`WF-034`–`WF-056`).

---

### Week 10: Integration Testing, Security Testing, Deletion & Backup Testing, UAT, Deployment & Handover
- **Objectives**: Validate the private management website, two-way WhatsApp integration, and automated data retention/deletion lifecycle end-to-end, harden security/privacy, complete User Acceptance Testing (UAT) with the gym owner and trainers, deploy to production, and hand over cleanly.
- **Tasks**:
  - **Shared (End-to-End, Deletion & Two-Way WhatsApp Integration Testing)**:
    - Execute full E2E integration tests across all 56 workflows (`WF-001`–`WF-056`), including simulated and live sandbox two-way WhatsApp conversations and full subscription discontinuation → archive → reactivation vs. retention expiry → permanent DB + private cloud storage deletion cycles.
    - **Deletion & Backup Reconciliation Testing**: Execute dedicated **deletion testing** verifying no shared exercise media/templates are touched, partial storage failures trigger safe retries without false completion, legal holds block purges, minimal non-PII deletion audit entries retain zero personal info, and a **backup retention policy & restore reconciliation drill** (`WF-055`) prevents resurrected deleted records after restoring an older snapshot (`PC-032`).
  - **Shared (Security & Privacy Testing)**: Verify Owner vs. Trainer RBAC boundaries (including archive access `PC-030` and legal hold control `PC-031`), confirm zero member website routes/accounts exist, test private photo signed URL expiration/authorisation, verify WhatsApp webhook signature validation, enforce HTTPS, and validate Redis/BullMQ queue access (`NFR-SEC-001`–`NFR-SEC-005`, `NFR-REL-001`).
  - **Client + Team**: Conduct guided UAT with Gym Owner and Trainers using realistic gym data, discontinued/reactivated test profiles, and real WhatsApp test devices; resolve UAT defects and usability refinements.
  - **Shared**: Deploy private website, Redis + BullMQ workers, and WhatsApp webhook service to production VPS/cloud hosting, configure finite-retention automated database backups (`PC-032`), verify production WhatsApp webhooks, and seed approved templates/retention policy (`PC-025`).
  - **Shared**: Conduct practical Trainer & Owner training sessions (covering website operations, incoming submission review, photo reclassification, **subscription discontinuation, archive search, member reactivation, legal holds, and deletion failure review**, report approval, and WhatsApp failure/retry handling) and deliver operational handover documentation.
- **Expected Deliverables**:
  - Test execution, two-way WhatsApp integration, **deletion safety**, and security verification summary.
  - Signed UAT acceptance from Gym Owner (**Milestone M4 — Go-Live & Handover**).
  - Live production environment with verified finite-retention backups, reconciliation script, and monitoring.
  - Completed trainer training and handover guide.
- **Dependencies**: Resolution of all blocking UAT items; production hosting credentials, Redis, SSL, and live Meta WABA webhook verification; signed retention policy (`PC-025`–`PC-033`).
- **Testing / Approval Criteria**: Zero critical/high security, premature-deletion, or data-integrity defects open; shared exercise library verified untouched across deletion tests; backup restore + deletion reconciliation verified; all UAT scenarios signed off by Gym Owner; trainers able to execute daily workflows independently.

---

## 5. Milestone Approval Points (`PROPOSED`)

| Milestone | Target Timing | Gate Description & Required Sign-Off |
|---|---|---|
| **M1: Step 1 & Design Sign-Off** | End of Week 1 | Owner approves SRS (`v1.2`), Feature Catalogue, User Workflows, Private Website Wireframes (incl. Archive/Retention screens), WhatsApp Conversation Flows, Technical Direction, and resolves `PC-001`–`PC-033`. |
| **M2: Core Data & Templates Review** | End of Week 5 | Owner/Trainers verify Member Management, Subscription Archival/Archive Views (`PC-030`), Owner/Trainer RBAC, Exercise Library media reuse, Goal Templates, Veg/Non-Veg Diets, and 15-Day Beginner Programme on the private website. |
| **M3: Website Tracking & Two-Way WhatsApp Core Review** | End of Week 8 | Owner/Trainers verify Attendance, Holiday/Schedule Approvals, Two-Way WhatsApp Holiday/Workout/Weight/Photo Ingestion, Trainer Submission Queues, Strength Progression Approval, Photo Comparison, and Monthly Analysis. |
| **M4: UAT, Deletion Verification, Production Go-Live & Handover** | End of Week 10 *(Subject to 3–4 Week Contingency)* | Owner signs off UAT across PDF Reports, Full Two-Way WhatsApp Automation & Retries, **Retention/Reactivation/Deletion & Backup Reconciliation Testing**, Security/Privacy tests, Deployment, and Trainer Training. |

---

## 6. Known Project Risks & Mitigation Plan

| Risk ID | Risk Description | Likelihood | Impact | Mitigation Strategy |
|---|---|---|---|---|
| **RSK-001** | **Delayed Meta / WhatsApp Business Approval (`PC-012`)**: Meta business verification, webhook review, and template approvals can take longer than expected. | High | High | Start WABA verification and template submissions in Week 1; build and unit-test webhook/parser logic against mock payloads in Weeks 6–8 while awaiting Meta approval. |
| **RSK-002** | **Delayed Exercise Media or Workout/Diet Content (`PC-005`–`PC-008`)**: Gym-supplied photos, videos, or templates arrive late. | Medium | High | Request sample content in Week 1; build media/template modules with clear import/seeding UIs and placeholder test data during Weeks 4–5. |
| **RSK-003** | **Two-Way WhatsApp + Retention Deletion Complexity & First Commercial Project Variance**: Multi-step conversation edge cases plus destructive scheduled database/storage deletion, reactivation cancellation, legal holds, and backup reconciliation add high engineering and QA weight for a two-developer team's first commercial build. | High | High | Treat 10 weeks as an unguaranteed preliminary baseline; build structured interactive/guided replies (`PC-023`) with strict validation fallback (`WF-038`), design idempotent BullMQ deletion manifests tested on staging before touching production, enforce weekly demos, and reserve a 3–4 week contingency buffer. |
| **RSK-004** | **Scope Creep During Development**: Additional requests (e.g., fee collection, expiry reminders, wearables, or re-requesting a member web portal) added mid-build. | Medium | High | Maintain strict `OUT OF SCOPE` boundary documented in `01_Requirements.md`; log new requests into a formal Phase 2 backlog rather than absorbing them into the baseline target. |
| **RSK-005** | **Privacy Leak of Member Photos/Health Data or Accidental Premature/Over-Broad Deletion**: Misconfigured cloud storage bucket exposing sensitive photos, OR a deletion bug purging active members or shared exercise library assets. | Low | Critical | Enforce private-only cloud object storage buckets (no public read), short-lived signed URLs, explicit member-prefix allowlists during deletion (`WF-051`), no uncontrolled SQL `CASCADE` across shared tables, live reactivation/hold pre-flight guards (`WF-049`), and dedicated Week 10 security & deletion verification. |
| **RSK-006** | **Marathi / Devanagari PDF & WhatsApp Parsing Issues**: Missing Unicode fonts in PDF generation or mixed-language WhatsApp replies failing text parsing. | Medium | Medium | Test UTF-8 Devanagari font embedding in Week 8/9 and favour structured interactive buttons/lists or numeric formats (`PC-023`) over fragile free-text NLP. |

---

## 7. Dependency Management Plan

| External / Client Dependency | Needed By | Owner / Responsible Party | Impact if Delayed |
|---|---|---|---|
| Final answers to `PC-001`–`PC-033` (especially `PC-023` reply style and `PC-025`–`PC-033` retention/deletion policies) | Week 1 | Gym Owner | Delays database schema (`Week 2`), two-way WhatsApp design (`Week 6`), and retention/deletion rules (`Week 3`, `Week 9`). |
| Hosting, Redis, domain, SSL & private storage account | Week 2 / Week 4 | Gym Owner / Project Team | Delays Redis/BullMQ queue setup (`Week 2`), media storage testing (`Week 4`), webhook HTTPS testing (`Week 6`), and deploy (`Week 10`). |
| Exercise demonstration photos & videos (`PC-005`) | Week 4 | Pending (`PC-005`) | Delays realistic Exercise Library population and WhatsApp demo testing. |
| Approved Workout, Beginner & Veg/Non-Veg Diet content (`PC-006`–`PC-008`) | Week 5 | Gym Owner / Trainers | Delays realistic template seeding and UAT validation. |
| Verified WABA + Webhook Access + Approved WhatsApp Templates (`PC-012`, `PC-013`) | Week 6 (webhook) / Week 8 (templates) | Gym Owner + Meta | Blocks live two-way WhatsApp integration testing (`Weeks 7–9`) and requires schedule contingency. |

---

## 8. Testing and Deployment Preparation Strategy

### 8.1 Testing Layers
1. **Unit & Business Rule Testing**: Verify calorie estimate calculations, attendance rest-day rules, completion percentages, plan cloning isolation, WhatsApp number normalisation, weight/date/rep validators, and duplicate-send / duplicate-webhook prevention.
2. **API & Role Authorisation Testing**: Test every website route and API endpoint across `Owner`, `Trainer`, and unauthenticated requests to guarantee zero unauthorised access and verify zero member website endpoints exist.
3. **Two-Way WhatsApp Integration Testing**: Test inbound webhook signature verification, member matching, multi-step holiday/workout/weight/photo conversations, invalid/unrecognised message clarification (`WF-038`), private media ingestion, 24-hour vs. template rules, and outbound failure/retry handling (`WF-039`).
4. **Media, PDF & Language Testing**: Validate private signed-URL expiry, photo comparison rendering, and Marathi/English UTF-8 text across website UI, 12-section PDFs, and WhatsApp templates.
5. **Retention, Deletion & Backup Reconciliation Testing**: Verify subscription expiry/discontinuation archival (`WF-040`–`WF-043`), member reactivation cancelling queued deletion and preserving history (`WF-045`–`WF-047`), legal hold protection (`WF-054`), permanent PostgreSQL + cloud storage purge leaving shared `exercise-media/` intact (`WF-049`–`WF-051`), partial failure safe retries (`WF-052`), and backup snapshot restoration + deletion ledger reconciliation (`WF-055`).
6. **User Acceptance Testing (UAT)**: Owner and trainers execute realistic daily website + live WhatsApp device + archive/reactivation scenarios on staging prior to production cutover.

### 8.2 Deployment & Handover Preparation
- Provision production server/VPS, PostgreSQL database, **Redis + BullMQ worker service**, private cloud storage bucket, and HTTPS/TLS certificates.
- Configure **finite-retention** automated daily database backups (`NFR-REL-001`, `PC-032`) and perform a documented restore + deletion-reconciliation drill (`WF-055`) before go-live.
- Configure production environment secrets securely (never committed to GitHub).
- Conduct hands-on trainer training covering daily attendance, plan customisation, holiday/schedule approval, progression approval, **subscription discontinuation, archived member reactivation, legal holds, deletion failure review**, monthly photo/measurement uploads, report editing, and WhatsApp retry handling.
- Deliver final credentials handover, operational guide, and post-launch support expectations (`PROPOSED` terms to be agreed separately).
