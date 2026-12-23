# 04. Preliminary Project Timeline — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Preliminary Project Development Timeline — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-TIM-004 |
| **Version** | 1.0 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Reference Documents** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md), [02_Features.md](file:///d:/gym_management_system/Gym_Project_Documentation/02_Features.md), [03_User_Workflows.md](file:///d:/gym_management_system/Gym_Project_Documentation/03_User_Workflows.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial 10-week preliminary planning schedule for a two-developer team. |

---

## 2. Planning Disclaimer & Schedule Basis

> [!IMPORTANT]
> **Preliminary Planning Estimate (`PROPOSED`)**: This 10-week timeline is a **preliminary planning estimate** structured for a two-person development team undertaking its first commercial software project. It does **not** represent guaranteed calendar delivery dates or fixed individual hourly commitments.
>
> **The final project schedule depends directly on:**
> 1. Timely owner sign-off on Step 1 documentation and resolution of all 22 pending clarifications (`PC-001`–`PC-022`).
> 2. Availability of gym-approved workout templates, 15-day beginner routines, and Veg/Non-Veg diet plans (`PC-006`, `PC-007`, `PC-008`).
> 3. Availability of exercise demonstration photographs and videos (`PC-005`).
> 4. Official WhatsApp Business Account (WABA) setup, Meta Business verification, and template approval lead times (`PC-012`, `PC-013`).
> 5. Prompt client feedback during weekly/milestone reviews and User Acceptance Testing (UAT).

---

## 3. Team Structure & Responsibility Split (`PROPOSED`)

To ensure steady parallel progress across a two-developer team without single-point bottlenecks, responsibilities are structured cleanly between Frontend Focus, Backend Focus, and Shared Engineering Duties.

### 3.1 Frontend vs. Backend Focus

| Focus Area | Primary Scope (`PROPOSED` Technical Direction) |
|---|---|
| **Developer 1 — Frontend & UX Focus** | Responsive Management Dashboard (React.js + Tailwind CSS), Mobile-First Member Personal Page (`MOD-15`), Interactive Workout Checklists & Set Logging UI (`MOD-16`, `MOD-17`), Exercise Media Viewer, Recharts Progress/Weight/Measurement Graphs (`MOD-20`, `MOD-21`), Side-by-Side Photo Comparison UI (`MOD-23`), Monthly Analysis Review Editor (`MOD-24`), Role-Scoped UI Guards. |
| **Developer 2 — Backend, Data & Integration Focus** | Express.js REST API, PostgreSQL + Prisma Schema & Migrations, Authentication & RBAC Enforcement (`MOD-01`, `MOD-29`), Plan Cloning & Versioning Engine (`MOD-11`), Schedule Adjustment & Progression Analysis Logic (`MOD-14`, `MOD-18`), Calorie Estimation Service (`MOD-19`), Private Cloud Object Storage & Signed URLs (`MOD-06`, `MOD-22`), Node.js PDF Generation (`MOD-25`), WhatsApp Business Cloud API, Webhooks & Scheduler (`MOD-26`, `MOD-28`). |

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
| **Week 1** | Requirement Finalisation & UI/UX Planning | Scope Lock, `PC-001`–`PC-022`, Wireframes |
| **Week 2** | Architecture, DB Design, Repo & Authentication | `MOD-01`, Infrastructure Foundation |
| **Week 3** | Member Management, Health Info & RBAC | `MOD-02` (shell), `MOD-03`, `MOD-04`, `MOD-27`, `MOD-29` |
| **Week 4** | Exercise Library & Private Media Management | `MOD-05`, `MOD-06` |
| **Week 5** | Workout Templates, Diet Plans & 15-Day Beginner | `MOD-07`, `MOD-08`, `MOD-09`, `MOD-10` |
| **Week 6** | Customisation, Attendance, Member Page & Holidays | `MOD-11`, `MOD-12`, `MOD-13`, `MOD-14`, `MOD-15` |
| **Week 7** | Workout Logging, Progression, Weight & Calories | `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-20` |
| **Week 8** | Monthly Photos, Measurements, Comparison & Analysis | `MOD-21`, `MOD-22`, `MOD-23`, `MOD-24` |
| **Week 9** | PDF Progress Reports & WhatsApp Automation | `MOD-25`, `MOD-26`, `MOD-28` |
| **Week 10** | Integration, Security, UAT, Deployment & Handover | All Modules (`MOD-01`–`MOD-29`) |

---

### Week 1: Requirement Finalisation, Owner Clarification, Documentation Approval & UI/UX Planning
- **Objectives**: Lock Step 1 requirements, resolve pending client decisions, align on proposed technical direction, and design wireframes before writing application code.
- **Tasks**:
  - Conduct structured clarification workshop with the gym owner covering `PC-001` through `PC-022` (especially member auth method `PC-009`, trainer visibility `PC-003`, 15-day beginner structure `PC-008`, media source `PC-005`, and WhatsApp readiness `PC-012`–`PC-016`).
  - Confirm proposed technology stack and hosting/storage budget (`PC-021`).
  - Incorporate owner feedback into `01_Requirements.md`, `02_Features.md`, `03_User_Workflows.md`, and `04_Project_Timeline.md`.
  - Create low/mid-fidelity UI wireframes for Management Dashboard (`MOD-02`), Member Profile (`MOD-03`), Mobile Member Personal Page (`MOD-15`), and Monthly PDF Report layout (`MOD-25`).
  - Initiate Meta Business / WhatsApp Business Cloud API onboarding checklist early (`PC-012`) to avoid downstream blocks.
- **Expected Deliverables**:
  - Signed-off Step 1 Documentation Suite (`v1.0` approved).
  - Resolved Pending Clarifications log (`PC-001`–`PC-022`).
  - Approved UI/UX wireframe screens and navigation map.
  - Confirmed technical stack and hosting plan.
- **Dependencies**: Owner availability for review meeting and decision sign-off.
- **Testing / Approval Criteria**: Formal written/documented approval from the Gym Owner on SRS, Scope, Wireframes, and Milestone Plan (**Milestone M1**).

---

### Week 2: Database Design, Project Setup, GitHub Setup & Authentication
- **Objectives**: Establish the engineering foundation, data model supporting full historical preservation, and role-based authentication (`MOD-01`).
- **Tasks**:
  - **Shared**: Initialise GitHub repository, branch protection, PR workflow, environment variable standards, and monorepo/repo structure.
  - **Backend**: Design relational PostgreSQL schema via Prisma covering users/roles, member profiles, goal history, versioned plans, exercise library, attendance/holidays, set logs, weights, measurements, photos, reports, audit logs, and WhatsApp message logs.
  - **Backend**: Implement secure Owner/Trainer login (`FR-AUTH-001`), password hashing (`NFR-SEC-001`), session/JWT handling, and Member Personal Page access mechanism per confirmed `PC-009` (`FR-AUTH-003`).
  - **Frontend**: Scaffold React + Tailwind CSS apps/views, routing structure, Login screens, and protected route wrappers for Owner, Trainer, and Member roles.
- **Expected Deliverables**:
  - Active GitHub repository with CI/linting baseline (`PROPOSED`).
  - Initial Prisma schema and database migrations.
  - Working Owner, Trainer, and Member authentication endpoints and login screens.
- **Dependencies**: Week 1 sign-off (`M1`), especially `PC-009` (Member auth method) and `PC-004` (branch scope).
- **Testing / Approval Criteria**: Successful login/logout tests across Owner, Trainer, and Member roles; verified rejection of invalid credentials and inactive accounts (`FR-AUTH-005`).

---

### Week 3: Member Management, Health Information & Roles/Permissions
- **Objectives**: Deliver complete Member Registration, Profile Management, Fitness Goal History, Health Info privacy, and Owner-controlled Trainer/Role permissions (`MOD-02` shell, `MOD-03`, `MOD-04`, `MOD-27`, `MOD-29`).
- **Tasks**:
  - **Backend**: Implement Owner Trainer-Management APIs (`FR-AUTH-004`), strict RBAC middleware enforcing `PC-003` member visibility rules (`FR-AUTH-002`), Member CRUD/Search/Activation APIs (`FR-MEM-001`–`FR-MEM-003`), Goal Change history API (`FR-MEM-005`), Health Information & Consent API (`FR-MEM-006`), and Audit Log writer (`FR-SET-002`).
  - **Frontend**: Build Dashboard navigation shell (`MOD-02`), Member Directory & Search, Multi-section Member Registration Form (all required fields + consent), Unified Member Profile with History tabs, Goal Change modal, Health Info tab (with medical disclaimer banner), and Owner Settings/Trainer Management views (`MOD-29`).
- **Expected Deliverables**:
  - Complete Member Registration, Search, Edit, Deactivate, and Goal Change functionality.
  - Owner Trainer-Management and RBAC permission controls.
- **Dependencies**: Week 2 authentication & database schema; `PC-003` (trainer member visibility) confirmation.
- **Testing / Approval Criteria**: Role isolation tests proving Trainers see only permitted members, Members cannot access any dashboard API (`HTTP 403`), and deactivating a member preserves all historical records.

---

### Week 4: Exercise Library & Exercise Photograph and Video Management
- **Objectives**: Build the central reusable Exercise Library and private cloud object storage pipeline for demonstration photos and videos (`MOD-05`, `MOD-06`).
- **Tasks**:
  - **Backend**: Configure private cloud object storage client, file upload validation (type/size limits), signed URL generation (`NFR-SEC-003`), and Exercise Library CRUD/Filter APIs (`FR-EXL-001`–`FR-EXL-003`).
  - **Frontend**: Build Exercise Library list/filter views across all 9 categories (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Legs`, `Core`, `Cardio`, `Full Body`), Exercise creation/edit forms, and media upload/preview components for demonstration photos and videos.
  - **Shared**: Test reusable media linking so one uploaded exercise asset serves multiple plans without duplication.
- **Expected Deliverables**:
  - Searchable Exercise Library with central photo and video upload/playback.
  - Private storage integration verified for demonstration media.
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
- **Testing / Approval Criteria**: Verify all 6 Diet Goal × Food Preference combinations; verify Day 1–15 beginner schedule creation; confirm templates cannot be accessed or altered by Members (**Milestone M2 — Templates & Foundation Demo**).

---

### Week 6: Trainer Plan Customisation, Attendance, Member Personal Page, Holiday Requests & Schedule Adjustment
- **Objectives**: Deliver individualised plan assignment/customisation, daily attendance, the mobile-first Member Personal Page, and the complete holiday + trainer-approved schedule adjustment loop (`MOD-11`–`MOD-15`).
- **Tasks**:
  - **Backend**: Implement template-cloning & versioned member workout/diet assignment APIs (`FR-WRK-002`–`FR-WRK-004`, `FR-DIET-003`–`FR-DIET-004`), Beginner-to-Regular transition (`FR-WRK-006`), Daily Attendance APIs (`FR-ATT-001`), Member Holiday Request APIs (`FR-ATT-002`, `FR-ATT-003`), and Schedule Adjustment suggestion & trainer approval engine (`FR-ATT-004`, `FR-ATT-005`).
  - **Frontend**: Build Trainer Plan Customisation workspace (showing member allergy/health warnings), Daily Attendance Register, Trainer Holiday & Schedule Adjustment review queue, and the responsive **Member Personal Page** (`MOD-15`) showing today's workout, diet (if enabled), demonstration media, "Next Workout" banner, and holiday request screen.
- **Expected Deliverables**:
  - Isolated Member Personal Page (`MOD-15`).
  - Full plan cloning, customisation, and version history without altering common templates.
  - Working Attendance, Holiday Request, and Trainer-Approved Schedule Adjustment flow.
- **Dependencies**: Week 5 templates; recovery/scheduling rule confirmation from Week 1.
- **Testing / Approval Criteria**: Verify customising a member plan leaves master templates unchanged; verify planned rest days are never marked absent; verify schedule shifts only after trainer approval; verify strict Member Personal Page isolation (`WF-006`–`WF-018`).

---

### Week 7: Workout Checklists, Set/Rep/Weight Tracking, Strength Progression, Weight Tracking & Estimated Calories
- **Objectives**: Deliver daily workout execution logging on the Member Personal Page, trainer-approved Strength Progression, Member/Trainer Weight Tracking, and Estimated Calorie calculations (`MOD-16`–`MOD-20`).
- **Tasks**:
  - **Backend**: Implement per-set checklist & actual weight/reps/duration logging APIs (`FR-LOG-002`–`FR-LOG-004`), Exercise Performance History & Strength Progression suggestion engine with mandatory Trainer Approval workflow (`FR-STR-001`–`FR-STR-003`), Estimated Calories Burned calculator (`FR-LOG-005`), and Weight Tracking APIs distinguishing `Member` vs. `Trainer-Verified` entries (`FR-WGT-001`, `FR-WGT-002`).
  - **Frontend**: Build mobile-friendly Daily Workout Checklist (`MOD-16`), Actual Weight/Rep/Duration inputs (`MOD-17`), Estimated Calories display with explicit "Estimate" badge (`MOD-19`), Weight entry & Recharts trend graph (`MOD-20`), and Trainer Dashboard Strength Progression review/approval screen (`MOD-18`).
- **Expected Deliverables**:
  - End-to-end daily workout logging, strength progression queue, weight tracking, and calorie estimation.
- **Dependencies**: Week 6 Member Personal Page & active plan assignment; `PC-022` (calorie formula reference) and `PC-010` (approval rules).
- **Testing / Approval Criteria**: Verify opening a workout page never auto-completes sets; verify progression suggestions never alter plans without trainer approval; verify weight entries tag `Member` vs. `Trainer-Verified`; verify calorie outputs display clear estimate disclaimers (`WF-019`–`WF-025`).

---

### Week 8: Monthly Photographs, Body Measurements, Photo Comparison & Monthly Performance Analysis
- **Objectives**: Implement private monthly progress photo management, body measurements, side-by-side photo comparison, and the six-pillar Monthly Performance Analysis engine with editable trainer observations (`MOD-21`–`MOD-24`).
- **Tasks**:
  - **Backend**: Implement Monthly Photo Upload (Front, Side, Back) into private cloud storage (`FR-PRO-001`), dual-month signed URL retrieval for comparisons (`FR-PRO-002`), Monthly Body Measurements APIs with custom fields (`FR-PRO-003`), and the Monthly Performance Analysis compiler & factual observation draft generator supporting Marathi/English (`FR-REP-001`–`FR-REP-003`).
  - **Frontend**: Build Monthly Photo upload and Two-Month Side-by-Side Photo Comparison view (`MOD-22`, `MOD-23`), Body Measurement tables & Recharts delta graphs (`MOD-21`), and Trainer Monthly Analysis Review & Observation Editor (`MOD-24`).
- **Expected Deliverables**:
  - Private Front/Side/Back photo archive & comparison tool.
  - Measurement history & trend graphs.
  - Complete 6-pillar Monthly Analysis engine with trainer observation editing and approval.
- **Dependencies**: Week 7 workout/weight data; `PC-013` (observation language) and `PC-022` (custom measurement fields).
- **Testing / Approval Criteria**: Verify historical photos/measurements are never overwritten; verify unauthenticated URLs cannot access member photos (`NFR-SEC-003`); verify Marathi UTF-8 text saves and renders properly; verify draft analysis cannot bypass trainer approval (**Milestone M3 — Core Release Feature Complete**).

---

### Week 9: PDF Progress Reports, WhatsApp Integration & Scheduled Messages
- **Objectives**: Implement 12-section downloadable PDF reports and official WhatsApp Business Cloud API automation, delivery logging, and failed message retry (`MOD-25`, `MOD-26`, `MOD-28`).
- **Tasks**:
  - **Backend**: Build Node.js PDF Progress Report generator covering all 12 required sections including Marathi/Devanagari font support (`FR-REP-004`, `FR-REP-005`).
  - **Backend**: Implement WhatsApp Business Cloud API client, Meta webhook handler for delivery status (`Queued`, `Sent`, `Delivered`, `Read`, `Failed`), scheduled job runner respecting time zones, consent, and duplicate-send prevention (`FR-WA-001`–`FR-WA-004`), and manual failed-message retry endpoint.
  - **Frontend**: Add PDF download/preview & WhatsApp share trigger on Approved Reports (`MOD-25`), Owner WhatsApp Settings panel (`MOD-29`), and Notifications & Message History log screen with Retry button (`MOD-28`).
- **Expected Deliverables**:
  - Branded 12-section Monthly PDF Report generator.
  - Official WhatsApp Cloud API dispatch, scheduling, status webhooks, history log, and retry workflow.
- **Dependencies**: Week 8 Approved Monthly Analysis; external Meta Business verification & approved WhatsApp message templates (`PC-012`–`PC-016`).
- **Testing / Approval Criteria**: Verify PDF renders all 12 sections accurately in English/Marathi; verify WhatsApp sends only to active consented members; verify re-running scheduler does not duplicate messages; verify failed delivery displays error reason and retries cleanly (`WF-031`–`WF-034`).

---

### Week 10: Integration Testing, Security Testing, UAT, Deployment, Trainer Training & Handover
- **Objectives**: Validate the complete system end-to-end, harden security/privacy, complete User Acceptance Testing (UAT) with the gym owner and trainers, deploy to production, and hand over cleanly.
- **Tasks**:
  - **Shared**: Execute full end-to-end integration tests across all 34 workflows (`WF-001`–`WF-034`).
  - **Shared**: Execute security & privacy testing: role bypass attempts (`Owner` vs. `Trainer` vs. `Member`), cross-member ID tampering tests, private photo URL expiration/authorisation tests, HTTPS enforcement, input validation, and database backup/restore dry run (`NFR-SEC-001`–`NFR-SEC-005`, `NFR-REL-001`).
  - **Client + Team**: Conduct guided UAT with Gym Owner and Trainers using realistic gym data; resolve UAT defects and usability refinements.
  - **Shared**: Deploy application to production VPS/cloud hosting, configure automated database backups, verify production WhatsApp webhooks, and seed approved templates.
  - **Shared**: Conduct practical Trainer & Owner training sessions and deliver operational user guide / admin handover documentation.
- **Expected Deliverables**:
  - Test execution & security verification summary.
  - Signed UAT acceptance from Gym Owner (**Milestone M4 — Go-Live & Handover**).
  - Live production environment with verified backups and monitoring.
  - Completed trainer training and handover guide.
- **Dependencies**: Resolution of all blocking UAT items; production hosting credentials and domain/SSL readiness.
- **Testing / Approval Criteria**: Zero critical/high security or data-integrity defects open; all UAT scenarios signed off by Gym Owner; backup restoration verified; trainers able to execute daily workflows independently.

---

## 5. Milestone Approval Points (`PROPOSED`)

| Milestone | Target Timing | Gate Description & Required Sign-Off |
|---|---|---|
| **M1: Step 1 & Design Sign-Off** | End of Week 1 | Owner approves SRS, Feature Catalogue, User Workflows, Wireframes, Technical Direction, and resolves `PC-001`–`PC-022`. |
| **M2: Core Data & Templates Review** | End of Week 5 | Owner/Trainers verify Member Management, RBAC, Exercise Library media reuse, Goal Templates, Veg/Non-Veg Diets, and 15-Day Beginner Programme. |
| **M3: Core Tracking & Analytics Review** | End of Week 8 | Owner/Trainers verify Member Personal Page, Holidays, Set Checklists, Strength Progression approval, Weight/Calories, Photo Comparison, and Monthly Analysis. |
| **M4: UAT, Production Go-Live & Handover** | End of Week 10 | Owner signs off UAT across PDF Reports, WhatsApp Automation, Security/Privacy tests, Deployment, and Trainer Training. |

---

## 6. Known Project Risks & Mitigation Plan

| Risk ID | Risk Description | Likelihood | Impact | Mitigation Strategy |
|---|---|---|---|---|
| **RSK-001** | **Delayed Meta / WhatsApp Business Approval (`PC-012`)**: Meta business verification and message template approvals can take longer than expected. | High | High | Start WABA verification and template submissions in Week 1; keep Core Release functionally decoupled from Automation Release (`MOD-26`, `MOD-28`) so core gym workflows are never blocked. |
| **RSK-002** | **Delayed Exercise Media or Workout/Diet Content (`PC-005`–`PC-008`)**: Gym-supplied photos, videos, or templates arrive late. | Medium | High | Request sample content in Week 1; build media/template modules with clear import/seeding UIs and placeholder test data during Weeks 4–5. |
| **RSK-003** | **First Commercial Project Estimation Variance**: Unforeseen edge cases or rework for a two-developer team on their first commercial build. | Medium | Medium | Enforce weekly internal code/demo checkpoints, strict scope change control (rejecting silent scope creep into Out-of-Scope items), and early UAT feedback. |
| **RSK-004** | **Scope Creep During Development**: Additional requests (e.g., fee collection, expiry reminders, wearables) added mid-build. | Medium | High | Maintain strict `OUT OF SCOPE` boundary documented in `01_Requirements.md`; log new requests into a formal Phase 2 backlog rather than absorbing them into the 10-week target. |
| **RSK-005** | **Privacy Leak of Member Photos or Health Data**: Misconfigured cloud storage bucket exposing sensitive photos. | Low | Critical | Enforce private-only cloud object storage buckets (no public read), short-lived signed URLs, server-side ownership checks, and dedicated Week 10 security verification. |
| **RSK-006** | **Marathi / Devanagari PDF Rendering Issues**: Missing Unicode fonts in Node.js PDF generation causing garbled observation text. | Medium | Medium | Test UTF-8 Devanagari font embedding early during Week 8/9 prototype PDF checks before UAT. |

---

## 7. Dependency Management Plan

| External / Client Dependency | Needed By | Owner / Responsible Party | Impact if Delayed |
|---|---|---|---|
| Final answers to `PC-001`–`PC-022` | Week 1 | Gym Owner | Delays database design (`Week 2`) and Member Auth (`PC-009`). |
| Hosting, domain, SSL & private storage account | Week 2 / Week 4 | Gym Owner / Project Team | Delays media storage testing (`Week 4`) and staging/production deploy (`Week 10`). |
| Exercise demonstration photos & videos (`PC-005`) | Week 4 | Pending (`PC-005`) | Delays realistic Exercise Library population and member demo testing. |
| Approved Workout, Beginner & Veg/Non-Veg Diet content (`PC-006`–`PC-008`) | Week 5 | Gym Owner / Trainers | Delays realistic template seeding and UAT validation. |
| Verified WABA + Approved WhatsApp Templates (`PC-012`, `PC-013`) | Week 8 (latest) | Gym Owner + Meta | Delays Week 9 live WhatsApp integration & end-to-end messaging UAT. |

---

## 8. Testing and Deployment Preparation Strategy

### 8.1 Testing Layers
1. **Unit & Business Rule Testing**: Verify calorie estimate calculations, attendance rest-day rules, completion percentages, plan cloning isolation, and duplicate-send prevention logic.
2. **API & Role Authorisation Testing**: Test every endpoint across `Owner`, `Trainer`, `Member`, and unauthenticated requests to guarantee zero cross-member leaks or dashboard bypasses.
3. **End-to-End Workflow Testing**: Walk through all 34 workflows (`WF-001`–`WF-034`) across desktop/tablet (Owner/Trainer) and mobile viewports (Member Personal Page).
4. **Media, PDF & Language Testing**: Validate private signed-URL expiry, photo comparison rendering, and Marathi/English UTF-8 text across UI, PDFs, and WhatsApp templates.
5. **User Acceptance Testing (UAT)**: Owner and trainers execute realistic daily scenarios on a staging environment prior to production cutover.

### 8.2 Deployment & Handover Preparation
- Provision production server/VPS, PostgreSQL database, private cloud storage bucket, and HTTPS/TLS certificates.
- Configure automated daily database backups (`NFR-REL-001`) and perform at least one documented restore drill before go-live.
- Configure production environment secrets securely (never committed to GitHub).
- Conduct hands-on trainer training covering daily attendance, plan customisation, holiday/schedule approval, progression approval, monthly photo/measurement uploads, report editing, and WhatsApp retry handling.
- Deliver final credentials handover, operational guide, and post-launch support expectations (`PROPOSED` terms to be agreed separately).
