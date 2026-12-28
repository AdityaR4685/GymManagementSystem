# 05. Backend Architecture — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Backend System Architecture — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-ARCH-005 |
| **Version** | 1.5 |
| **Preparation Date** | 2026-12-23 |
| **Last Revised** | 2026-12-27 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Backend Architect & Database Designer |
| **Target Audience** | Gym Owner, Development Team (Frontend & Backend), Technical Reviewers |
| **Reference Documents** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md), [02_Features.md](file:///d:/gym_management_system/Gym_Project_Documentation/02_Features.md), [03_User_Workflows.md](file:///d:/gym_management_system/Gym_Project_Documentation/03_User_Workflows.md), [04_Project_Timeline.md](file:///d:/gym_management_system/Gym_Project_Documentation/04_Project_Timeline.md), [06_Database_Design.md](file:///d:/gym_management_system/Gym_Project_Documentation/06_Database_Design.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Senior Backend Architect | Initial backend architecture specification aligned with final v1.1 access architecture (Owner/Trainer private website only + two-way WhatsApp for members). |
| 1.1 | 2026-12-23 | Senior Backend Architect | Added Member Subscription Lifecycle, Data Retention, Reactivation, Redis + BullMQ Scheduled Deletion Worker, Private File Deletion Service, Safe Retries, Legal Holds, Backup Restore Reconciliation, and External WhatsApp Retention Limits (`MOD-30`, `FR-RET-001`–`007`, `PC-025`–`PC-033`). |
| 1.2 | 2026-12-24 | Senior Backend Architect | Independent technical review fixes: two-step deletion manifest & cross-store consistency; external backup-independent deletion reconciliation ledger (pseudonymous PII controls); unique vs. shared WhatsApp identity rules & phone changes; durable BullMQ webhook outbox/recovery & payload minimisation; unified Argon2id + rotated refresh + CSRF auth; trainer vs. WhatsApp upload/EXIF/malware controls; configurable Meta Graph API versioning; standardised membership vs. deletion statuses; Prisma version pinning & v7 driver-adapter notes; Section 14 numbering, Mermaid & folder alignment, failure recovery tests. |
| 1.3 | 2026-12-24 | Senior Backend Architect & Database Designer | Cross-document alignment with `06_Database_Design.md` (v1.2): aligned `PURGE_INTENT` / `PURGE_COMMITTED` reconciliation events vs. internal `deletion_audit_logs`; unified 7 webhook `processing_status` values, recovery counters & unknown-sender retention; replaced boolean `whatsapp_opt_in` check with latest-row query on append-only `member_consents`; aligned longitudinal `member_health_readings`, pre-ID shared-number `whatsapp_conversation_states`, fail-closed trainer defaults, `audit_logs` PII scrubbing, canonical assignment `status`, `APPROVED`-only deletion gate, and `flowchart TD` Mermaid diagrams. |
| 1.4 | 2026-12-24 | Senior Backend Architect | Minor technical corrections: per-entry Meta webhook deduplication (individual message IDs vs. status-transition fingerprints); `deletion_jobs` FK survival (`ON DELETE SET NULL` + pseudonymous member UUID) and FK review across audit/legal records; outgoing shared-number recipient confirmation & sensitive report protection; strict distinction between `INACTIVE` (temporary pause, exempt from deletion) and `ARCHIVED` (discontinued/expired retention); explicit naming of `DB_PURGE_COMMITTED` (PostgreSQL internal) vs. `PURGE_COMMITTED` (external reconciliation ledger). |
| 1.5 | 2026-12-27 | Senior Backend Architect | Documented implemented Owner-controlled shared WhatsApp number feature (`gym_settings.allow_shared_whatsapp_numbers` / `allowSharedWhatsappNumbers`, Owner-only Gym Settings API, member registration check, HTTP `409 MEMBER_CONFLICT` mapping, advisory-locked PostgreSQL triggers `741852963` from migration `20261226T1621_allow_shared_member_whatsapp_numbers`), verified test results, and unimplemented inbound disambiguation limitations. |

### Classification Labels

- **CONFIRMED**: Explicitly mandated by the gym owner in the project requirements (`01_Requirements.md` v1.2).
- **PROPOSED**: Recommended technical architecture, library, or pattern suggested by the backend architect for approval.
- **PENDING**: Depends on an unresolved business clarification (`PC-001`–`PC-033`) in [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md).
- **EXCEPTION**: Requires separate legal, regulatory, or business record-keeping review before generic retention rules apply.

---

## 2. Architectural Foundations & Non-Negotiable Rules

1. **Single Private Website (`CONFIRMED`)**: Only **Gym Owner** and **Authorised Gym Trainers** can authenticate and use the React management website and its REST APIs (`FR-AUTH-001`, `FR-AUTH-002`).
2. **Zero Member Website Access (`CONFIRMED`)**: Gym members **never** have website accounts, passwords, logins, personal dashboards, or web portal endpoints (`FR-AUTH-003`).
3. **Two-Way WhatsApp Member Channel (`CONFIRMED`)**: All member interactions—receiving daily workouts, diets, schedules, and PDF reports, as well as submitting holiday requests, workout set completions, actual weights/reps, current body weight, and monthly progress photographs—occur exclusively via the official **WhatsApp Business Cloud API** (`FR-WA-001`–`FR-WA-009`).
4. **Proposed Technology Stack (`PROPOSED`)**:
   - **Runtime & Framework**: Node.js (LTS) + Express.js (JavaScript, ESM/CommonJS consistent module style).
   - **Validation**: Zod (request params, query, body, environment config, and incoming webhook payload validation).
   - **Database & ORM**: PostgreSQL + Prisma ORM (exact Prisma major version pinned prior to installation; see Section 6.1 for Prisma 7 driver adapter & config-file requirements).
   - **Background Jobs & Scheduled Queues**: Redis + BullMQ (`PROPOSED`).
   - **Media & Document Storage**: Private S3-compatible Cloud Object Storage (e.g., AWS S3, Cloudflare R2, or DigitalOcean Spaces).
   - **PDF Generation**: Node.js PDF engine supporting Unicode / Devanagari (Marathi) shaping (e.g., Puppeteer/Chromium HTML-to-PDF or PDFKit with HarfBuzz/Noto Sans Devanagari).
   - **WhatsApp Integration**: Official Meta WhatsApp Business Cloud API (currently supported Graph API version selected during implementation and centrally configurable, + Webhooks).

---

## 3. Overall System Architecture

**PROPOSED**: A **Modular Monolith** backend built with Express.js is the optimal architecture for a two-developer team delivering a commercial system. It avoids premature microservices complexity while preserving clean domain boundaries so scheduled workers, webhook processors, and PDF renderers can either run in-process (initially) or as separate Node worker processes sharing the same Prisma data layer.

### 3.1 Mermaid Diagram 1: Overall System Architecture

```mermaid
flowchart TD
    subgraph Clients["Access Channels"]
        Web["React.js + Tailwind Private Website<br/>(Gym Owner & Authorised Trainers ONLY)"]
        WAUser["Gym Members on WhatsApp<br/>(NO Website Login / NO Web Portal)"]
    end

    subgraph External["External Services"]
        Meta["Meta WhatsApp Business Cloud API<br/>(Graph API & Inbound Webhooks)"]
        ObjStore["Private Cloud Object Storage<br/>(Exercise Media, Progress Photos, PDFs)"]
    end

    subgraph Backend["Node.js + Express.js Backend (JavaScript + Zod)"]
        Gateway["HTTPS API Gateway / Middleware<br/>(Helmet, CORS, Rate Limit, Request ID, Error Handler)"]
        Auth["Auth & RBAC Layer<br/>(Owner / Trainer Only)"]
        REST["Private Website REST Controllers<br/>(Members, Plans, Attendance, Reviews, Reports)"]
        WAWebhook["WhatsApp Webhook Receiver<br/>(Raw-Body Signature, Dedup, Durable Persist)"]
        WAState["Two-Way Conversation & Validation Engine<br/>(Holiday, Workout, Weight, Photo Parsers)"]
        WASender["Outbound WhatsApp Dispatcher<br/>(Template Builder, Retry & Delivery Tracker)"]
        Analytics["Progression, Calorie & Monthly Analysis Services"]
        PDFGen["PDF Report Generator<br/>(Unicode / Marathi + English)"]
        Scheduler["Redis + BullMQ Job Queues & Workers<br/>(Webhooks, Daily Dispatches, Expiry, Retention Deletion)"]
        RetentionSvc["Lifecycle, Retention Policy & File Purge Services"]
        Prisma["Prisma ORM Data Access Layer"]
    end

    Redis[("Redis<br/>(BullMQ Queues & Locks)")]
    DB[("PostgreSQL Database<br/>(UTC Timestamps, Versioned Plans, Audit Logs)")]
    ExtLedger[("External Protected Reconciliation Ledger<br/>(Outside DB Backup Stream)")]

    Web -->|"HTTPS REST + JWT / Cookie"| Gateway
    Gateway --> Auth --> REST
    WAUser <-->|"WhatsApp Messages & Media"| Meta
    Meta -->|"HTTPS POST Webhook + X-Hub-Signature-256"| Gateway
    Gateway --> WAWebhook -->|"Durable Persist + Enqueue"| Scheduler
    Scheduler --> WAState
    WASender -->|"HTTPS Graph API"| Meta
    REST --> Analytics
    REST --> PDFGen
    REST --> WASender
    REST --> RetentionSvc
    Scheduler <--> Redis
    Scheduler --> WASender
    Scheduler --> Analytics
    Scheduler --> RetentionSvc
    REST --> Prisma
    WAState --> Prisma
    WASender --> Prisma
    Analytics --> Prisma
    PDFGen --> Prisma
    RetentionSvc --> Prisma
    RetentionSvc -->|"PURGE_INTENT & PURGE_COMMITTED Tombstones"| ExtLedger
    Prisma --> DB
    REST -->|"Upload / Signed URLs"| ObjStore
    ObjStore -->|"Serve Short-Lived Signed URLs"| Web
    WAState -->|"Ingest Meta Media Privately"| ObjStore
    PDFGen -->|"Store Private PDF"| ObjStore
    RetentionSvc -->|"Delete Member Objects Only"| ObjStore
```

---

## 4. Backend Modules and Responsibilities

The backend is structured into cohesive domain modules mapped directly to `MOD-01` through `MOD-30` in [02_Features.md](file:///d:/gym_management_system/Gym_Project_Documentation/02_Features.md):

| Backend Module (`src/modules/<name>`) | Mapped Feature Modules | Core Responsibilities |
|---|---|---|
| **1. `auth`** | `MOD-01` | Owner & Trainer login, Argon2id password verification, short-lived JWT + rotated HTTP-only refresh token lifecycle (`user_sessions`), CSRF & session revocation, strict rejection of any non-Owner/non-Trainer access (`FR-AUTH-001`–`003`). |
| **2. `users`** | `MOD-01`, `MOD-29` | Owner-only management of Trainer accounts, activation/deactivation with session revocation, granular trainer permissions, and member assignment scopes (`FR-AUTH-004`, `005`, `PC-003`). |
| **3. `members`** | `MOD-03`, `MOD-04`, `MOD-27` | Member onboarding (`POST /api/v1/members`), E.164 WhatsApp number validation and Owner-controlled shared-number policy enforcement (`allowSharedWhatsappNumbers`, mapping duplicate violations to HTTP `409 MEMBER_CONFLICT`), fitness goal transition history (`member_goals`), restricted health profile (`member_health_records`), and append-only consent ledger (`member_consents`) (`FR-MEM-001`–`006`). *(Search/filter and longitudinal `member_health_readings` remain planned.)* |
| **4. `exercises`** | `MOD-05`, `MOD-06` | Central reusable Exercise Library across 9+ categories, demonstration photo/video metadata, validated private storage uploads, and reusable media linking (`FR-EXL-001`–`003`). |
| **5. `workoutTemplates` & `workoutAssignments`** | `MOD-07`, `MOD-08`, `MOD-11` | Common goal-based workout templates, 15-day beginner master template(s), template cloning into versioned `member_workout_assignments`, trainer customisation without template mutation, and beginner-to-regular graduation (`FR-WRK-001`–`006`). |
| **6. `dietTemplates` & `dietAssignments`** | `MOD-09`, `MOD-10`, `MOD-11` | Common Veg/Non-Veg diet templates (all 6 Goal × Food Preference combinations), allergy/restriction alerts, versioned `member_diet_assignments`, and trainer meal customisation (`FR-DIET-001`–`004`). |
| **7. `attendance`** | `MOD-12`, `MOD-13`, `MOD-14` | Daily attendance register (`Present`, `Absent`, `Approved leave`, `Scheduled rest day`), WhatsApp holiday request queue, trainer approval/rejection, missed-workout detection, and recovery-safe schedule adjustment proposals (`FR-ATT-001`–`005`). |
| **8. `sessions` & `strength`** | `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19` | Workout session records, explicit per-set completion/skip logs, actual weight/rep/duration persistence, exercise-wise `strength_history`, strength progression suggestion engine (mandatory trainer approval), and estimated calorie calculator (`FR-LOG-001`–`005`, `FR-STR-001`–`003`). |
| **9. `metrics`** | `MOD-20`, `MOD-21`, `MOD-22`, `MOD-23` | Timestamped weight logs (`Member-WhatsApp` vs. `Trainer-Verified`), monthly body measurements with custom fields, private monthly progress photos (Front/Side/Back), trainer photo reclassification/manual upload, and two-month comparison endpoints (`FR-WGT-001`–`002`, `FR-PRO-001`–`003`). |
| **10. `analytics` & `reports`** | `MOD-24`, `MOD-25` | Six-pillar monthly performance aggregator, Marathi/English factual observation draft generator, trainer review/edit/approval workflow, 12-section PDF renderer, and private PDF archival (`FR-REP-001`–`005`). |
| **11. `whatsapp`** | `MOD-15`, `MOD-26`, `MOD-28` | Meta raw-body webhook signature verification, durable event persistence & BullMQ worker processing, duplicate `message_id` guard, E.164 member lookup (and shared-number disambiguation if enabled), multi-step conversation state machine, input validation & clarification prompts, sanitised Meta media download to private storage, outbound template/media dispatcher, delivery status webhooks, and manual retry handler (`FR-WA-001`–`009`). |
| **12. `dashboard`** | `MOD-02` | Aggregated operational KPIs, pending approval counts (holidays, progression, unclassified photos, draft reports, failed WhatsApp messages, failed deletion jobs), and trainer submission review feeds. |
| **13. `settings` (`gym-settings`)** | `MOD-29` | Owner-only gym configuration (`GET /api/v1/gym-settings`, `PATCH /api/v1/gym-settings` on `gym_settings`: timezone, fail-closed `trainerMemberScope` / `archivedMemberAccessScope`, `allowSharedWhatsappNumbers` toggle, recovery rules, retention windows, language mode) (`FR-SET-001`, `FR-SET-002`). *(Custom measurement labels, WABA credential management, and `audit_logs` UI remain planned.)* |
| **14. `retention`** | `MOD-30` | Subscription expiry & discontinuation handling, restricted member archival, central `APPROVED`-gated retention policy & countdown calculation, archived member reactivation + deletion cancellation, legal retention holds, BullMQ deletion manifest & worker orchestration, private storage purge, failure/retry monitoring, external `PURGE_INTENT`/`PURGE_COMMITTED` reconciliation ledger, internal `deletion_audit_logs`, and `audit_logs` member PII scrubbing (`FR-RET-001`–`FR-RET-007`). |

---

## 5. Communication Between React Frontend and Backend

**PROPOSED**:
- **Transport**: Strictly HTTPS (TLS 1.2+) JSON REST API under `/api/v1/*`.
- **Authentication Transport**: Short-lived JWT Access Token (`15 min`) + HTTP-only `Secure`, `SameSite=Strict` Refresh Token Cookie (`7 days`) with rotation and CSRF controls (detailed in Section 8.1) to mitigate XSS token theft while supporting clean React SPA sessions.
- **Validation**: Every request passes through a generic `validate(zodSchema)` Express middleware validating `params`, `query`, and `body` before reaching controller logic.
- **Standard Response Envelope**: All REST endpoints return a predictable `{ success, message, data, ... }` structure (detailed in [07_API_Documentation.md](file:///d:/gym_management_system/Gym_Project_Documentation/07_API_Documentation.md)).
- **Binary / Media Transfers**:
  - Website uploads (exercise demos, trainer-uploaded member photos) use `multipart/form-data` validated for MIME type and file size, or backend-issued pre-signed upload URLs (`PROPOSED`).
  - Website views of private member progress photos and private PDFs **never** use public bucket URLs; the backend verifies Owner/Trainer access and returns short-lived (`60–300 seconds`) pre-signed GET URLs or streams the file through an authenticated proxy endpoint (`NFR-SEC-003`).

### 5.1 Mermaid Diagram 2: Request Flow Between Frontend, Backend, and Database

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Owner / Authorised Trainer (React Website)
    participant MW as Express Middlewares<br/>(Helmet, CORS, Auth, RBAC, Zod)
    participant Ctrl as Domain Controller & Service
    participant Prisma as Prisma ORM
    participant DB as PostgreSQL
    participant Store as Private Object Storage

    Staff->>MW: HTTPS Request (Authorization: Bearer JWT + JSON Body)
    MW->>MW: Verify JWT Signature & Active User Status
    MW->>MW: Enforce Role (OWNER / TRAINER) & Member Scope (PC-003)
    MW->>MW: Validate Request Params/Query/Body via Zod Schema
    alt Validation or Auth Fails
        MW-->>Staff: 400 / 401 / 403 Standardized JSON Error
    else Authorised & Valid
        MW->>Ctrl: Forward Clean DTO + Actor Context
        Ctrl->>Prisma: Execute Business Logic / ACID Transaction
        Prisma->>DB: Parameterised SQL Queries
        DB-->>Prisma: Result Rows / Updated Snapshot
        opt Sensitive Media Requested (e.g. Monthly Photos)
            Ctrl->>Store: Generate Short-Lived Signed GET URL
            Store-->>Ctrl: Signed URL (TTL 120s)
        end
        opt Critical State Mutation
            Ctrl->>Prisma: Append Immutable Row to audit_logs
        end
        Ctrl-->>Staff: 200 / 201 { success: true, message, data }
    end
```

---

## 6. Communication Between Backend and PostgreSQL

**PROPOSED**:
- **ORM Layer**: Prisma Client instantiated as a singleton module (`src/config/prisma.js`) with connection pooling configured via `DATABASE_URL` (and PgBouncer support if scaling later).

### 6.1 Prisma Version Pinning & Prisma 7 Configuration Requirements (`PROPOSED`)
- **Exact Major Version Pinning**: The exact Prisma ORM major version (`prisma` and `@prisma/client`) **must be pinned explicitly** in `package.json` (and lockfile) before package installation so developer workstations, CI runners, and production containers never drift across breaking Prisma major versions. *(No `schema.prisma` or SQL migration files are generated at this documentation stage.)*
- **If Prisma 7 (`7.x`) Is Selected During Implementation**:
  - **PostgreSQL Driver Adapter**: Configure the explicit PostgreSQL driver adapter (e.g., `@prisma/adapter-pg` backed by a managed `pg` `Pool` instance) when constructing `PrismaClient` in `src/config/prisma.js`, rather than assuming legacy built-in engine defaults.
  - **Prisma Configuration File**: Define datasource, migration path, and seed command configuration cleanly in a dedicated `prisma.config.ts` / `prisma.config.js` project config file following Prisma 7's configuration-file architecture, keeping connection URLs loaded strictly from validated environment variables (`src/config/env.js`).

### 6.2 Transactions & Timezone Strategy
- **ACID Transactions (`prisma.$transaction`)**: Mandatory for multi-table operations that must never leave partial state:
  - Cloning a workout or diet template into a new `member_workout_assignments` / `member_diet_assignments` record while transitioning the prior `'ACTIVE'` row's canonical `status` to `'SUPERSEDED'` (or `'COMPLETED'` upon beginner graduation) and setting `ended_at` (`FR-WRK-004`, `FR-DIET-004`).
  - Committing a workout session (`workout_sessions`), all its set logs (`workout_set_logs`), `strength_history` entries, and `calorie_estimates` together (`WF-022`).
  - Approving a WhatsApp holiday request (`leave_requests`), inserting `Approved leave` rows into `attendance`, and updating `member_workout_days` (`WF-016`, `WF-017`).
  - Ordered PostgreSQL purge of member-owned rows during permanent deletion after cloud storage objects are verified purged (`Sections 13.3–13.4`).
  - Writing domain mutations alongside `audit_logs` entries.
- **Consistent Timezone Strategy (`CONFIRMED` Requirement / `PROPOSED` Implementation)**:
  - All PostgreSQL timestamp columns use `TIMESTAMPTZ` stored in **UTC**.
  - Pure calendar dates (e.g., `joining_date`, `attendance_date`, `holiday_date`, `report_month`) use PostgreSQL `DATE` (or `YYYY-MM` string/first-of-month `DATE`) interpreted in the **gym's configured IANA timezone** (stored in `gym_settings.timezone`, e.g., `Asia/Kolkata`).
  - Outbound WhatsApp schedules and "today's workout" resolution convert current UTC time to the gym/member configured timezone before querying schedule dates (`FR-WA-003`).

---

## 7. Incoming and Outgoing WhatsApp Architecture

**CONFIRMED**: Members interact exclusively via the official **Meta WhatsApp Business Cloud API** using credentials owned and configured by the Gym Owner (`FR-WA-001`, `FR-WA-009`).

### 7.0 Centralised Meta Graph API Versioning & Platform Limits
- **Configurable API Version (`PROPOSED`)**: Do **not** permanently hardcode a fixed Graph API version (such as `v20+`) or static format caps in business logic. A currently supported Meta Graph API version will be selected during implementation and stored centrally (configurable via `env` / `gym_settings.meta_graph_api_version`).
- **Dynamic Platform Limit Verification**: Interactive message constraints (such as reply-button counts, interactive list row limits, and supported file sizes/MIME types) must be verified against Meta's active WhatsApp Cloud API documentation during integration rather than assumed static.
- **Window & Template Rules (`CONFIRMED`)**: All proactive notifications outside Meta's 24-hour customer service window must strictly enforce Meta-approved message templates (`FR-WA-009`).

### 7.1 Incoming WhatsApp Processing Architecture (Durable BullMQ Pipeline & Payload Minimisation)

Production **must not** rely on ephemeral in-process asynchronous Promises (which silently lose accepted webhooks if the Node.js process restarts or crashes). Instead, inbound webhooks follow a **durable persistence + BullMQ worker pipeline**:

1. **Webhook Verification (`GET /api/v1/webhooks/whatsapp`)**: Verifies Meta's `hub.verify_token` and returns `hub.challenge`.
2. **Raw-Body Signature Verification (`POST /api/v1/webhooks/whatsapp`)**: Every incoming POST verifies `X-Hub-Signature-256` (HMAC-SHA256) against the Owner's Meta App Secret using the exact **unmodified raw request body buffer** before JSON parsing. Unverified requests fail immediately with `401`.
3. **Durable Persistence, Per-Entry Logical Deduplication & Prompt ACK**:
   - Meta retries webhook deliveries aggressively if responses time out, and a **single Meta webhook HTTP POST payload (`entry[].changes[].value`) may contain multiple individual `messages[]` and/or `statuses[]` entries**.
   - Therefore, deduplication must happen **per individual entry** rather than once for the HTTP request body:
     - **Incoming Member Messages (`messages[]`)**: Extract Meta's individual message ID (`meta_event_key = MSG:<wamid>`). Re-deliveries of the same `wamid` are ignored via the `UNIQUE (meta_event_key)` constraint (`FR-WA-005`).
     - **Delivery Status Callbacks (`statuses[]`)**: Construct an event fingerprint combining **message ID, recipient, status, and timestamp** (e.g., `STATUS:<wamid>:<recipient_id>:<status>:<timestamp>`) so distinct delivery-status transitions for the same WhatsApp message (`sent` → `delivered` → `read` → `failed`) are preserved accurately and **never** incorrectly discarded as duplicates.
   - Each new logical entry is durably saved in `whatsapp_webhook_events` (`processing_status = 'RECEIVED'`, `minimised_payload`, `payload_expires_at`), updated to **`QUEUED`** (`queued_at = NOW()`, `bullmq_job_id`) upon enqueuing onto the Redis + BullMQ **`wa-inbound-events`** queue.
   - **Rule**: HTTP `200 OK` is returned to Meta **only after durable database persistence succeeds for all non-duplicate entries in the batch** (never before persistence, and never blocking Meta on slow downstream parsing or media downloads).
4. **Explicit Event Lifecycle States, Retry Tracking & Unprocessed Event Recovery**:
   - `whatsapp_webhook_events.processing_status`: `RECEIVED` → `QUEUED` → `PROCESSING` → `PROCESSED` | `DUPLICATE_IGNORED` | `NEEDS_CLARIFICATION` | `FAILED`.
   - Tracks `processing_attempts`, `next_retry_at`, `queued_at`, `processing_started_at`, `processed_at`, `error_detail`, `recovery_count`, and `last_recovered_at` cleanly in PostgreSQL.
   - **Outbox Recovery Sweeper**: A recurring BullMQ recovery job (`wa-webhook-recovery`) queries `whatsapp_webhook_events` stuck in `RECEIVED` or `QUEUED` beyond a short threshold (e.g., if Redis was temporarily unreachable at webhook receipt time), increments `recovery_count` / sets `last_recovered_at`, and safely re-enqueues them so accepted webhooks are never silently orphaned.
5. **Payload Minimisation & Unknown-Sender Retention (`PROPOSED` / `PENDING APPROVAL`)**:
   - `whatsapp_webhook_events.minimised_payload` stores **only** the minimal structured identifiers, timestamps, delivery statuses, and diagnostic fields needed for deduplication and parsing—never retaining unbounded full Meta payloads.
   - **Processed Payload Expiry**: After a finite retention period (`PROPOSED`: e.g., `webhook_raw_payload_retention_days = 30` days — **`PENDING APPROVAL`**) once domain records are committed, the cleanup job nulls `minimised_payload` and sets `payload_redacted_at = NOW()`; discontinued members' webhook PII is also explicitly purged upon permanent deletion (`FR-RET-002`).
   - **Unknown / Unmatched Sender Retention**: Inbound messages and webhook metadata from unrecognised phone numbers (`member_id IS NULL` / `unknown_sender_flag = TRUE`) obey a defined short finite retention (`PROPOSED`: e.g., `unknown_sender_retention_days = 30` days — **`PENDING APPROVAL`**) tracked via `whatsapp_messages.pii_retention_expires_at` and `whatsapp_webhook_events.payload_expires_at`, after which sender phone numbers and payloads are redacted/purged automatically so unsolicited third-party personal data is never kept indefinitely.
6. **Status Callbacks vs. Member Messages**:
   - BullMQ worker updates `whatsapp_messages` delivery states (`sent`, `delivered`, `read`, `failed`) and Meta error codes (`FR-WA-004`).
   - Inbound user messages extract `from` and invoke the member identification service (`Section 9`).
7. **Conversation State & Validation (`FR-WA-007`, `PC-023`)**:
   - Multi-step flows (workout reporting, holiday dates, photo angles) use `whatsapp_conversation_states` (with TTL expiry) and an intent/parser adapter supporting interactive replies (within active Meta Graph API interactive limits) or structured text (`PC-023` pending owner confirmation).
   - **Validation Safety Gate**: Unparseable, incomplete, ambiguous, or out-of-range submissions **never** mutate fitness/attendance tables; they transition to `NEEDS_CLARIFICATION`, prompt the member for clarification, and surface in the trainer website queue (`FR-WA-008`).
8. **Inbound Media Handling (Progress Photos)**:
   - Worker fetches temporary Meta download URL via configured Graph API (`GET /{version}/{media_id}`), downloads media privately, runs security/format validation & EXIF metadata stripping (`Section 10`), stores in **private cloud object storage**, records `whatsapp_media` + `progress_photos` (`review_status = PENDING_REVIEW`), and prompts the member if `FRONT` / `SIDE` / `BACK` angle is unclear (`WF-028`).

#### Mermaid Diagram 3: Incoming WhatsApp Processing

```mermaid
flowchart TD
    A["Meta Sends POST /api/v1/webhooks/whatsapp"] --> B{"Valid Raw-Body X-Hub-Signature-256?"}
    B -- "No" --> C["Reject 401 & Log Security Alert"]
    B -- "Yes" --> D["Split Webhook Batch & Compute Per-Entry meta_event_key<br/>(MSG: wamid OR STATUS: wamid+recipient+status+timestamp)"]
    D --> E{"Duplicate Event Already Exists?"}
    E -- "Yes" --> F["Mark DUPLICATE_IGNORED, Return 200 OK & Exit"]
    E -- "No" --> G["Durably Persist Minimised Event (RECEIVED) & Enqueue BullMQ (QUEUED)"]
    G --> H{"Durable DB Persist Succeeded?"}
    H -- "No" --> I["Return 500 So Meta Retries Safely"]
    H -- "Yes" --> J["Return Prompt 200 OK to Meta"]
    J --> K["BullMQ wa-inbound-events Worker Picks Up (PROCESSING)"]
    K --> L{"Event Category"}
    L -- "Delivery Status" --> M["Update whatsapp_messages Status & Set Event PROCESSED"]
    L -- "Inbound Message / Media" --> N["Normalise Sender Phone to E.164 & Identify Member (Section 9)"]
    N --> O{"Unique Active Member Resolved?"}
    O -- "Unrecognised / Archived" --> P["Log Only; Apply Unknown or Archived Policy; Never Mutate Active Records"]
    O -- "Shared Number Ambiguous" --> Q["Trigger Explicit Member Selection / Verification Prompt; Do Not Mutate"]
    O -- "Yes (Resolved)" --> R["Validate Intent & Conversation State"]
    R --> S{"Valid & Unambiguous?"}
    S -- "No" --> T["Set NEEDS_CLARIFICATION & Send Clarification Prompt; Flag Trainer Queue"]
    S -- "Yes & Text/Interactive" --> U["Save Holiday / Workout Set / Weight (Member-WhatsApp) & Set PROCESSED"]
    S -- "Yes & Image Media" --> V["Fetch Meta Media -> Validate, Strip EXIF & Store Privately -> progress_photos"]
    V --> W{"Front/Side/Back Angle Clear?"}
    W -- "No" --> X["Prompt Member for Angle & Queue for Trainer Review"]
    W -- "Yes" --> Y["Save Angle + Pending Trainer Review & Confirm via WhatsApp"]
```

### 7.2 Outgoing WhatsApp Messaging Architecture

1. **Template vs. Session Window Enforcement (`FR-WA-009`, `C-002`)**:
   - Outbound proactive messages (daily workout, daily diet, monthly photo reminders, holiday confirmations, monthly PDF delivery) initiated outside Meta's 24-hour customer service window **must** use Meta-approved message templates via the centrally configured Graph API version.
   - Conversational replies inside an active 24-hour window (when the member has just messaged the gym) can use standard interactive text/button/list messages respecting current Meta Graph API limits.
2. **Consent & Active Status Gate (`member_consents` History Lookup)**:
   - `member_consents` is an **append-only historical consent ledger** preserving prior grants and withdrawals rather than overwriting a single boolean flag.
   - Before queueing or dispatching **every** outgoing message, the dispatcher checks:
     1. `members.membership_status === 'ACTIVE'` (excluding `INACTIVE`, `ARCHIVED`, `DELETED`),
     2. The **latest** `member_consents` row for `(member_id, consent_type = 'WHATSAPP_MESSAGING')` ordered by `(created_at DESC, id DESC)` has `is_granted === true` and `revoked_at IS NULL` (returning consent provenance `consent_source`, `granted_at` / `revoked_at`), AND
     3. If the target phone number is shared across multiple members (`allow_shared_whatsapp_numbers = TRUE`), all planned outgoing recipient/privacy rules in `Section 9` must be satisfied before releasing personal workout/diet or sensitive progress/health content (future `whatsapp` module scope; not yet implemented).
   - Any newly recorded withdrawal (`is_granted = false`, `revoked_at = NOW()`) preserves historical rows while immediately blocking all subsequent outgoing dispatches (`FR-WA-003`).
3. **Idempotent Duplicate Prevention**: Outbound scheduled messages check a unique `idempotency_key` (e.g., `DAILY_WORKOUT:{member_id}:{local_date}`) in `whatsapp_messages` so scheduler or BullMQ restarts never duplicate dispatches.
4. **Failure Logging & Controlled Retry**: Meta API failures (`4xx`/`5xx`/rate limit) mark `whatsapp_messages.status = 'FAILED'` with `error_code` and `error_message` and surface on the website (`MOD-28`) where trainers/owner can trigger a manual retry (`WF-039`) or automated transient backoff (`PROPOSED`).

#### Mermaid Diagram 4: Outgoing WhatsApp Messaging

```mermaid
flowchart TD
    A["Trigger: BullMQ Scheduled Job OR Trainer Action OR System Reply"] --> B["Check ACTIVE Status, Latest member_consents & Shared-Number Privacy Gate (Section 9)"]
    B --> C{"Active, Consented & Authorised Recipient?"}
    C -- "No" --> D["Skip Send & Record Audit Reason if Manual"]
    C -- "Yes" --> E{"Idempotency Key Already Sent?"}
    E -- "Yes" --> F["Abort Duplicate Dispatch"]
    E -- "No" --> G{"Within 24h Member Customer Service Window?"}
    G -- "No (Proactive)" --> H["Build Approved Meta Template Payload (+ Media / PDF within Platform Limits)"]
    G -- "Yes (Active Session)" --> I["Build Interactive / Text / Clarification Payload"]
    H --> J["Insert QUEUED Row in whatsapp_messages"]
    I --> J
    J --> K["Call Configured Meta Graph API /{version}/.../messages"]
    K --> L{"Meta API Accepted?"}
    L -- "Yes (200)" --> M["Save meta_message_id & Status = SENT (Await Webhook Delivered/Read)"]
    L -- "No (Error)" --> N["Update Status = FAILED with Error Code & Details -> Alert Website"]
```

---

## 8. Owner and Trainer Authentication & Role-Based Permissions

### 8.1 Unified Authentication & Session Security Design (`CONFIRMED` Boundary / `PROPOSED` Controls)
Only **one consistent authentication mechanism** exists in the entire system—strictly for `users` with `role IN ('OWNER', 'TRAINER')`:
- **Zero Member Web Authentication (`CONFIRMED`)**: There is no `MEMBER` role, no member password/OTP web flow, and no member login route (`FR-AUTH-003`).
- **Primary Password Hashing (`PROPOSED`)**: Passwords **must** be hashed using **Argon2id** (`argon2id`, e.g., `memoryCost >= 19456 KiB` / 19–64 MiB, `timeCost >= 2`, `parallelism = 1` tuned to host capacity) with unique per-user cryptographic salts. Legacy weaker hashes are prohibited for new accounts.
- **Token & Cookie Architecture**:
  - **Short-Lived JWT Access Token (`PROPOSED`: `15 minutes`)**: Returned in login/refresh response JSON and held strictly **in React application memory** (never persisted in `localStorage` or `sessionStorage`), sent as `Authorization: Bearer <token>`.
  - **HTTP-Only Secure Refresh Cookie (`PROPOSED`: `7 days`)**: Issued via `Set-Cookie` with `HttpOnly`, `Secure` (HTTPS-only), `SameSite=Strict`, and scoped path `/api/v1/auth` so JavaScript cannot read the refresh credential.
- **Refresh Token Hashing, Rotation & Reuse Detection**:
  - Raw refresh tokens are never stored in PostgreSQL; only their cryptographic hashes (`SHA-256` / HMAC-SHA256) are stored in a `user_sessions` table grouped by `token_family_id` and `expires_at`.
  - Every `POST /api/v1/auth/refresh` verifies the active session hash and `users.is_active === true`, rotates a brand-new refresh token, and invalidates the previous token hash.
  - **Reuse Detection**: If a previously rotated/revoked refresh token hash is replayed, the backend immediately revokes the entire `token_family_id` (forcing re-authentication and logging a security audit event).
- **Session Revocation & Trainer Deactivation (`FR-AUTH-005`)**:
  - `POST /api/v1/auth/logout` revokes the current refresh session family in PostgreSQL and clears the cookie.
  - When the Owner deactivates a trainer (`users.is_active = false`), the backend **atomically revokes all active `user_sessions` for that trainer** and blocks subsequent requests immediately (access middleware enforces active status via short-TTL Redis revocation cache/DB lookup so deactivated trainers cannot keep using remaining minutes of an access token).
- **CSRF Protection**:
  - Protected REST API mutations authenticate via explicit `Authorization: Bearer` header (immune to cross-site cookie auto-submission).
  - Cookie-backed auth endpoints (`POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`) enforce **`SameSite=Strict` + strict `Origin`/`Referer` allowlist verification + custom CSRF protection header / double-submit CSRF token validation**.
- **Exact Frontend-Origin CORS Configuration**:
  - Express `cors` middleware enforces an **exact configured HTTPS origin allowlist** (`CORS_ALLOWED_ORIGIN` validated by Zod at boot, e.g., `https://admin.<gymdomain>`), sets `credentials: true`, rejects wildcard `*`, and restricts allowed methods/headers strictly.

### 8.2 Role-Based Access Control (RBAC)

| Permission Area | Owner | Trainer | Enforcement Strategy |
|---|---|---|---|
| Manage Trainers & Permissions | Allowed | Denied (`403`) | `requireRole('OWNER')` |
| App & WABA Settings / Credentials | Allowed | Denied (`403`) | `requireRole('OWNER')` |
| View Audit Logs | Allowed | Denied (`403`) | `requireRole('OWNER')` |
| Retention Policy, Legal Holds & Deletion Monitoring / Retries | Allowed | Denied (`403`) | `requireRole('OWNER')` *(pending `PC-031` for legal holds)* |
| Archived Members Directory (`PC-030`) | Allowed | **Fail-Closed Default `OWNER_ONLY`** (`OWNER_AND_PERMITTED_TRAINERS` only if `PC-030` approved) | `requireArchiveAccess` + `PC-003` scope |
| Manage Exercise Library & Common Templates | Allowed | Configurable (`can_manage_templates`, `can_manage_exercises`) | Owner-configured flags on `trainers` |
| Active Member Records, Plans, Attendance, Submissions, Reports | All Members | **Fail-Closed Default `ASSIGNED_ONLY`** (`ALL_MEMBERS` only if `PC-003` approved) | `scopeMemberAccess` middleware |

**Fail-Closed Defaults for Pending Clarifications `PC-003` and `PC-030`**:
Until the Gym Owner formally confirms `PC-003` and `PC-030`, `gym_settings.trainer_member_scope` defaults to **`'ASSIGNED_ONLY'`** (not `'ALL_MEMBERS'`) and `gym_settings.archived_member_access_scope` defaults to **`'OWNER_ONLY'`**. Both are evaluated centrally by `memberScopeMiddleware` / `archiveScopeMiddleware` so confirming the policy requires a configuration update rather than code rework.

---

## 9. Member Identification Through Registered WhatsApp Numbers

- **Standard Format**: Every member's WhatsApp number is validated on registration/edit and stored in **canonical E.164 international format** (e.g., `+919876543210`, digits with leading `+` and country code, no spaces/dashes) in `members.whatsapp_number_e164`.
- **Owner-Controlled Shared vs. Unique WhatsApp Number Policy (`IMPLEMENTED`)**:
  - **Gym Settings Toggle (`allowSharedWhatsappNumbers`)**: Managed exclusively through the Owner-authorized Gym Settings API (`GET /api/v1/gym-settings` and `PATCH /api/v1/gym-settings` via `authenticate` + `authorize("OWNER")`, plus same-origin and CSRF validation on `PATCH`), backed by `gym_settings.allow_shared_whatsapp_numbers` (`BOOLEAN NOT NULL DEFAULT FALSE`).
  - **Policy Behaviour**:
    - When `allowSharedWhatsappNumbers = false` (default): duplicate `whatsappNumberE164` registrations are rejected.
    - When `allowSharedWhatsappNumbers = true`: multiple separate member profiles may register and use the same `whatsappNumberE164` (backed by non-unique index `members_whatsapp_number_e164_idx` in migration `20261226T1621_allow_shared_member_whatsapp_numbers`).
  - **Application & Database Enforcement**:
    - **Member Registration Check**: Inside `registerMember` (`src/modules/members/members.service.js`), the service reads `GymSettings.allowSharedWhatsappNumbers` (`singletonKey: true`) inside a database transaction (`db.transaction(...)`). When `allowSharedWhatsappNumbers !== true` and a member with the same `whatsappNumberE164` already exists, it throws HTTP `409` (`MEMBER_CONFLICT`).
    - **Independent PostgreSQL Trigger Enforcement**: Two PostgreSQL triggers enforce the policy at the database layer independently of application checks:
      - `trg_members_enforce_whatsapp_number_policy` (`BEFORE INSERT OR UPDATE OF whatsapp_number_e164 ON public.members`, calling `public.enforce_member_whatsapp_number_policy()`) rejects duplicate numbers when `gym_settings.allow_shared_whatsapp_numbers` is not `TRUE` (raising `unique_violation` with `CONSTRAINT = 'members_whatsapp_number_e164_policy'`).
      - `trg_gym_settings_prevent_shared_whatsapp_disable` (`BEFORE UPDATE OF allow_shared_whatsapp_numbers ON public.gym_settings`, calling `public.prevent_disabling_shared_member_whatsapp_numbers()`) prevents the Owner from disabling `allowSharedWhatsappNumbers` (`FALSE`) while duplicate `whatsapp_number_e164` values exist in `members`.
    - **Concurrency Protection**: Both trigger functions acquire the same transaction-level PostgreSQL advisory lock (`pg_catalog.pg_advisory_xact_lock(741852963::bigint)`) so concurrent member registrations/updates and `gym_settings` toggle updates cannot race past the policy check.
    - **Error Mapping**: Database duplicate violations referencing `members_whatsapp_number_e164_policy` are caught in `members.service.js` and mapped to HTTP `409` (`MEMBER_CONFLICT`), matching the application-level duplicate rejection.
- **Limitations & Unimplemented Inbound/Outbound Shared-Number Scope**:
  - **Separate Profiles Preserved**: Sharing a WhatsApp phone number **never merges** member profiles, subscriptions, fitness goals, health records, consents, or progress history; each member remains a distinct record in `members`.
  - **No Member Website Access (`CONFIRMED`)**: Gym members **must not** receive website accounts, logins, passwords, or dashboards. All member interactions remain exclusively through WhatsApp.
  - **Inbound Identity Disambiguation (`NOT YET IMPLEMENTED`)**: Multiple profiles sharing one WhatsApp number will eventually require inbound WhatsApp identification using **Member Code + PIN** (or equivalent verification) before mutating any member data. **Inbound WhatsApp webhook processing, shared-number disambiguation, and Member Code + PIN verification are not yet implemented in this repository** (planned for the future `whatsapp` module).
  - **Planned Future Shared-Number Safeguards (`PROPOSED` / Not Yet Implemented)**:
    1. When implemented in the future `whatsapp` module, `whatsapp_conversation_states` (keyed by `sender_e164` with nullable `member_id`) is intended to buffer pre-identification state (`MEMBER_DISAMBIGUATION`) and verify secondary identity (`Member Code + PIN` / `whatsapp_member_pin_hash`) before binding `member_id`, routing ambiguous or failed attempts to `NEEDS_CLARIFICATION` (`WF-038`).
    2. Outgoing shared-number recipient authorisation (`Table 47: member_whatsapp_recipient_authorizations`) and suppression of sensitive health/report dispatches to unverified shared recipients are also design proposals for the future `whatsapp` module and are not yet implemented.
- **Planned Member Phone-Number Changes & Lifecycle Edge Cases**:
  - Changing `members.whatsapp_number_e164` (when implemented) will execute inside an audited transaction that obeys `trg_members_enforce_whatsapp_number_policy`, invalidates active `whatsapp_conversation_states` rows for the member or prior number, and logs a scrubbed change entry in `audit_logs`.
  - Meta's Cloud API delivers `wa_id` / `from` as digits with country code (e.g., `919876543210`), normalised to `+919876543210` before lookup.
  - **Temporarily Paused Member (`membership_status = 'INACTIVE'`)**: Routine daily outbound dispatches are suspended without triggering deletion.
  - **Archived / Discontinued Member (`membership_status = 'ARCHIVED'`)**: Routine outbound messages remain blocked and incoming workout/weight/holiday submissions are **never** saved as active-member routine data (`FR-RET-001`).
  - **Permanently Deleted Member**: Once permanently purged (`DELETED` / deleted row), the number no longer matches any member record and is treated as unrecognised until re-registered (`FR-RET-004`).
  - **Unrecognised Number**: No match in `members` → logged in `whatsapp_messages` (`member_id = NULL`) and handled per `PC-024` without exposing any member data.

---

## 10. Media Handling, File-Upload Controls & Privacy

1. **Logical Storage Separation (`PROPOSED`)**:
   - `exercise-media/{exercise_id}/{uuid}.{ext}` — Reusable exercise demonstration photos and videos (`MOD-06`). **Protected from individual member deletion workflows (`FR-RET-003`)**.
   - `progress-photos/{member_id}/{yyyy-mm}/{uuid}.{ext}` — Strictly private member Front/Side/Back monthly progress photos (`MOD-22`).
   - `whatsapp-inbound-media/{member_id}/{yyyy-mm}/{uuid}.{ext}` — Strictly private member-submitted WhatsApp media copies (`MOD-15`, `MOD-22`).
   - `monthly-reports/{member_id}/{yyyy-mm}/report-{uuid}.pdf` — Strictly private monthly PDF reports (`MOD-25`).
2. **Strict Non-Public Access & Short-Lived Signed URLs (`NFR-SEC-003`)**:
   - The cloud storage bucket must have **Public Access Blocked** at the bucket policy level.
   - Progress photos and PDFs are served to authenticated Owner/Trainers on the website strictly via **short-lived pre-signed GET URLs (`TTL <= 300s`)** after verifying RBAC + `PC-003` / `PC-030` scope.
3. **End-to-End File-Upload Security Controls (`PROPOSED`)**:
   - **Allowlisted Extensions**: Strictly permit approved extensions only (e.g., `.jpg`, `.jpeg`, `.png`, `.webp` for images; `.mp4`, `.mov` for exercise videos; `.pdf` generated server-side). Reject executable/script/HTML extensions.
   - **Server-Side MIME & Magic-Byte Inspection**: Inspect actual file header bytes (magic bytes) rather than trusting client-supplied `Content-Type` headers or filenames.
   - **Generated Filenames & Path Neutralisation**: Replace all original filenames with cryptographically random UUID filenames; never concatenate user strings into storage paths.
   - **Malware Scanning (Where Available)**: Pass uploaded and WhatsApp-downloaded binaries through an available malware scanner (e.g., ClamAV daemon / object-storage quarantine scan hook) before marking assets active; quarantined files fail cleanly and alert administrators.
   - **Image Metadata Stripping (EXIF/GPS/Device Removal)**: Strip EXIF, GPS location tags, and camera metadata during image ingestion/re-encoding (`sharp`) for member progress photos and uploaded images so sensitive device/location data is never stored.
4. **Channel-Separated Media Restrictions (`PROPOSED`)**:

| Media Channel | Source & Destination | Validation & Size / Format Policy |
|---|---|---|
| **A. Trainer-Uploaded Media (Website)** | Owner/Trainer → Private Website → Object Storage (`exercise-media/`, manual `progress-photos/`) | Extension allowlist + MIME + magic-byte check + UUID filename + EXIF strip on images + malware scan where available. Allows larger trainer exercise videos (`PROPOSED`: e.g., up to 50–100 MB, with optional compression if also sent via WhatsApp). |
| **B. Incoming WhatsApp Media (Member)** | Member → Meta Cloud API → BullMQ Worker → Object Storage (`progress-photos/`, `whatsapp-inbound-media/`) | Authenticated download from Meta `GET /{version}/{media_id}` using Owner token; strict inbound size cap + image extension/magic-byte check (`JPEG`/`PNG`/`WebP`) + **mandatory EXIF stripping** + malware scan where available. |
| **C. Outgoing WhatsApp Media (System)** | Object Storage / PDF Renderer → Meta Graph API (`/{version}/.../messages`) → Member | Must strictly satisfy active Meta WhatsApp Cloud API format and size limits **verified against the selected Graph API version during integration** (not hardcoded here). For `PC-015` (direct video vs. public demo link) and `PC-016` (PDF attachment), oversized trainer videos require compressed WhatsApp derivatives or approved central non-sensitive demo links—never member web login URLs. |

---

## 11. Background Jobs and Scheduled Messaging

**PROPOSED**: Background jobs and scheduled deletions execute via **Redis + BullMQ** workers paired with persistent job-state records in PostgreSQL so scheduled runs, delayed notifications, retries, and locks survive server restarts reliably. Key scheduled jobs:

| Job / Queue Name | Schedule (`gym_settings.timezone`) | Purpose | Safety / Idempotency |
|---|---|---|---|
| **Daily Workout & Diet Dispatch (`wa-daily-dispatch`)** | Configurable daily time (`PC-014`) | Sends today's workout (or rest/holiday notice) + Veg/Non-Veg diet strictly to `membership_status = 'ACTIVE'` opted-in members (excluding `INACTIVE`/`ARCHIVED`/`DELETED`). | Unique `idempotency_key` per `(member_id, msg_type, local_date)`. |
| **Inbound Webhook Worker (`wa-inbound-events`)** | Event-driven (immediate BullMQ enqueue) | Processes durably persisted WhatsApp messages, media downloads, conversation states, and status callbacks asynchronously (`Section 7.1`). | Unique `meta_event_id` deduplication + DB status (`PROCESSED`/`FAILED`). |
| **Webhook Recovery & Purge (`wa-webhook-recovery`)** | Every 5–15 minutes / daily purge | Re-enqueues stuck `RECEIVED`/`QUEUED` webhook events after outages, redacts expired `whatsapp_webhook_events.minimised_payload`, and purges expired unknown-sender PII (`PENDING APPROVAL`). | Idempotent status & expiry checks. |
| **Subscription Expiry Scanner (`subscription-expiry`)** | Daily after midnight gym local time | Identifies `ACTIVE` members whose `subscription_end_date` has passed with no renewal, moves them to `ARCHIVED` (`WF-040`, `WF-042`), cancels pending routine WA jobs, and sets `deletion_status = 'PENDING'` with scheduled deletion date (never touches paused `INACTIVE` accounts unless confirmed expiry rules apply). | Transactional state check prevents duplicate archival or overwriting manual discontinuation or renewed dates. |
| **Advance Deletion Notice (`advance-deletion-notice`) *(PENDING APPROVAL `PC-027`–`PC-029`)*** | Daily | If approved and enabled by Owner, sends advance WhatsApp notice `X` days before `deletion_scheduled_at`. | Checks latest valid `WHATSAPP_MESSAGING` consent; skips reactivated/held members. |
| **Scheduled Deletion Scanner & Worker (`member-permanent-deletion`)** | Daily scan + queued worker execution | Verifies `retention_policies.approval_status = 'APPROVED'`, identifies **`ARCHIVED`** members (never `INACTIVE` pauses) with `deletion_status = 'PENDING'` and due date reached, builds persistent deletion manifest, verifies non-reactivation & no legal hold, writes `PURGE_INTENT`, executes idempotent cloud purge + PostgreSQL purge (`DB_PURGE_COMMITTED`) + `audit_logs` PII scrub, and confirms external `PURGE_COMMITTED` (`WF-049`–`WF-051`). | Atomic `PROCESSING` DB lock + unique active BullMQ job ID per `member_id` + `APPROVED` policy gate + `ON DELETE SET NULL` job survival prevents premature/duplicate/orphaned runs. |
| **Monthly Photo Reminder (`wa-monthly-reminder`)** | Configurable day near month-end | Reminds `ACTIVE` consented members via WhatsApp to submit Front, Side, Back photos. | Unique `idempotency_key` per `(member_id, 'PHOTO_REMINDER', yyyy_mm)`. |
| **Month-End Analysis Compiler (`monthly-analysis`)** | End of month (or on demand) | Compiles 6-pillar metrics & Marathi/English draft observations into `monthly_analysis` (`DRAFT`). | Upserts draft cleanly without overwriting `APPROVED` reports. |
| **Conversation State Expiry (`wa-state-expiry`)** | Hourly | Expires stale multi-step WhatsApp conversations (`whatsapp_conversation_states`). | Prevents stale workout replies from matching next day's workout. |
| **Outbound Retry Sweeper (`wa-retry-sweeper`)** | Periodic (with cap) | Optionally retries transient Meta `5xx`/network errors (`PROPOSED`, respecting max retries). | Never retries permanent `4xx` / opt-out errors; manual retry always available on UI. |

---

## 12. Monthly Report Generation Architecture

1. **Data Aggregation**: Pulls strictly from committed PostgreSQL tables for the selected `(member_id, report_month)` using the gym's local timezone boundaries:
   - Attendance (`Scheduled`, `Attended`, `Absent`, `Approved leave`, `Scheduled rest day` — never treating rest days as absences).
   - Workout completion (`assigned_exercises`, `completed_exercises`, `assigned_sets`, `completed_sets`, `incomplete_sets`, `completion_percentage`).
   - Strength progression (`strength_history` start-of-month vs. end-of-month/previous-month per exercise).
   - Body progress (`weight_logs` starting/current/delta, `body_measurements` comparisons, `progress_photos` previous vs. current month).
   - Estimated calories (`calorie_estimates` per workout and monthly sum, explicitly flagged as estimates).
   - Consistency indicators (attendance %, completion %, holiday frequency, incomplete workout frequency, weight logging regularity).
2. **Factual Observation Drafts (`FR-REP-002`)**: Rule-based template engine formats factual Marathi and English draft statements citing recorded numbers only—strictly prohibiting diagnostic or causal medical claims.
3. **Human Review & Approval Gate (`FR-REP-003`, `FR-REP-005`)**: Trainer reviews, edits remarks/suggestions on the private website, and clicks **Approve**.
4. **PDF Rendering & WhatsApp Delivery (`FR-REP-004`, `PC-016`)**:
   - Renders all 12 sections into a branded A4 PDF with embedded Unicode Devanagari fonts (e.g., Noto Sans Devanagari) and optional PDF password protection if confirmed by `PC-016`.
   - Saves PDF privately in object storage and, when trainer clicks **Send via WhatsApp**, dispatches directly as a WhatsApp document/attachment (`FR-REP-005`) without requiring any website access by the member.

### 12.1 Mermaid Diagram 5: Monthly Report Generation & WhatsApp Delivery

```mermaid
flowchart TD
    A["Month-End Trigger or Trainer Requests Report"] --> B["Aggregate 6 Pillars from PostgreSQL<br/>(Attendance, Sets, Strength, Body/Photos, Calories, Consistency)"]
    B --> C["Generate Factual Marathi/English Draft Observations<br/>(No Medical/Causal Claims)"]
    C --> D["Save monthly_analysis & monthly_reports (Status: DRAFT)"]
    D --> E["Trainer Reviews, Edits Remarks & Next-Month Suggestions on Private Website"]
    E --> F{"Trainer Approves?"}
    F -- "No" --> E
    F -- "Yes" --> G["Fetch Private Signed Photo URLs & Render 12-Section Unicode PDF"]
    G --> H["Store PDF in Private Object Storage & Mark Status: APPROVED"]
    H --> I["Trainer Clicks Send via WhatsApp"]
    I --> J["Dispatch PDF Directly as WhatsApp Document/Protected Attachment"]
    J --> K["Record Delivery Status in whatsapp_messages"]
```

---

## 13. Member Lifecycle, Data Retention & Automatic Deletion Architecture (`MOD-30`)

This section defines the backend architecture for controlled membership discontinuation, immediate restricted archival, reactivation, legal exceptions, and safe Redis + BullMQ scheduled permanent deletion (`FR-RET-001`–`FR-RET-007`).

### 13.1 Standardised Membership vs. Deletion Lifecycle States & Transitions
Membership status and deletion workflow status are **strictly separated** across `members.membership_status` and `members.deletion_status` / `deletion_jobs.status` so lifecycle reporting and asynchronous deletion pipelines never overload the same status field:

1. **Membership Lifecycle Status (`members.membership_status`)**:
   - `ACTIVE`: Active membership with valid subscription; full trainer access, daily WhatsApp workout/diet automation, and routine WhatsApp submission processing enabled.
   - `INACTIVE`: **Temporarily paused membership** (only if a temporary-pause policy is supported by the gym). Routine daily WhatsApp automation is suspended, **historical data is preserved without triggering retention deletion**, and the automatic deletion worker **must NEVER** treat `INACTIVE` as permanent discontinuation.
   - `ARCHIVED`: **Permanently discontinued or expired membership** within the restricted retention period (`PENDING_DELETION` countdown active). Excluded from default active rosters, daily WhatsApp automation disabled, pending routine messages cancelled, new plan assignments blocked, and routine inbound WhatsApp replies blocked from active tables; eligible for permanent deletion once the `APPROVED` retention period expires (unless reactivated or held).
   - `DELETED`: Transient terminal marker set immediately before final row deletion inside the PostgreSQL purge transaction.
2. **Deletion Status (`members.deletion_status` / `deletion_jobs.status`)**:
   - Member field (`members.deletion_status`): `NOT_SCHEDULED` *(used for `ACTIVE` and paused `INACTIVE`)* → `PENDING` *(set upon entering `ARCHIVED`; UI label: `PENDING_DELETION`)* | `HOLD_APPLIED` → `PROCESSING` → `COMPLETED` | `FAILED`.
   - Job record (`deletion_jobs.status`): `PENDING` → `PROCESSING` → `COMPLETED` | `FAILED` | `CANCELLED`.
3. **Subscription Expiry vs. Manual Discontinuation Interaction**:
   - **Manual Discontinuation vs. Temporary Pause**: Staff uses `ARCHIVED` (`discontinued_at` set) for permanent membership discontinuation (entering retention countdown immediately), whereas a temporary pause (`INACTIVE`, if enabled) never schedules `deletion_jobs` or sets `deletion_scheduled_at`. The daily `subscription-expiry` scanner ignores already-`ARCHIVED` members so `archived_at` is never overwritten.
   - **Automatic Expiry**: When `subscription_end_date` passes without renewal on an `ACTIVE` member, the `subscription-expiry` job transitions `membership_status = 'ARCHIVED'`, sets `archived_at`, stops automation, and schedules deletion (`deletion_status = 'PENDING'`). Calling manual discontinuation afterwards returns an idempotent conflict/already-archived notice rather than resetting the retention timer.
   - **Archive Access (`PC-030` Pending)**: Restricted read-only access to archived records is enforced for Owner only vs. Owner + permitted Trainers per `PC-030`.

### 13.2 Retention Policy Service & Mandatory Approval Gate
- Centralises retention rules in `retention_policies` (`PROPOSED` default: **90 days** — **`PENDING APPROVAL` `PC-025`**; NOT a confirmed policy or statutory duration under Indian law).
- **Mandatory Policy Approval Guard**: Automated permanent deletion jobs **must NOT execute** unless the governing active policy has `retention_policies.approval_status === 'APPROVED'` AND `is_current === true`. While `PROPOSED` or `PENDING_APPROVAL`, members may still be archived upon expiry/discontinuation, but live permanent deletion remains locked until formal Owner approval.
- Computes `deletion_scheduled_at` using the Owner-approved countdown anchor (`SUBSCRIPTION_END_DATE` vs. `DISCONTINUED_AT` — **`PENDING APPROVAL` `PC-026`**) plus `retention_duration_days`.
- Also manages separate finite retention settings for `external_reconciliation_ttl_days` (`PC-032`) and `audit_log_retention_days` (`PENDING APPROVAL`).
- Calculates live remaining retention days and surfaces both `membership_status` and `deletion_status` separately on the private management website.

### 13.3 Cross-Store Consistency & Scheduled Deletion Worker (`Redis + BullMQ`)
Because **PostgreSQL ACID transactions, cloud object storage (`S3-compatible`), and the External Reconciliation Ledger cannot share one atomic two-phase commit**, permanent deletion uses an **idempotent manifest-first saga** with distinct internal and external purge event names:
- **Internal PostgreSQL audit event (`deletion_audit_logs.lifecycle_event`)**: **`DB_PURGE_COMMITTED`** (confirms PostgreSQL member tables and `audit_logs` PII scrubs committed).
- **External reconciliation ledger events**: **`PURGE_INTENT`** (intent logged before purge; never treated as completed) → **`PURGE_COMMITTED`** (final cross-store completion recorded externally after cloud + DB purges commit).

1. **Daily Eligibility Scan**: Confirms an active policy with `approval_status = 'APPROVED'` exists, then queries strictly `membership_status = 'ARCHIVED'` members (never temporarily paused `'INACTIVE'` members), with `deletion_status = 'PENDING'` and `deletion_scheduled_at <= NOW()`.
2. **Pre-Flight Safety Guards (Before Destructive Action)**:
   - Re-verifies the member was **not** reactivated (`membership_status === 'ARCHIVED'`, neither `ACTIVE` nor paused `INACTIVE`).
   - Queries `legal_retention_holds` (`EXCEPTION`, `is_active = TRUE`) to confirm zero active holds protect the record (`WF-054`).
   - Confirms any Owner-approved advance deletion notification lead window (`PC-027`–`PC-029`, `PENDING APPROVAL`) has elapsed.
3. **Atomic Lock, FK Survival & Persistent Manifest Creation (Before Any Delete)**:
   - Acquires an atomic `PROCESSING` lock (`locked_at = NOW()`) via conditional update (`WHERE deletion_status IN ('PENDING', 'FAILED')`) and deterministic BullMQ `jobId = delete-member-${memberId}`.
   - **Deletion Job Foreign-Key Integrity & Adjacent Table Dependencies**: `deletion_jobs` **must survive** after the `members` row is removed in `Step C` so `Step D` (external ledger `PURGE_COMMITTED`) and post-DB failure retries never fail or lose state. Use a nullable member FK with **`ON DELETE SET NULL`** alongside a preserved **pseudonymous `target_member_uuid`** (`member_uuid`) on `deletion_jobs`. Adjacent tables follow matching safety rules:
     - `audit_logs`: nullable `subject_member_id` without a cascading delete FK (rows survive deletion with `old_values`/`new_values` PII scrubbed until `retention_expires_at`).
     - `deletion_audit_logs`: standalone internal ledger referencing `deletion_job_id` (no cascading FK to `members`).
     - `legal_retention_holds`: `ON DELETE RESTRICT` against active holds (`is_active = TRUE` blocks deletion); historical released hold rows are removed explicitly inside the ordered `Step C` transaction only after pre-flight confirms zero active holds.
     - **No cascading delete may ever drop `deletion_jobs` or prevent final external reconciliation.**
   - **Before deleting any cloud object or database row**, builds and commits `deletion_jobs.storage_manifest_json` (`last_error_step = 'MANIFEST'` if invalid) enumerating all member-owned cloud object keys (`progress_photos`, `monthly_reports`, `whatsapp_media`) and validates every key against allowed member-owned prefixes.
4. **Ordered Destructive Execution (`PURGE_INTENT` → Storage → DB (`DB_PURGE_COMMITTED`) → External `PURGE_COMMITTED`)**:
   - **Step A — External Ledger `PURGE_INTENT` Write**: Appends `lifecycle_event = 'PURGE_INTENT'` (pseudonymous `deleted_member_uuid`, `deletion_job_id`, `occurred_at`, finite `ttl_expires_at`) to the **External Deletion Reconciliation Ledger** and sets `deletion_jobs.external_ledger_intent_at = NOW()`. **`PURGE_INTENT` is NEVER treated as a completed deletion.**
   - **Step B — Cloud Storage Purge (`Section 13.4`)**: Executes idempotent cloud deletions from `storage_manifest_json` and records `deletion_jobs.storage_purged_at = NOW()` once all member binaries are absent.
   - **Step C — Explicit Ordered PostgreSQL Deletion Transaction (`prisma.$transaction`)**: Deletes member-owned rows in dependency-safe order (`member_workout_exercises`, `member_workout_days`, `member_workout_assignments`, `member_diet_meals`, `member_diet_assignments`, `workout_set_logs`, `workout_sessions`, `strength_history`, `strength_progression_suggestions`, `calorie_estimates`, `schedule_adjustments`, `attendance`, `leave_requests`, `weight_logs`, `body_measurements`, `member_health_readings`, `progress_photos`, `trainer_remarks`, `monthly_reports`, `monthly_analysis`, `whatsapp_media`, `whatsapp_messages`, member PII in `whatsapp_webhook_events`, `whatsapp_conversation_states`, `member_reactivation_history`, released `legal_retention_holds`, `member_goals`, `member_health_records`, `member_consents`, `members`)—never using broad SQL `ON DELETE CASCADE` on shared tables or on `deletion_jobs` (`ON DELETE SET NULL` sets nullable FK reference to `NULL` while preserving `deletion_jobs` + pseudonymous `target_member_uuid`). Inside the same transaction:
     - Scrubs member-identifying `old_values`/`new_values` in `audit_logs` (`WHERE subject_member_id = memberId`, setting `pii_scrubbed_at = NOW()` and finite `retention_expires_at`),
     - Inserts the **internal operational confirmation** row into PostgreSQL `deletion_audit_logs` (`lifecycle_event = 'DB_PURGE_COMMITTED'`), and
     - Sets `deletion_jobs.db_purged_at = NOW()` while leaving `deletion_jobs.status = 'PROCESSING'` until `Step D` commits externally.
   - **Step D — External Ledger `PURGE_COMMITTED` Write & Job Completion**: Appends `lifecycle_event = 'PURGE_COMMITTED'` to the **External Deletion Reconciliation Ledger**, sets `deletion_jobs.external_ledger_committed_at = NOW()`, marks `deletion_jobs.status = 'COMPLETED'`, `completed_at = NOW()`, and scrubs `storage_manifest_json`.

### 13.4 File Deletion Service & Shared Exercise Media Protection
- Deletes **actual binary objects** in private cloud object storage belonging solely to the discontinued member:
  - Monthly Front/Side/Back photographs (`progress-photos/{member_id}/...`)
  - Member-submitted WhatsApp media copies—including any member-submitted videos (`whatsapp-inbound-media/{member_id}/...`)
  - Generated monthly PDF reports (`monthly-reports/{member_id}/...`)
- **Strict Shared Asset Protection (`FR-RET-003`)**: Enforces an explicit **allowlist** requiring keys to start with `progress-photos/${memberId}/`, `whatsapp-inbound-media/${memberId}/`, or `monthly-reports/${memberId}/`, paired with an explicit **denylist/assertion** rejecting `exercise-media/` or shared template prefixes. Even a corrupt manifest entry cannot delete shared gym exercise demonstrations.
- **Idempotency**: Deleting an already-removed cloud key (`404` / `NoSuchKey`) is treated as idempotent success so retries after partial outages converge cleanly.

### 13.5 Safe Retries, Partial Failure Recovery & Deletion Monitoring (`FR-RET-005`, `FR-RET-006`)
- **Preventing False `COMPLETED` Status**: Any error during Step A/D (`RECONCILIATION_LEDGER`), Step B (`STORAGE`), or Step C (`DATABASE`) rolls back the active DB transaction (if in Step C), sets `deletion_jobs.status = 'FAILED'` and `last_error_step` (`'PRECHECK' | 'MANIFEST' | 'STORAGE' | 'DATABASE' | 'RECONCILIATION_LEDGER'`), preserves `storage_manifest_json`, `external_ledger_intent_at`, `storage_purged_at`, and `db_purged_at`, and **never** sets `COMPLETED` or writes `PURGE_COMMITTED`.
- **Deterministic Recovery Across Failure Modes**:
  - *External `PURGE_INTENT` Write Fails (Step A)*: Zero cloud or DB deletes executed; retry writes `PURGE_INTENT` cleanly.
  - *Cloud Storage Fails (Step B)*: `PURGE_INTENT` remains uncommitted in the External Ledger and PostgreSQL member rows remain untouched; retrying skips already-removed `404` cloud keys idempotently until storage succeeds.
  - *PostgreSQL Transaction Fails After Storage Purge (Step C)*: `storage_purged_at` is already recorded (and S3 deletes are idempotent); retrying resumes cleanly into Step C + Step D without failing on absent cloud objects.
  - *External `PURGE_COMMITTED` Write Fails After DB Purge (Step D)*: Because `deletion_jobs` survived the `members` row delete (`ON DELETE SET NULL` nullable FK + preserved pseudonymous UUID) with `db_purged_at` and `storage_purged_at` committed, `deletion_jobs.status` updates to `FAILED` (`last_error_step = 'RECONCILIATION_LEDGER'`), PostgreSQL retains `DB_PURGE_COMMITTED` internally, and retrying skips already-purged S3/DB steps, writes `PURGE_COMMITTED` to the External Ledger, and transitions `deletion_jobs.status = 'COMPLETED'`.
  - *Worker Crash Recovery*: BullMQ stalled-job detection + `locked_at` timeout re-queues interrupted `PROCESSING` jobs cleanly.
- **Bounded Auto-Retry & Admin Manual Retry**: BullMQ performs bounded exponential-backoff retries (`PROPOSED`: 3–5 attempts) before surfacing persistent failures in the Owner monitoring dashboard (`GET /api/v1/retention/deletion-jobs?status=FAILED`) with step diagnostics and `POST /api/v1/retention/deletion-jobs/:jobId/retry`.

### 13.6 Reactivation Handling (`FR-RET-004`)
- Returning members inside the archive/retention window are matched by verified WhatsApp number (`E.164`) or `member_code` (`WF-045`).
- Upon Trainer/Owner reactivation confirmation:
  1. Checks `deletion_jobs.status` is neither `COMPLETED` nor actively `PROCESSING` (and checks no uncommitted `PURGE_INTENT` where `storage_purged_at` already removed binaries—aborting cleanly with `409 Conflict` / `410 Gone`).
  2. Inside a single DB transaction + BullMQ removal: removes any queued BullMQ deletion job (`job.remove()`), cancels pending `deletion_jobs` row (`status = 'CANCELLED'`), sets `members.deletion_status = 'NOT_SCHEDULED'`, clears `deletion_scheduled_at`, sets `members.membership_status = 'ACTIVE'` with new `subscription_start_date` / `subscription_end_date`, and logs an entry in `member_reactivation_history`.
  3. Preserves all prior workout logs, strength history, weights, measurements, health readings, photos, and reports.
  4. Inserts a new `WHATSAPP_MESSAGING` consent row into append-only `member_consents` (`consent_source = 'REACTIVATION_RECONFIRMED'`) before resuming WhatsApp schedules.
- Once permanent deletion (`COMPLETED` / `PURGE_COMMITTED`) has executed, reactivation of prior records is impossible; returning individuals must be registered as new members.

### 13.7 Internal Deletion Confirmation, Backup-Independent External Ledger & Audit Privacy
- **A. PostgreSQL `deletion_audit_logs` (Internal Confirmation Only)**:
  - Serves strictly as an **internal operational deletion confirmation** inside PostgreSQL once `Step C` commits. Stores minimal fields (`deleted_member_uuid`, `deletion_job_id`, `policy_id`, `retention_days_applied`, `lifecycle_event = 'DB_PURGE_COMMITTED'`, `private_files_deleted_count`, `db_tables_purged`, `deleted_at`), restricted to `OWNER` role only, governed by its own finite internal retention (`retention_expires_at` / `audit_log_retention_days`, `PENDING APPROVAL`).
- **B. External Deletion Reconciliation Ledger (Backup-Independent)**:
  - Stored **outside the primary PostgreSQL database and backup rotation** (e.g., encrypted append-only private object-storage vault or isolated reconciliation micro-store with separate IAM/break-glass access) so restoring an older PostgreSQL backup never hides deletions executed after that snapshot.
  - Records append-only events (`PURGE_INTENT` before purge starts; `PURGE_COMMITTED` only after storage + `DB_PURGE_COMMITTED` database purge succeed).
  - **Pseudonymous Data Treatment, Access Control & Finite Retention (`PROPOSED`)**: `deleted_member_uuid` and timestamps are explicitly treated as **potentially pseudonymous personal data** (never claimed anonymous). Zero direct PII (names, phones, DOB, emails, health notes, or storage paths) is stored; access is limited strictly to automated restore-reconciliation tooling and Owner break-glass credentials (encrypted at rest, audited reads); entries automatically expire after a **defined finite TTL** (`external_reconciliation_ttl_days`) matching the maximum PostgreSQL backup retention period (`PC-032`, `PENDING APPROVAL`).
- **C. `audit_logs` Privacy & Deletion Scrubbing (`Section 14.4` & `06_Database_Design.md` Table 39)**:
  - Passwords, password hashes, tokens, PINs, and secrets are **never** written to `audit_logs`; health records/readings log only changed field names rather than clinical values.
  - During `Step C` of permanent deletion (`13.3`), all `audit_logs` rows matching `subject_member_id = memberId` have member-identifying `old_values`/`new_values` nulled (`pii_scrubbed_at = NOW()`), retaining minimal staff action metadata only until `retention_expires_at` (`audit_log_retention_days`, `PENDING APPROVAL`).
- **D. Post-Restore Reconciliation Procedure (`WF-055`)**:
  1. Restore PostgreSQL snapshot into isolated recovery mode **with public web traffic and BullMQ outbound WhatsApp queues disabled**.
  2. Read the **External Deletion Reconciliation Ledger**:
     - Any `deleted_member_uuid` with **`PURGE_COMMITTED`** present in the restored snapshot triggers immediate `POST_RESTORE_RECONCILE` purge of resurrected DB rows and any lingering storage objects.
     - Any `deleted_member_uuid` with **`PURGE_INTENT` without `PURGE_COMMITTED`** blocks automatic reactivation and triggers verified completion/inspection (`WF-053`), never assuming deletion was already cleanly finished or resurrecting half-purged members as `ACTIVE`.
  3. Enable application traffic and BullMQ workers only after reconciliation reports zero pending resurrected records.
- **E. Legal Exceptions & External WhatsApp Limitations (`EXCEPTION`, `PC-031`, `PC-033`)**:
  - `legal_retention_holds` block automated deletion until an authorised approver lifts the hold; if any financial/accounting records are ever stored (`PC-033`), they remain structurally separated from fitness/health purges.
  - Purging PostgreSQL and private cloud storage deletes **our application's stored copies** only; it cannot remotely delete messages or media already delivered to a member's WhatsApp client or retained independently by Meta.

---

## 14. Security, Validation, Error Handling, Testing & Monitoring

### 14.1 Security & Validation Controls
- **Zod Input Validation**: Every API route and inbound webhook handler validates inputs with strict Zod schemas, stripping unknown fields (`strip()`/`strict()`).
- **Rate Limiting & HTTP Hardening**: `helmet` security headers, exact frontend-origin CORS (`credentials: true`, no `*`), CSRF origin + token controls on cookie auth endpoints (`Section 8.1`), and Express rate limiters on `/auth/login`, `/auth/refresh`, and `/webhooks/whatsapp`.
- **Sensitive Data Protection**: Health records (`member_health_records`) and progress photos (`progress_photos`) are never returned on unauthenticated routes; WABA access tokens and app secrets are stored encrypted (`AES-256-GCM`) in `gym_settings` or environment secrets.
- **No Public Medical Claims**: Non-medical disclaimers enforced on health responses, calorie estimates (`is_estimate = true`), and generated PDFs (`NFR-SEC-004`).

### 14.2 Centralised Error Handling
- Domain services throw typed `AppError` subclasses (`ValidationError 400`, `UnauthorizedError 401`, `ForbiddenError 403`, `NotFoundError 404`, `ConflictError 409`, `GoneError 410`, `ExternalServiceError 502`).
- Global Express error middleware maps Prisma constraint errors (e.g., `P2002` unique violation → `409 Conflict`) and Zod validation failures (`400 Bad Request`) into consistent JSON error payloads without leaking stack traces in production.

### 14.3 Failure Recovery & Resilience Verification Tests (`PROPOSED`)
Before production go-live (`Week 10`), the automated & staging test suite must execute and pass these explicit failure-recovery drills:
1. **Partial Storage Deletion Failure Drill**: Simulate an S3/storage failure halfway through `storage_manifest_json`; verify `PURGE_INTENT` stays uncommitted, `deletion_jobs.status = 'FAILED'` (`last_error_step = 'STORAGE'`), DB rows are untouched, retries idempotently skip already-deleted keys (`404`), and shared `exercise-media/` assets remain 100% intact.
2. **Post-Storage DB Rollback & External Ledger Retry Drill**: Simulate a PostgreSQL transaction failure after `storage_purged_at` is set, and separately simulate a transient External Ledger failure during `PURGE_COMMITTED` **after `Step C` (`DB_PURGE_COMMITTED`) has committed**; verify `deletion_jobs` survived the `members` deletion (`ON DELETE SET NULL`), marks `FAILED` (never `COMPLETED`), does not misrepresent `PURGE_INTENT` as complete, and subsequent retry converges cleanly to external `PURGE_COMMITTED` + `COMPLETED`.
3. **Redis / Worker Crash Mid-Deletion & Delayed Job Survival**: Kill the BullMQ worker while a job holds `PROCESSING`; verify stalled-job/lock recovery and restart behaviour without duplicate destructive runs.
4. **Webhook Outbox Recovery & Consent Withdrawal Drill**: Simulate Redis unavailability when `POST /webhooks/whatsapp` persists `RECEIVED`; verify `wa-webhook-recovery` increments `recovery_count` and processes cleanly once Redis recovers, and verify inserting a `WHATSAPP_MESSAGING` withdrawal row in `member_consents` immediately blocks outbound sends while retaining history.
5. **Backup Snapshot Restore + External Ledger Reconciliation Drill (`WF-055`)**: Restore an older snapshot containing a subsequently deleted member while verifying the **External Deletion Reconciliation Ledger** (`PURGE_COMMITTED` and unresolved `PURGE_INTENT`) automatically reconciles/purges the resurrected member before API/WhatsApp workers start.

### 14.4 Logging and Monitoring (`PROPOSED`)
- **Structured Logger (`pino`)**: Logs JSON entries with `timestamp`, `level`, `requestId`, `actorId`, `role`, `route`, `durationMs`, and `statusCode`.
- **PII / Secret Redaction & Deletion Safety**: Passwords, JWTs, refresh tokens, WABA tokens, health notes, and signed URLs are automatically redacted from application logs. Production logs and BullMQ job payloads store only opaque UUIDs (`memberId`, `jobId`), **never** names, phone numbers, health text, or photographs, preventing unintended PII retention in log archives.
- **Health Endpoints**: `GET /health` (liveness) and `GET /ready` (verifies PostgreSQL connectivity, Redis/BullMQ queue connectivity, and object storage reachability).

---

### 14.5 Verified Shared WhatsApp Number Test Results

The following database trigger and API verification results were recorded against migration `20261226T1621_allow_shared_member_whatsapp_numbers` and the implemented Gym Settings / Member Registration endpoints:

| # | Test Case | Verified Result |
|---|---|---|
| 1 | Duplicate rejected when sharing disabled | **PASSED** |
| 2 | Duplicate accepted directly by PostgreSQL when enabled | **PASSED** *(transaction rolled back)* |
| 3 | Disabling sharing while duplicates exist | **REJECTED CORRECTLY** |
| 4 | Owner `PATCH` enables sharing | **PASSED** |
| 5 | Owner `GET` confirms enabled setting | **PASSED** |
| 6 | Owner `PATCH` disables sharing | **PASSED** |
| 7 | Owner `GET` confirms disabled setting | **PASSED** |
| 8 | API duplicate registration while disabled | **HTTP `409` `MEMBER_CONFLICT`** |
| 9 | API registration with duplicate number while enabled | **Duplicate check passed; registration subsequently returned HTTP `404` `TRAINER_NOT_FOUND` because an intentionally invalid Trainer ID was supplied** |
| 10 | Final database integrity | **1 member, 1 unique WhatsApp number** |

> **Test Coverage Scope Note**: A complete end-to-end successful duplicate-member API registration (with a valid Trainer ID) and a concurrent stress test have **not** yet been performed.

---

## 15. Recommended Backend Folder Structure (`PROPOSED`)

```text
backend/
├── prisma/
│   ├── schema.prisma                # Relational PostgreSQL schema (approved in Step 2; zero code generated now)
│   ├── migrations/                  # Prisma SQL migrations
│   └── seed.js                      # Initial Owner + exercise categories + sample templates
├── prisma.config.js                 # Prisma config file (required if Prisma 7+ is pinned)
├── src/
│   ├── app.js                       # Express app wiring (helmet, exact-origin cors, rawBody for webhook, csrf, routes, error handler)
│   ├── server.js                    # HTTP server bootstrap, graceful shutdown, BullMQ workers start
│   ├── config/
│   │   ├── env.js                   # Zod-validated environment variables (Redis, Meta Graph version, CORS origin)
│   │   ├── prisma.js                # Pinned PrismaClient singleton (+ @prisma/adapter-pg pool if Prisma 7+)
│   │   ├── redis.js                 # Redis connection for BullMQ queues, revocation cache & locks
│   │   ├── storage.js               # Private S3-compatible object storage client, prefix-guarded delete & signed URL helpers
│   │   └── logger.js                # Pino structured logger with PII/token redaction
│   ├── middlewares/
│   │   ├── auth.middleware.js       # Short-lived JWT verification + active user/revocation check (OWNER / TRAINER only)
│   │   ├── csrf.middleware.js       # Origin + CSRF protection for cookie-backed auth refresh/logout endpoints
│   │   ├── rbac.middleware.js       # Role & trainer permission checks + PC-003 / PC-030 member/archive scoping
│   │   ├── validate.middleware.js   # Generic Zod request validator
│   │   ├── whatsappSig.middleware.js# Meta X-Hub-Signature-256 raw-body HMAC verification
│   │   ├── upload.middleware.js     # Multer + extension allowlist + MIME + magic-byte + EXIF strip + optional malware hook
│   │   └── error.middleware.js      # Centralised error & Prisma error mapper
│   ├── modules/
│   │   ├── auth/                    # Argon2id login, rotated refresh token families, logout, me
│   │   ├── users/                   # trainer CRUD, permissions, deactivation & session revocation
│   │   ├── members/                 # member CRUD, phone number changes, goals, health records, consents
│   │   ├── exercises/               # categories, exercise library, media assets
│   │   ├── workoutTemplates/        # goal templates & 15-day beginner programme templates
│   │   ├── workoutAssignments/      # cloning, customisation, versioning, beginner graduation
│   │   ├── dietTemplates/           # Veg/Non-Veg goal diet templates & meals
│   │   ├── dietAssignments/         # cloning, customisation, allergy checks, history
│   │   ├── attendance/              # daily register, WhatsApp leave review, schedule adjustment
│   │   ├── sessions/                # workout_sessions, set logs, calorie estimation
│   │   ├── strength/                # strength_history, progression suggestion & trainer approval
│   │   ├── metrics/                 # weight_logs, body_measurements, progress_photos & comparison
│   │   ├── analytics/               # 6-pillar monthly analysis & factual draft generator
│   │   ├── reports/                 # monthly approval, Devanagari PDF builder, archival
│   │   ├── whatsapp/                # outbound API, durable webhook ingestion, shared-number/E.164 lookup, state machine, parsers, retry
│   │   ├── retention/               # lifecycle transitions, retention policy, reactivation, legal holds, manifest purge, external reconciliation, deletion monitoring
│   │   ├── dashboard/               # website KPIs & pending trainer/owner review queues
│   │   └── settings/                # gym_settings (incl. Meta Graph API version), audit_logs viewer
│   ├── jobs/
│   │   ├── queues.js                # BullMQ queue & worker bootstrap
│   │   ├── waInbound.worker.js      # Asynchronous durable webhook & inbound WhatsApp media processor
│   │   ├── waWebhookRecovery.job.js # Outbox recovery for stuck RECEIVED/QUEUED events & raw payload purge
│   │   ├── dailyDispatch.job.js     # Daily workout & diet WhatsApp batch (membership_status = ACTIVE only)
│   │   ├── subscriptionExpiry.job.js# Daily scan archiving expired memberships
│   │   ├── advanceDeletionNotice.job.js # Optional advance WhatsApp notice (PENDING APPROVAL)
│   │   ├── retentionDeletion.worker.js  # Manifest-first permanent storage + external tombstone + DB deletion worker
│   │   ├── monthlyReminder.job.js   # Monthly photo upload reminders
│   │   └── monthEndAnalysis.job.js  # Draft monthly analysis compilation
│   └── utils/
│       ├── response.js              # Standard { success, message, data } helpers
│       ├── errors.js                # Typed AppError classes
│       ├── phone.js                 # E.164 international phone normaliser
│       ├── mediaSecurity.js         # Magic-byte inspector, EXIF stripper & prefix allowlist validator
│       ├── timezone.js              # Gym timezone date utilities
│       └── crypto.js                # Argon2id/hashing & AES-256-GCM encryption for stored WABA credentials
└── package.json                     # Exact Prisma major version pinned prior to installation
```

---

## 16. Backend Development Sequence (Aligned with Timeline)

1. **Phase A (Week 2)**: Config, Env Zod validation, Redis + BullMQ connection, Prisma schema & migrations (including lifecycle/retention tables), Owner/Trainer Auth & RBAC (`users`, `trainers`), Audit Log helper.
2. **Phase B (Week 3–4)**: `members` (goals, health, consents, subscription status, archival, retention countdown), `exercises`, `exercise_media` + private object storage integration.
3. **Phase C (Week 5–6)**: `workoutTemplates` (including 15-day beginner), `dietTemplates` (6 Veg/Non-Veg combinations), `workoutAssignments`, `dietAssignments`, `attendance`, and **WhatsApp Webhook + Member Identification Foundation**.
4. **Phase D (Week 7)**: Two-way WhatsApp parsers & state machine (`leave_requests`, `workout_sessions`, `workout_set_logs`, `weight_logs`), `calorie_estimates`, and `strength_history` progression approval engine.
5. **Phase E (Week 8–9)**: WhatsApp `progress_photos` media ingestion & angle clarification, `body_measurements`, `monthly_analysis`, Unicode/Marathi `monthly_reports` PDF generator, outbound schedulers, failure/retry workflows, **plus BullMQ expiry/deletion workers, storage purge, reactivation, legal holds, and minimal deletion audit (`MOD-30`)**.
6. **Phase F (Week 10)**: End-to-end integration tests, RBAC/privacy penetration checks, **deletion safety & backup/restore reconciliation drill (`WF-055`)**, staging UAT, and production deployment.

---

## 17. Pending Clarifications Impacting Backend Architecture

- **`PC-003`**: Whether trainers view all members or only assigned members (handled cleanly via `gym_settings.trainer_member_scope`).
- **`PC-004`**: Single branch vs. multi-branch (current architecture assumes single gym; branch ID would be added if confirmed).
- **`PC-010`**: Which WhatsApp-submitted updates beyond holidays/progression require trainer approval before finalisation.
- **`PC-012`, `PC-013`, `PC-014`**: Meta WABA readiness, message languages, and daily send schedule times.
- **`PC-015`, `PC-016`**: Exercise demo videos as direct WhatsApp media vs. public demo links; monthly PDF as direct attachment vs. password-protected PDF attachment.
- **`PC-021`**: Hosting tier, backup retention RPO/RTO, and Redis provisioning for BullMQ job queues.
- **`PC-022`**: Exact MET coefficients for calorie estimation and default custom body measurement fields.
- **`PC-023`, `PC-024`**: Preferred two-way WhatsApp reply format (interactive buttons/lists vs. structured text vs. guided steps) and unrecognised phone number reply policy.
- **`PC-025`, `PC-026`**: Final approved retention duration (`PROPOSED`: 90 days — **NOT yet confirmed**) and whether countdown begins from `subscription_end_date` or formal `discontinued_at`.
- **`PC-027`, `PC-028`, `PC-029`**: Whether advance WhatsApp deletion notifications should be sent, how many days prior (and once vs. multiple times), and whether extension requests are allowed.
- **`PC-030`, `PC-031`**: Whether trainers may view archived members (vs. Owner only) and who is authorised to approve/lift a legal retention exception.
- **Longitudinal Health Readings (`PROPOSED / PENDING OWNER CONFIRMATION`)**: Confirm exact supported reading types (`member_health_readings`: fasting/PP glucose, HbA1c, blood pressure, etc.), whether members may report readings via WhatsApp, and whether trend graphs appear in monthly reports (`FR-MEM-006`, recording and non-diagnostic comparison only).
- **Shared vs. Unique WhatsApp Numbers *(Policy Toggle Implemented; Inbound Disambiguation Pending)***: The Owner-controlled `allowSharedWhatsappNumbers` toggle (`GET/PATCH /api/v1/gym-settings`), non-unique `members_whatsapp_number_e164_idx`, advisory-locked PostgreSQL triggers (`741852963`), and registration HTTP `409 MEMBER_CONFLICT` handling are implemented (`20261226T1621_allow_shared_member_whatsapp_numbers`). Inbound shared-number disambiguation using Member Code + PIN (`Section 9`, `Table 38`) and outgoing shared-recipient authorisation (`Table 47`) remain unimplemented pending the `whatsapp` module.
- **Temporary Webhook Raw & Unknown-Sender Payload Retention *(Pending Owner Confirmation)***: Confirm the finite retention periods (e.g., `PROPOSED` 30 days) for `whatsapp_webhook_events.minimised_payload`, internal `audit_logs` / `deletion_audit_logs`, and unmatched/unknown WhatsApp sender records before automated redaction/purge (`Section 7.1`).
- **`PC-032`, `PC-033`**: Final finite database/storage backup retention duration (and matching External Reconciliation Ledger TTL `external_reconciliation_ttl_days`) and whether any non-fitness accounting records fall inside this system.
