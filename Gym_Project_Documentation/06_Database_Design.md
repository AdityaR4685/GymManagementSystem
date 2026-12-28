# 06. PostgreSQL Database Design — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | Relational PostgreSQL Database Design — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-DB-006 |
| **Version** | 1.5 |
| **Preparation Date** | 2026-12-23 |
| **Last Revised** | 2026-12-27 |
| **Status** | Draft – Pending Client Approval (Design Only; No SQL Migrations or Prisma Schema Generated Yet) |
| **Prepared By** | Senior Backend Architect & Database Designer |
| **Reference Documents** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md), [02_Features.md](file:///d:/gym_management_system/Gym_Project_Documentation/02_Features.md), [05_Backend_Architecture.md](file:///d:/gym_management_system/Gym_Project_Documentation/05_Backend_Architecture.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Database Designer | Initial PostgreSQL relational database design covering all 34 requested + supporting tables, ER diagram, constraints, indexes, and historical retention rules. |
| 1.1 | 2026-12-23 | Database Designer | Added Member Subscription Lifecycle, Retention Policies (`PROPOSED` 90 days / `PENDING APPROVAL` `PC-025`), Reactivation History, Scheduled Deletion Jobs, Legal Retention Holds (`EXCEPTION`), Minimal Non-PII Deletion Audit Logs, and Backup Reconciliation design (`FR-RET-001`–`007`). |
| 1.2 | 2026-12-24 | Senior Backend Architect & Database Designer | Final cross-document technical alignment: separated internal `deletion_audit_logs` from External Backup-Independent Reconciliation Ledger (`PURGE_INTENT`/`PURGE_COMMITTED`); aligned `whatsapp_webhook_events` statuses, retries, recovery tracking, and minimised finite-retention payloads (plus unknown-sender retention); aligned WhatsApp consent lookup via `member_consents` history; added proposed `member_health_readings` and `user_sessions`; added shared WhatsApp number compatibility on `whatsapp_conversation_states`; enforced fail-closed trainer scope defaults (`PC-003`, `PC-030`); added `audit_logs` PII scrubbing/retention; standardised canonical `status` on workout/diet assignments; enforced `APPROVED`-only retention policy guard; validated `erDiagram`. |
| 1.3 | 2026-12-24 | Senior Backend Architect & Database Designer | Final database review corrections: clarified 46 pre-revision PostgreSQL tables (including 2 `PROPOSED` tables) plus `Table 47: member_whatsapp_recipient_authorizations` (`47` PostgreSQL tables + 1 external store); corrected chronological WhatsApp consent SQL lookup without pre-filtering `is_granted`; separated `whatsapp_messages` outbound delivery statuses/timestamps from inbound processing statuses; enforced per-entry webhook deduplication (`MSG:` vs `STATUS:` transition fingerprint); added explicit `whatsapp_messages` content retention/redaction rules; clarified `ACTIVE`/`INACTIVE`/`ARCHIVED` vs terminal `DELETED` outside `members`; renamed internal confirmation event to `DB_PURGE_COMMITTED` and confirmed FK-free logical `deletion_jobs.member_id`; defined backup-linked External Ledger TTL (`>= max backup retention + safety margin`); added 10 database integrity rules, structured `calorie_estimates` snapshot/formula metadata, `OTHER` label & unit rules on `member_health_readings`, and sequential numbering (`5.10`–`5.13`). |
| 1.4 | 2026-12-26 | Senior Backend Architect & Database Designer | Documentation-only consistency corrections: updated ER diagram and `Table 4: members` (`assigned_trainer_id`) to reference `trainers(user_id)` consistently with `Table 2` and `Section 6`; aligned `Section 6.2 Rule 1` and `Section 7` `gym_settings` singleton constraint descriptions with `Table 3` (`id UUID PRIMARY KEY` + `singleton_key BOOLEAN UNIQUE NOT NULL DEFAULT TRUE CHECK (singleton_key = TRUE)`). |
| 1.5 | 2026-12-27 | Senior Backend Architect & Database Designer | Documented implemented shared WhatsApp number database policy (`20261226T1621_allow_shared_member_whatsapp_numbers`): replaced `members.whatsapp_number_e164` unique constraint with non-unique index `members_whatsapp_number_e164_idx`; added triggers `trg_members_enforce_whatsapp_number_policy` (`public.enforce_member_whatsapp_number_policy()`) and `trg_gym_settings_prevent_shared_whatsapp_disable` (`public.prevent_disabling_shared_member_whatsapp_numbers()`) using advisory lock `741852963`; updated `Section 2`, `Table 3`, `Table 4`, `Section 6`, `Section 7`, verified test results, and limitations. |

> **Table Scope Overview**: Entering v1.3, this design comprised **46 existing PostgreSQL tables** (including two `PROPOSED` tables: `member_health_readings` and `user_sessions`) before additions. This v1.3 revision adds **1 proposed table** (`Table 47: member_whatsapp_recipient_authorizations`) for **47 PostgreSQL tables** total, alongside **1 independently hosted External Deletion Reconciliation Ledger** (`Section 5.13`).

---

## 2. Database Design Rules & Architecture Alignment

This database design enforces every business and security rule established in [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md) (v1.2) and [05_Backend_Architecture.md](file:///d:/gym_management_system/Gym_Project_Documentation/05_Backend_Architecture.md):

1. **No Member Login / Authentication Table (`CONFIRMED`)**: `users` contains **only** `OWNER` and `TRAINER` website accounts (`user_sessions` holds hashed refresh token families strictly for staff). Gym members have no passwords, no web tokens, and no website authentication tables. Members store `members.whatsapp_number_e164` (`FR-AUTH-003`, `FR-WA-006`) under the Owner-controlled `gym_settings.allow_shared_whatsapp_numbers` policy (`DEFAULT FALSE`): `members.whatsapp_number_e164` uses non-unique index `members_whatsapp_number_e164_idx`, while PostgreSQL triggers (`20261226T1621_allow_shared_member_whatsapp_numbers`) reject duplicates when sharing is disabled and allow shared numbers when enabled. Future inbound disambiguation (`Member Code + PIN`) and per-member recipient authorisation (`Table 47`) remain unimplemented WhatsApp module work.
2. **Historical Workout & Diet Plan Versioning (`CONFIRMED`)**: `member_workout_assignments` and `member_diet_assignments` use `version_number`, canonical `status` (`ACTIVE`, `COMPLETED`, `SUPERSEDED`, `ARCHIVED`), `started_at`, and `ended_at` (with partial unique indexes ensuring at most one `ACTIVE` plan per member and `UNIQUE (member_id, version_number)`) so assigning or updating a plan archives/supersedes prior versions rather than deleting or overwriting them (`FR-WRK-004`, `FR-DIET-004`).
3. **Immutable Common Templates (`CONFIRMED`)**: `workout_templates`, `workout_template_days`, `workout_template_exercises`, `diet_templates`, and `diet_template_meals` are strictly separated from `member_workout_*` and `member_diet_*` cloned tables. Customising a member's plan never modifies common templates (`FR-WRK-003`, `FR-DIET-003`).
4. **Historical Performance, Weight, Measurement & Health Reading Preservation (`CONFIRMED` / `PROPOSED`)**: `workout_sessions`, `workout_set_logs`, `strength_history`, `weight_logs`, `body_measurements`, and `member_health_readings` (`PROPOSED`) are chronological historical ledgers linked to exact dates/timestamps (`FR-MEM-004`, `FR-STR-001`). Health records and readings strictly support recording and comparison—never medical diagnosis or treatment (`NFR-SEC-004`).
5. **Non-Overwriting Monthly Progress Photographs (`CONFIRMED`)**: `progress_photos` stores each month's (`photo_month` e.g. `2026-12-01`) Front, Side, and Back assets distinctly without overwriting prior months (`FR-PRO-001`, `FR-PRO-002`), supporting versioned retakes safely.
6. **Attendance Status Distinction (`CONFIRMED`)**: `attendance.status` explicitly separates `PRESENT`, `ABSENT`, `APPROVED_LEAVE`, and `SCHEDULED_REST_DAY` so planned rest days are never counted as absences (`FR-ATT-001`).
7. **Source Attribution (`CONFIRMED`)**: `weight_logs`, `workout_sessions`, `workout_set_logs`, `leave_requests`, `progress_photos`, and `member_health_readings` record explicit source tags distinguishing `MEMBER_WHATSAPP` / `MEMBER_PROVIDED` submissions from `TRAINER_VERIFIED` / `TRAINER_WEBSITE` / `TRAINER_RECORDED` entries (`FR-WGT-001`), backed by provenance `CHECK` constraints (`Section 6.2`).
8. **Consistent Timezone Strategy (`PROPOSED`)**:
   - All exact instant columns use PostgreSQL `TIMESTAMPTZ` stored in **UTC**.
   - Calendar dates (`joining_date`, `attendance_date`, `session_date`, `measured_date`, `start_date`, `end_date`) use PostgreSQL `DATE`.
   - Monthly reporting buckets (`photo_month`, `analysis_month`, `report_month`) use PostgreSQL `DATE` normalised to the 1st of the month (`YYYY-MM-01`).
   - All calendar date calculations convert UTC timestamps using `gym_settings.timezone` (e.g., `Asia/Kolkata`).
9. **Per-Entry Incoming WhatsApp Deduplication & Payload Minimisation (`CONFIRMED` / `PROPOSED`)**: Even when a single Meta webhook HTTP POST contains multiple entries, `whatsapp_webhook_events` stores **one database event per logical message or status update** with `UNIQUE (meta_event_key)` (`MSG:<wamid>` for inbound messages; `STATUS:<wamid>:<recipient>:<status>:<timestamp>` for status callbacks so `SENT`, `DELIVERED`, and `READ` never suppress each other) (`FR-WA-005`). `whatsapp_messages` separates outbound `delivery_status` from `inbound_processing_status`, and message-content retention rules govern `whatsapp_messages` independently of webhook payload expiry.
10. **Audit Logging & PII Privacy (`PROPOSED`)**: Critical changes write immutable metadata/diff records to `audit_logs` (`FR-SET-002`), strictly prohibiting passwords, tokens, secrets, or unnecessary clinical health copies, and scrubbing/removing member-identifying JSONB values (`subject_member_id` lookup) upon permanent deletion under an approved retention period.
11. **Controlled Discontinuation Archival & Scheduled Permanent Deletion (`CONFIRMED` / `PROPOSED`)**: Only **`ARCHIVED`** (formally discontinued or expired) members enter the retention deletion countdown (`INACTIVE` temporary pauses are **not** deletion-eligible). Historical data is preserved throughout the Owner-approved retention period (`PROPOSED`: 90 days, **`PENDING APPROVAL` `PC-025`** — not a statutory duration). No permanent deletion job may run unless `retention_policies.approval_status = 'APPROVED'`. Upon eligible expiry (with reactivation and legal hold checks passed), the Redis + BullMQ deletion worker executes explicit ordered deletion of member-owned records and private files **without** uncontrolled SQL `ON DELETE CASCADE` touching shared tables (`FR-RET-001`–`005`). The terminal `DELETED` state is recorded on surviving deletion/audit records (`deletion_jobs`, `deletion_audit_logs`, External Ledger) after the `members` row is physically removed.
12. **Internal Confirmation (`DB_PURGE_COMMITTED`) vs. External Reconciliation Ledger (`PURGE_INTENT` / `PURGE_COMMITTED`) (`PROPOSED` / `EXCEPTION`)**: PostgreSQL `deletion_audit_logs` records internal operational confirmation (`DB_PURGE_COMMITTED`), whereas backup restore reconciliation relies on the **independently stored External Deletion Reconciliation Ledger (`Section 5.13`)** outside the primary PostgreSQL backup stream (`PURGE_INTENT` and `PURGE_COMMITTED`) using pseudonymous identifiers, strict access controls, and finite TTL `>= max_backup_retention_days + safety margin`. `deletion_jobs.member_id` is an intentional logical UUID without a foreign key so the job survives member-row deletion. `legal_retention_holds` block automated deletion where an approved legal or separated accounting retention duty applies (`PC-031`, `PC-033`).

---

## 3. Database Naming Conventions (`PROPOSED`)

| Element | Convention | Example |
|---|---|---|
| Table Names | `snake_case`, plural nouns | `member_workout_assignments`, `weight_logs` |
| Primary Keys | `id` using `UUID` (`gen_random_uuid()`) | `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| Foreign Keys | `<referenced_singular>_id` | `member_id`, `approved_by_user_id` |
| Timestamps (Instants) | `*_at` using `TIMESTAMPTZ` (UTC) | `created_at`, `updated_at`, `reviewed_at` |
| Calendar Dates | `*_date` or `*_month` using `DATE` | `attendance_date`, `report_month` |
| Booleans | `is_*` or `has_*` or `can_*` | `is_active`, `is_rest_day`, `is_estimate` |
| Enums / Status Strings | PostgreSQL `ENUM` or `VARCHAR` + `CHECK` | `status VARCHAR(30) NOT NULL` |
| JSON Flexible Payloads | `JSONB` for minimised webhook payloads, diffs & custom fields | `custom_measurements JSONB` |

---

## 4. Complete Entity-Relationship (ER) Diagram (Mermaid)

```mermaid
erDiagram
    users ||--o{ user_sessions : "authenticates via"
    users ||--o| trainers : "has profile"
    trainers ||--o{ members : "assigned_trainer (PC-003)"
    users ||--o{ audit_logs : "performs"

    members ||--o{ member_goals : "tracks"
    members ||--o| member_health_records : "has current profile"
    members ||--o{ member_health_readings : "logs longitudinal readings"
    members ||--o{ member_consents : "grants or revokes"
    members ||--o{ member_whatsapp_recipient_authorizations : "authorises shared recipient"
    members ||--o{ member_workout_assignments : "assigned"
    members ||--o{ member_diet_assignments : "assigned"
    members ||--o{ attendance : "records"
    members ||--o{ leave_requests : "submits via WhatsApp"
    members ||--o{ workout_sessions : "completes"
    members ||--o{ strength_history : "builds"
    members ||--o{ strength_progression_suggestions : "receives"
    members ||--o{ weight_logs : "logs"
    members ||--o{ calorie_estimates : "tracks"
    members ||--o{ body_measurements : "tracks"
    members ||--o{ progress_photos : "submits"
    members ||--o{ monthly_analysis : "compiled for"
    members ||--o{ monthly_reports : "generated for"
    members ||--o{ whatsapp_messages : "exchanges"
    members |o--o{ whatsapp_conversation_states : "disambiguates or tracks state"
    retention_policies ||--o{ members : "governs retention"
    retention_policies ||--o{ deletion_jobs : "configures"
    members ||--o{ member_reactivation_history : "logs reactivation"
    members ||--o{ legal_retention_holds : "protected by"
    retention_policies ||--o{ deletion_jobs : "configures"
    deletion_jobs ||--o| deletion_audit_logs : "confirms DB_PURGE_COMMITTED"

    exercise_categories ||--o{ exercises : "groups"
    exercises ||--o{ exercise_media : "has reusable"
    exercises ||--o{ workout_template_exercises : "used in"
    exercises ||--o{ member_workout_exercises : "used in"
    exercises ||--o{ workout_set_logs : "logged for"
    exercises ||--o{ strength_history : "tracked for"

    workout_templates ||--o{ workout_template_days : "contains"
    workout_template_days ||--o{ workout_template_exercises : "lists"
    workout_templates ||--o{ member_workout_assignments : "cloned into"

    member_workout_assignments ||--o{ member_workout_days : "contains"
    member_workout_days ||--o{ member_workout_exercises : "lists"
    member_workout_assignments ||--o{ workout_sessions : "executed in"

    diet_templates ||--o{ diet_template_meals : "contains"
    diet_templates ||--o{ member_diet_assignments : "cloned into"
    member_diet_assignments ||--o{ member_diet_meals : "contains customised"

    leave_requests ||--o{ schedule_adjustments : "triggers"
    leave_requests ||--o{ attendance : "marks approved leave"

    workout_sessions ||--o{ workout_set_logs : "contains sets"
    workout_sessions ||--o| calorie_estimates : "produces"
    workout_sessions ||--o{ strength_history : "updates"

    monthly_analysis ||--o| trainer_remarks : "reviewed with"
    monthly_analysis ||--o| monthly_reports : "rendered into"

    whatsapp_messages ||--o{ whatsapp_media : "attaches"
```

---

## 5. Complete Table Specifications

### 5.1 Identity, Access & Gym Settings Tables

#### Table 1: `users`
- **Purpose**: Stores login credentials for the **only two website user roles** (`OWNER` and `TRAINER`). Strictly excludes gym members.
- **Relationships**: 1:0..1 with `trainers`; 1:N with `audit_logs` and various `*_by_user_id` audit references.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Unique user ID. |
| `full_name` | `VARCHAR(120)` | — | `NOT NULL` | — | Display name. |
| `email` | `VARCHAR(180)` | `UNIQUE` | `NOT NULL` | — | Login email address. |
| `phone_e164` | `VARCHAR(20)` | `UNIQUE` | `NULL` | `NULL` | Optional staff phone in E.164. |
| `password_hash` | `TEXT` | — | `NOT NULL` | — | Argon2id password hash (`PROPOSED`, `05_Backend_Architecture.md` §8.1). |
| `role` | `VARCHAR(20)` | `CHECK (role IN ('OWNER', 'TRAINER'))` | `NOT NULL` | — | Strict website role (`OWNER` or `TRAINER` only). |
| `is_active` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Soft deactivation flag (`FR-AUTH-005`). |
| `last_login_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp of last login (UTC). |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 2: `trainers`
- **Purpose**: Stores trainer-specific operational metadata and Owner-configured permission flags (`FR-AUTH-004`).
- **Relationships**: 1:1 with `users` (`user_id` FK); 1:N with `members.assigned_trainer_id`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Trainer record ID. |
| `user_id` | `UUID` | FK → `users(id)`, `UNIQUE` | `NOT NULL` | — | Linked website user account. |
| `specialisation` | `VARCHAR(120)` | — | `NULL` | `NULL` | Optional trainer expertise notes. |
| `can_manage_exercises` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Permission to edit exercise library. |
| `can_manage_templates` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Permission to edit common templates. |
| `can_approve_reports` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Permission to approve monthly reports. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 3: `gym_settings` *(Additional Justified Table — Singleton Enforced)*
- **Purpose**: Stores the **single** Owner-managed global gym configuration row (`Section 6.2`), timezone, custom measurement definitions, **fail-closed** `PC-003` / `PC-030` visibility scopes, configurable Meta Graph API version, finite webhook/message/unknown-sender payload retention policies, shared-number mode flag (disabled until Owner approval), and encrypted Meta WABA credentials (`FR-SET-001`, `FR-WA-009`).
- **Relationships**: Singleton configuration table (no duplicate rows permitted; updated by `OWNER` via `updated_by_user_id` FK → `users(id)`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Settings row ID. |
| `singleton_key` | `BOOLEAN` | `UNIQUE`, `CHECK (singleton_key = TRUE)` | `NOT NULL` | `TRUE` | Enforces at most one row in `gym_settings` (`Section 6.2`). |
| `gym_name` | `VARCHAR(150)` | — | `NOT NULL` | `'Gym'` | Gym display name on PDFs. |
| `timezone` | `VARCHAR(64)` | — | `NOT NULL` | `'Asia/Kolkata'` | IANA timezone for schedules & dates. |
| `trainer_member_scope` | `VARCHAR(30)` | `CHECK (trainer_member_scope IN ('ASSIGNED_ONLY', 'ALL_MEMBERS'))` | `NOT NULL` | `'ASSIGNED_ONLY'` | **Fail-closed default (`ASSIGNED_ONLY`)** until Owner confirms `PC-003` active-member visibility. |
| `archived_member_access_scope` | `VARCHAR(35)` | `CHECK (archived_member_access_scope IN ('OWNER_ONLY', 'OWNER_AND_PERMITTED_TRAINERS'))` | `NOT NULL` | `'OWNER_ONLY'` | **Fail-closed default (`OWNER_ONLY`)** until Owner confirms `PC-030` archived-member visibility. |
| `allow_shared_whatsapp_numbers` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Owner-controlled shared WhatsApp number toggle (managed via Owner-only Gym Settings API). When `FALSE`, `trg_members_enforce_whatsapp_number_policy` rejects duplicate `members.whatsapp_number_e164` values; cannot be changed back to `FALSE` while duplicates exist (`trg_gym_settings_prevent_shared_whatsapp_disable`). |
| `default_recovery_hours` | `INTEGER` | — | `NOT NULL` | `48` | Minimum recovery buffer for schedule shifts. |
| `custom_measurement_fields` | `JSONB` | — | `NOT NULL` | `'[]'::jsonb` | Extra body measurement labels (`PC-022`). |
| `whatsapp_daily_send_time` | `TIME` | — | `NOT NULL` | `'06:00:00'` | Daily workout/diet send time (`PC-014`). |
| `whatsapp_language_mode` | `VARCHAR(20)` | — | `NOT NULL` | `'MIXED'` | Language preference (`PC-013`). |
| `whatsapp_reply_mode` | `VARCHAR(30)` | — | `NOT NULL` | `'GUIDED_INTERACTIVE'` | Two-way reply style (`PC-023`). |
| `unknown_number_policy` | `VARCHAR(30)` | — | `NOT NULL` | `'AUTO_REPLY_CONTACT_DESK'` | Unknown sender handling (`PC-024`). |
| `webhook_raw_payload_retention_days` | `INTEGER` | `CHECK (webhook_raw_payload_retention_days > 0)` | `NOT NULL` | `30` | Finite temporary retention for `whatsapp_webhook_events.minimised_payload` (`PROPOSED / PENDING APPROVAL`). |
| `message_content_retention_days` | `INTEGER` | `CHECK (message_content_retention_days IS NULL OR message_content_retention_days > 0)` | `NULL` | `NULL` | Optional finite retention for `whatsapp_messages` text/JSON content (`content_summary`, `payload_json`, `error_message`) independent of webhook expiry (`PENDING APPROVAL`). |
| `unknown_sender_retention_days` | `INTEGER` | `CHECK (unknown_sender_retention_days > 0)` | `NOT NULL` | `30` | Finite retention for unmatched/unknown WhatsApp sender records (`PROPOSED / PENDING APPROVAL`). |
| `meta_graph_api_version` | `VARCHAR(20)` | — | `NULL` | `NULL` | Configurable supported Meta Graph API version selected at integration (not hardcoded). |
| `waba_phone_number_id` | `VARCHAR(64)` | — | `NULL` | `NULL` | Meta Phone Number ID. |
| `waba_business_account_id` | `VARCHAR(64)` | — | `NULL` | `NULL` | Meta WABA ID. |
| `waba_access_token_enc` | `TEXT` | — | `NULL` | `NULL` | AES-256-GCM encrypted Meta token. |
| `waba_app_secret_enc` | `TEXT` | — | `NULL` | `NULL` | AES-256-GCM encrypted App Secret. |
| `updated_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Last Owner who updated settings. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

---

### 5.2 Member Profiles, Goals, Health & Consent Tables

#### Table 4: `members`
- **Purpose**: Core gym member profile and subscription lifecycle record (`FR-MEM-001`–`003`, `FR-RET-001`–`004`). Stores verified WhatsApp number in E.164 format for two-way identification; distinguishes active, paused, and archived retention states; contains **zero** web login/password fields.
- **Lifecycle Semantics (`ACTIVE` / `INACTIVE` / `ARCHIVED` vs. Terminal `DELETED`)**:
  - `ACTIVE`: Current membership.
  - `INACTIVE`: Temporary pause (if supported by gym); **not deletion-eligible** (`deletion_status = 'NOT_SCHEDULED'`).
  - `ARCHIVED`: Formally discontinued or expired membership that enters the approved retention process (`deletion_status = 'PENDING'` or `'HOLD_APPLIED'`).
  - **Why `DELETED`, `deletion_status = 'COMPLETED'`, and `deleted_at` are NOT stored durably on `members`**: Because permanent deletion physically removes the `members` row in `Step C` (`FR-RET-002`), storing durable post-deletion terminal states (`DELETED`, `COMPLETED`, `deleted_at`) on a deleted row is contradictory and disappears upon commit. Instead, the terminal `DELETED` state, `COMPLETED` job status, `completed_at`, and `deleted_at` live durably on surviving deletion/reconciliation records (`Table 42: deletion_jobs`, `Table 44: deletion_audit_logs`, and `Section 5.13` External Reconciliation Ledger).
- **Relationships**: N:1 to `trainers(user_id)` (`assigned_trainer_id`), N:1 to `users(id)` (`created_by_user_id`), N:1 to `retention_policies(id)`; 1:N to plans, logs, attendance, measurements, health readings, photos, reports, messages, recipient authorisations, reactivation history, and legal holds. *(Logically referenced by `deletion_jobs.member_id` without a foreign key so jobs survive member deletion.)*

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Unique Member ID. |
| `member_code` | `VARCHAR(30)` | `UNIQUE` | `NOT NULL` | — | Human-readable code (e.g., `GYM-0001`). |
| `full_name` | `VARCHAR(150)` | — | `NOT NULL` | — | Member full name. |
| `whatsapp_number_e164` | `VARCHAR(20)` | `INDEX` (`members_whatsapp_number_e164_idx`) | `NOT NULL` | — | Canonical E.164 number (`+919876543210`). No longer `UNIQUE` (dropped in `20261226T1621_allow_shared_member_whatsapp_numbers`); conditional uniqueness is enforced dynamically by `trg_members_enforce_whatsapp_number_policy` based on `gym_settings.allow_shared_whatsapp_numbers`. Sharing a number never merges member profiles or data; future inbound WhatsApp disambiguation will require `Member Code + PIN` (not yet implemented). |
| `whatsapp_member_pin_hash` | `TEXT` | — | `NULL` | `NULL` | Optional Argon2id verification PIN used only when shared WhatsApp numbers are approved (`PROPOSED / PENDING APPROVAL`). |
| `joining_date` | `DATE` | — | `NOT NULL` | — | Gym joining date. |
| `date_of_birth` | `DATE` | — | `NULL` | `NULL` | DOB (optional if `age_years` used). |
| `age_years` | `SMALLINT` | `CHECK (age_years > 0 AND age_years < 120)` | `NULL` | `NULL` | Age at registration if DOB omitted. |
| `height_cm` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Height in centimetres. |
| `initial_weight_kg` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Baseline starting weight (immutable baseline). |
| `active_fitness_goal` | `VARCHAR(20)` | `CHECK (active_fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN'))` | `NOT NULL` | — | Synchronised transactionally with current row in `member_goals` (`FR-MEM-005`). |
| `fitness_level` | `VARCHAR(20)` | `CHECK (fitness_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED'))` | `NOT NULL` | `'BEGINNER'` | Current fitness level. |
| `food_preference` | `VARCHAR(20)` | `CHECK (food_preference IN ('VEG', 'NON_VEG'))` | `NOT NULL` | — | Vegetarian or Non-Vegetarian (`MOD-10`). |
| `membership_status` | `VARCHAR(20)` | `CHECK (membership_status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED'))` | `NOT NULL` | `'ACTIVE'` | `ACTIVE` = current; `INACTIVE` = temporary pause (exempt from deletion); `ARCHIVED` = discontinued/expired in retention window. |
| `subscription_start_date` | `DATE` | — | `NOT NULL` | — | Current or most recent subscription start date. |
| `subscription_end_date` | `DATE` | — | `NULL` | `NULL` | Subscription expiry date (moves `ACTIVE` → `ARCHIVED` upon pass). |
| `paused_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp if temporarily paused (`INACTIVE`; optional policy). |
| `discontinued_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Confirmed permanent discontinuation timestamp (`ARCHIVED`). |
| `archived_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when member entered `ARCHIVED` restricted archive. |
| `retention_policy_id` | `UUID` | FK → `retention_policies(id)` | `NULL` | `NULL` | Central policy applied upon entering `ARCHIVED`. |
| `retention_period_days` | `INTEGER` | `CHECK (retention_period_days >= 0)` | `NULL` | `NULL` | Snapshotted retention duration (`PROPOSED`: `90` days — `PENDING APPROVAL` `PC-025`). |
| `deletion_scheduled_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Scheduled permanent deletion target (`NOT NULL` only when `membership_status = 'ARCHIVED'`). |
| `deletion_status` | `VARCHAR(25)` | `CHECK (deletion_status IN ('NOT_SCHEDULED', 'PENDING', 'HOLD_APPLIED', 'PROCESSING', 'FAILED'))` | `NOT NULL` | `'NOT_SCHEDULED'` | Active pre-purge deletion state (`CHECK ((membership_status IN ('ACTIVE','INACTIVE') AND deletion_status = 'NOT_SCHEDULED' AND deletion_scheduled_at IS NULL) OR membership_status = 'ARCHIVED')`). Completed deletion lives on `deletion_jobs` / `deletion_audit_logs`. |
| `assigned_trainer_id` | `UUID` | FK → `trainers(user_id)` | `NULL` | `NULL` | Primary trainer (`ON DELETE RESTRICT`; `role = 'TRAINER'` and `is_active = TRUE` validated; `PC-003`). |
| `created_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Staff user who registered member. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 5: `member_goals`
- **Purpose**: Preserves chronological history of fitness goal changes (`FR-MEM-005`) without erasing past goal periods.
- **Relationships**: N:1 to `members(id)`; N:1 to `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Goal history record ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `fitness_goal` | `VARCHAR(20)` | `CHECK (fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN'))` | `NOT NULL` | — | Goal for this period. |
| `effective_from` | `DATE` | — | `NOT NULL` | — | Start date of goal period. |
| `effective_to` | `DATE` | — | `NULL` | `NULL` | End date when changed (`NULL` if current). |
| `is_current` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Active goal period flag. |
| `change_reason` | `TEXT` | — | `NULL` | `NULL` | Trainer notes for change. |
| `changed_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Owner/Trainer who set goal. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 6: `member_health_records`
- **Purpose**: Stores the member's restricted-access **current health profile** (disclosed diabetes/blood pressure flags, allergies, dietary restrictions, safety restrictions, and profile-level trainer observations) (`FR-MEM-006`). Strictly non-diagnostic (`NFR-SEC-004`). Longitudinal numeric readings (e.g., changes in blood sugar or blood pressure over time) are stored separately in `Table 45: member_health_readings`.
- **Relationships**: 1:1 current health profile with `members(id)` (with metadata-only audit changes in `audit_logs`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Health profile ID. |
| `member_id` | `UUID` | FK → `members(id)`, `UNIQUE` | `NOT NULL` | — | Owning member. |
| `has_diabetes` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Disclosed diabetes flag. |
| `has_blood_pressure_issue` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Disclosed BP condition flag. |
| `other_health_conditions` | `TEXT` | — | `NULL` | `NULL` | Injuries, asthma, joint notes, etc. |
| `health_restrictions` | `TEXT` | — | `NULL` | `NULL` | Exercise/dietary safety restrictions. |
| `allergies` | `TEXT` | — | `NULL` | `NULL` | Food allergies surfaced in diet editor. |
| `dietary_restrictions` | `TEXT` | — | `NULL` | `NULL` | Cultural/medical dietary exclusions. |
| `trainer_observations` | `TEXT` | — | `NULL` | `NULL` | Non-diagnostic profile-level trainer observations (distinct from time-series readings). |
| `recorded_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Staff user who last updated profile. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 7: `member_consents`
- **Purpose**: **Strictly append-only** historical consent ledger for WhatsApp communication, progress photo storage, and health data collection (`NFR-SEC-004`, `FR-WA-003`).
- **Append-Only Enforcement & Chronological Evaluation Rule**:
  - **Append-Only Rule**: Existing rows must never be `UPDATE`d or `DELETE`d during normal operations (enforced via database role permissions/`BEFORE UPDATE OR DELETE` trigger forbidding mutations outside explicit permanent member purge `Step C`). New grants and withdrawals always `INSERT` new timestamped rows.
  - **Correct Chronological Evaluation**: The application must retrieve the single **latest** consent row by `(created_at DESC, id DESC)` **without filtering `WHERE is_granted = TRUE` first** (filtering by `is_granted = TRUE` inside the initial lookup would erroneously skip a more recent withdrawal row and surface stale consent!). Only *after* retrieving that single latest row is `is_granted = TRUE AND revoked_at IS NULL` evaluated:

```sql
WITH latest_consent AS (
    SELECT id, member_id, is_granted, granted_at, revoked_at, consent_source, created_at
    FROM member_consents
    WHERE member_id = $1
      AND consent_type = 'WHATSAPP_MESSAGING'
    ORDER BY created_at DESC, id DESC
    LIMIT 1
)
SELECT COALESCE((is_granted = TRUE AND revoked_at IS NULL), FALSE) AS has_valid_whatsapp_consent,
       consent_source, granted_at, revoked_at, created_at
FROM latest_consent;
```

- **Timestamp Consistency Constraint**: `CHECK ((is_granted = TRUE AND granted_at IS NOT NULL AND revoked_at IS NULL) OR (is_granted = FALSE AND revoked_at IS NOT NULL))`.
- **Relationships**: N:1 to `members(id)`, N:1 to `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Consent record ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `consent_type` | `VARCHAR(30)` | `CHECK (consent_type IN ('WHATSAPP_MESSAGING', 'PROGRESS_PHOTOS', 'HEALTH_DATA'))` | `NOT NULL` | — | Type of consent. |
| `is_granted` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | `TRUE` = active consent; `FALSE` = withdrawn/declined. |
| `preferred_send_time` | `TIME` | — | `NULL` | `NULL` | Optional member-level send preference. |
| `consent_source` | `VARCHAR(30)` | `CHECK (consent_source IN ('TRAINER_RECORDED', 'WHATSAPP_OPT_IN', 'WHATSAPP_OPT_OUT', 'REACTIVATION_RECONFIRMED'))` | `NOT NULL` | `'TRAINER_RECORDED'` | Provenance of grant or withdrawal. |
| `recorded_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Staff user if recorded on website. |
| `granted_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp granted (`NOT NULL` when `is_granted = TRUE`). |
| `revoked_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp withdrawn (`NOT NULL` when `is_granted = FALSE`). |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Immutable ledger entry timestamp. |

---

### 5.3 Exercise Library & Reusable Media Tables

#### Table 8: `exercise_categories`
- **Purpose**: Stores exercise categories (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Legs`, `Core`, `Cardio`, `Full Body`, etc.) (`FR-EXL-001`).
- **Relationships**: 1:N with `exercises`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Category ID. |
| `name` | `VARCHAR(60)` | `UNIQUE` | `NOT NULL` | — | Category display name. |
| `slug` | `VARCHAR(60)` | `UNIQUE` | `NOT NULL` | — | URL/filter identifier. |
| `sort_order` | `INTEGER` | — | `NOT NULL` | `0` | UI ordering. |
| `is_active` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Soft archive flag. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 9: `exercises`
- **Purpose**: Central reusable repository of exercises (`FR-EXL-001`).
- **Relationships**: N:1 to `exercise_categories(id)`; 1:N to `exercise_media`, `workout_template_exercises`, `member_workout_exercises`, `workout_set_logs`, `strength_history`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Exercise ID. |
| `category_id` | `UUID` | FK → `exercise_categories(id)` | `NOT NULL` | — | Category reference. |
| `name` | `VARCHAR(120)` | `UNIQUE` | `NOT NULL` | — | Exercise name (e.g., `Bench Press`). |
| `target_muscle` | `VARCHAR(100)` | — | `NOT NULL` | — | Primary muscle group. |
| `difficulty_level` | `VARCHAR(20)` | `CHECK (difficulty_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED'))` | `NOT NULL` | `'BEGINNER'` | Exercise difficulty. |
| `instructions` | `TEXT` | — | `NOT NULL` | — | Step-by-step execution guide. |
| `safety_guidance` | `TEXT` | — | `NULL` | `NULL` | Form & injury prevention notes. |
| `default_met_value` | `NUMERIC(4,2)` | — | `NULL` | `NULL` | Optional MET coefficient (`PC-022`). |
| `is_active` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Active in library. |
| `created_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Creator. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 10: `exercise_media`
- **Purpose**: Stores reusable demonstration photos and videos centrally so they are never duplicated per member (`FR-EXL-002`).
- **Relationships**: N:1 to `exercises(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Media asset ID. |
| `exercise_id` | `UUID` | FK → `exercises(id)` | `NOT NULL` | — | Linked exercise. |
| `media_type` | `VARCHAR(15)` | `CHECK (media_type IN ('PHOTO', 'VIDEO'))` | `NOT NULL` | — | Demonstration photo or video. |
| `storage_key` | `TEXT` | — | `NULL` | `NULL` | Object storage path if uploaded. |
| `external_demo_url` | `TEXT` | — | `NULL` | `NULL` | Public demo URL if `PC-015` uses links. |
| `meta_media_id` | `VARCHAR(100)` | — | `NULL` | `NULL` | Cached Meta WhatsApp Media ID (optional). |
| `mime_type` | `VARCHAR(80)` | — | `NULL` | `NULL` | e.g. `image/jpeg`, `video/mp4`. |
| `file_size_bytes` | `BIGINT` | — | `NULL` | `NULL` | File size in bytes. |
| `is_primary` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Primary photo/video for WhatsApp dispatch. |
| `uploaded_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Staff uploader. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Upload timestamp. |

---

### 5.4 Workout Templates & Versioned Member Workout Assignments

#### Table 11: `workout_templates`
- **Purpose**: Common reusable workout templates by goal & fitness level, plus the separate 15-day beginner programme template(s) (`FR-WRK-001`, `FR-WRK-005`).
- **Relationships**: 1:N to `workout_template_days` and `member_workout_assignments`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Template ID. |
| `name` | `VARCHAR(150)` | — | `NOT NULL` | — | Template title. |
| `template_type` | `VARCHAR(25)` | `CHECK (template_type IN ('REGULAR_GOAL', 'BEGINNER_15_DAY'))` | `NOT NULL` | `'REGULAR_GOAL'` | Separates 15-day beginner from regular plans. |
| `fitness_goal` | `VARCHAR(20)` | `CHECK (fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN'))` | `NULL` | `NULL` | Required for `REGULAR_GOAL`; nullable for common `BEGINNER_15_DAY` (`PC-008`). |
| `fitness_level` | `VARCHAR(20)` | `CHECK (fitness_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED'))` | `NOT NULL` | `'BEGINNER'` | Target fitness level. |
| `total_days` | `SMALLINT` | — | `NOT NULL` | — | e.g., `7` for weekly split or `15` for beginner. |
| `description` | `TEXT` | — | `NULL` | `NULL` | Overview & trainer notes. |
| `is_active` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Active template flag. |
| `created_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Creator. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 12: `workout_template_days`
- **Purpose**: Defines day-wise structure (including rest days) for each common workout or 15-day beginner template.
- **Relationships**: N:1 to `workout_templates(id)`; 1:N to `workout_template_exercises`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Template day ID. |
| `workout_template_id` | `UUID` | FK → `workout_templates(id)` | `NOT NULL` | — | Parent template. |
| `day_number` | `SMALLINT` | — | `NOT NULL` | — | `1..7` or `1..15`. |
| `day_title` | `VARCHAR(100)` | — | `NOT NULL` | — | e.g. `Day 1 - Chest & Triceps` or `Rest Day`. |
| `is_rest_day` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Marks planned rest day. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Day guidance. |
| **Unique** | — | `UNIQUE (workout_template_id, day_number)` | — | — | One slot per day number per template. |

#### Table 13: `workout_template_exercises`
- **Purpose**: Stores exercise prescriptions inside a common template day (`FR-WRK-001`).
- **Relationships**: N:1 to `workout_template_days(id)` and `exercises(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Template exercise ID. |
| `workout_template_day_id` | `UUID` | FK → `workout_template_days(id)` | `NOT NULL` | — | Parent template day. |
| `exercise_id` | `UUID` | FK → `exercises(id)` | `NOT NULL` | — | Linked exercise library item. |
| `sort_order` | `SMALLINT` | — | `NOT NULL` | `1` | Sequence within workout day. |
| `sets` | `SMALLINT` | — | `NOT NULL` | — | Assigned number of sets. |
| `target_reps` | `VARCHAR(30)` | — | `NULL` | `NULL` | e.g. `'10-12'` or `'15'`. |
| `recommended_weight_kg` | `NUMERIC(6,2)` | — | `NULL` | `NULL` | Optional recommended load. |
| `duration_seconds` | `INTEGER` | — | `NULL` | `NULL` | Duration for cardio/timed sets. |
| `rest_seconds` | `INTEGER` | — | `NOT NULL` | `60` | Rest interval between sets. |
| `custom_notes` | `TEXT` | — | `NULL` | `NULL` | Template-specific instructions. |

#### Table 14: `member_workout_assignments`
- **Purpose**: Versioned, member-specific workout plan header (`FR-WRK-002`–`006`). Assigning or editing creates/versions member rows without ever mutating `workout_templates`.
- **Relationships**: N:1 to `members(id)`, `workout_templates(id)` (nullable for pure custom), `users(id)`; 1:N to `member_workout_days`, `workout_sessions`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Member plan version ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Owning member. |
| `source_template_id` | `UUID` | FK → `workout_templates(id)` | `NULL` | `NULL` | Source template (`NULL` if pure custom). |
| `plan_name` | `VARCHAR(150)` | — | `NOT NULL` | — | Plan title for this member. |
| `assignment_type` | `VARCHAR(25)` | `CHECK (assignment_type IN ('REGULAR_GOAL', 'BEGINNER_15_DAY', 'CUSTOM'))` | `NOT NULL` | — | Distinguishes 15-day beginner vs. regular. |
| `fitness_goal` | `VARCHAR(20)` | — | `NOT NULL` | — | Goal active for this assignment. |
| `version_number` | `INTEGER` | — | `NOT NULL` | `1` | Monotonic version per member. |
| `status` | `VARCHAR(20)` | `CHECK (status IN ('ACTIVE', 'COMPLETED', 'SUPERSEDED', 'ARCHIVED'))` | `NOT NULL` | `'ACTIVE'` | Canonical plan lifecycle status (`UNIQUE PARTIAL INDEX` ensures at most one `'ACTIVE'` workout assignment per member; no separate `is_active` column). |
| `started_at` | `DATE` | — | `NOT NULL` | — | Effective start date. |
| `ended_at` | `DATE` | — | `NULL` | `NULL` | End date when completed/superseded/archived. |
| `assigned_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Trainer/Owner who assigned/customised. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 15: `member_workout_days`
- **Purpose**: Member-specific day schedule cloned from template or created custom, supporting trainer-approved schedule adjustments after holidays (`FR-ATT-004`, `FR-ATT-005`).
- **Relationships**: N:1 to `member_workout_assignments(id)`; 1:N to `member_workout_exercises`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Member workout day ID. |
| `assignment_id` | `UUID` | FK → `member_workout_assignments(id)` | `NOT NULL` | — | Parent member assignment. |
| `day_number` | `SMALLINT` | — | `NOT NULL` | — | Sequence day number. |
| `day_title` | `VARCHAR(100)` | — | `NOT NULL` | — | Day title. |
| `is_rest_day` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Scheduled rest day flag. |
| `scheduled_date` | `DATE` | — | `NULL` | `NULL` | Explicit calendar date (for 15-day or adjusted schedule). |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Trainer notes. |
| **Unique** | — | `UNIQUE (assignment_id, day_number)` | — | — | Unique day index per assignment version. |

#### Table 16: `member_workout_exercises`
- **Purpose**: Member-specific customised exercises, sets, reps, recommended weights, and durations (`FR-WRK-003`).
- **Relationships**: N:1 to `member_workout_days(id)` and `exercises(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Member exercise slot ID. |
| `member_workout_day_id` | `UUID` | FK → `member_workout_days(id)` | `NOT NULL` | — | Parent member day. |
| `exercise_id` | `UUID` | FK → `exercises(id)` | `NOT NULL` | — | Exercise library reference. |
| `sort_order` | `SMALLINT` | — | `NOT NULL` | `1` | Order within workout. |
| `sets` | `SMALLINT` | — | `NOT NULL` | — | Assigned sets. |
| `target_reps` | `VARCHAR(30)` | — | `NULL` | `NULL` | Assigned reps. |
| `recommended_weight_kg` | `NUMERIC(6,2)` | — | `NULL` | `NULL` | Customised recommended weight. |
| `duration_seconds` | `INTEGER` | — | `NULL` | `NULL` | Customised duration. |
| `rest_seconds` | `INTEGER` | — | `NOT NULL` | `60` | Rest interval. |
| `custom_instructions` | `TEXT` | — | `NULL` | `NULL` | Trainer overrides/safety notes. |

---

### 5.5 Diet Templates & Versioned Member Diet Assignments

#### Table 17: `diet_templates`
- **Purpose**: Reusable diet plan templates across all 6 Goal × Food Preference (`VEG`/`NON_VEG`) combinations (`FR-DIET-001`).
- **Relationships**: 1:N to `diet_template_meals` and `member_diet_assignments`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Diet template ID. |
| `name` | `VARCHAR(150)` | — | `NOT NULL` | — | Template name. |
| `fitness_goal` | `VARCHAR(20)` | `CHECK (fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN'))` | `NOT NULL` | — | Target goal. |
| `food_preference` | `VARCHAR(20)` | `CHECK (food_preference IN ('VEG', 'NON_VEG'))` | `NOT NULL` | — | Vegetarian or Non-Vegetarian. |
| `description` | `TEXT` | — | `NULL` | `NULL` | General diet notes. |
| `is_active` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Active template flag. |
| `created_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Staff creator. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 18: `diet_template_meals`
- **Purpose**: Structured meals within a common diet template (`Breakfast`, `Lunch`, `Evening Snacks`, `Dinner`, optional `Pre-Workout`, optional `Post-Workout`) (`FR-DIET-002`).
- **Relationships**: N:1 to `diet_templates(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Template meal ID. |
| `diet_template_id` | `UUID` | FK → `diet_templates(id)` | `NOT NULL` | — | Parent diet template. |
| `meal_slot` | `VARCHAR(25)` | `CHECK (meal_slot IN ('BREAKFAST', 'LUNCH', 'EVENING_SNACKS', 'DINNER', 'PRE_WORKOUT', 'POST_WORKOUT'))` | `NOT NULL` | — | Meal slot type. |
| `is_optional` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | True for optional pre/post-workout. |
| `food_items` | `TEXT` | — | `NOT NULL` | — | Food items & recommended quantities. |
| `nutrition_info` | `JSONB` | — | `NULL` | `NULL` | Optional kcal/protein/carbs/fats if supplied. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Timing/preparation guidance. |
| `sort_order` | `SMALLINT` | — | `NOT NULL` | `1` | Display order. |

#### Table 19: `member_diet_assignments`
- **Purpose**: Versioned diet plan assignment per member (`FR-DIET-003`, `FR-DIET-004`).
- **Relationships**: N:1 to `members(id)`, `diet_templates(id)` (nullable if pure custom), `users(id)`; 1:N to `member_diet_meals`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Member diet assignment ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Owning member. |
| `source_template_id` | `UUID` | FK → `diet_templates(id)` | `NULL` | `NULL` | Source template (`NULL` if pure custom). |
| `plan_name` | `VARCHAR(150)` | — | `NOT NULL` | — | Assigned diet title. |
| `fitness_goal` | `VARCHAR(20)` | — | `NOT NULL` | — | Goal at assignment time. |
| `food_preference` | `VARCHAR(20)` | `CHECK (food_preference IN ('VEG', 'NON_VEG'))` | `NOT NULL` | — | Veg or Non-Veg. |
| `version_number` | `INTEGER` | — | `NOT NULL` | `1` | Version per member. |
| `status` | `VARCHAR(20)` | `CHECK (status IN ('ACTIVE', 'COMPLETED', 'SUPERSEDED', 'ARCHIVED'))` | `NOT NULL` | `'ACTIVE'` | Canonical plan lifecycle status (`UNIQUE PARTIAL INDEX` ensures at most one `'ACTIVE'` diet assignment per member; aligned with `member_workout_assignments`). |
| `started_at` | `DATE` | — | `NOT NULL` | — | Effective start date. |
| `ended_at` | `DATE` | — | `NULL` | `NULL` | End date when superseded. |
| `allergy_override_note` | `TEXT` | — | `NULL` | `NULL` | Trainer note confirming allergy checks. |
| `assigned_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Assigning trainer/owner. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 20: `member_diet_meals` *(Additional Justified Table)*
- **Purpose**: Stores customised meal entries cloned from `diet_template_meals` (or built custom) so trainer customisations never alter `diet_template_meals` (`FR-DIET-003`).
- **Relationships**: N:1 to `member_diet_assignments(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Member meal row ID. |
| `member_diet_assignment_id` | `UUID` | FK → `member_diet_assignments(id)` | `NOT NULL` | — | Parent member diet assignment. |
| `meal_slot` | `VARCHAR(25)` | `CHECK (meal_slot IN ('BREAKFAST', 'LUNCH', 'EVENING_SNACKS', 'DINNER', 'PRE_WORKOUT', 'POST_WORKOUT'))` | `NOT NULL` | — | Meal slot. |
| `is_optional` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Optional meal indicator. |
| `food_items` | `TEXT` | — | `NOT NULL` | — | Customised foods & quantities. |
| `nutrition_info` | `JSONB` | — | `NULL` | `NULL` | Optional nutritional info. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Customised notes. |
| `sort_order` | `SMALLINT` | — | `NOT NULL` | `1` | Display order. |

---

### 5.6 Attendance, WhatsApp Holiday Requests & Schedule Adjustments

#### Table 21: `leave_requests`
- **Purpose**: Stores member holiday requests submitted via WhatsApp (or entered by trainer) and their review decisions (`FR-ATT-002`, `FR-ATT-003`).
- **Relationships**: N:1 to `members(id)`, `whatsapp_messages(id)`, `users(id)`; 1:N to `schedule_adjustments` and `attendance`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Holiday request ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Requesting member. |
| `start_date` | `DATE` | — | `NOT NULL` | — | Holiday start date. |
| `end_date` | `DATE` | `CHECK (end_date >= start_date)` | `NOT NULL` | — | Holiday end date. |
| `reason` | `TEXT` | — | `NULL` | `NULL` | Optional reason from member. |
| `status` | `VARCHAR(20)` | `CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))` | `NOT NULL` | `'PENDING'` | Trainer review status. |
| `source` | `VARCHAR(30)` | `CHECK (source IN ('MEMBER_WHATSAPP', 'TRAINER_WEBSITE'))` | `NOT NULL` | `'MEMBER_WHATSAPP'` | Submission origin. |
| `whatsapp_message_id` | `UUID` | FK → `whatsapp_messages(id)` | `NULL` | `NULL` | Originating inbound WhatsApp message. |
| `reviewed_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Approving/rejecting trainer. |
| `reviewed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Review timestamp. |
| `trainer_remarks` | `TEXT` | — | `NULL` | `NULL` | Optional remarks sent to member. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 22: `attendance`
- **Purpose**: Daily member attendance distinguishing `PRESENT`, `ABSENT`, `APPROVED_LEAVE`, and `SCHEDULED_REST_DAY` (`FR-ATT-001`).
- **Relationships**: N:1 to `members(id)`, `leave_requests(id)`, `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Attendance row ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `attendance_date` | `DATE` | — | `NOT NULL` | — | Calendar date in gym timezone. |
| `status` | `VARCHAR(25)` | `CHECK (status IN ('PRESENT', 'ABSENT', 'APPROVED_LEAVE', 'SCHEDULED_REST_DAY'))` | `NOT NULL` | — | Never treats rest days as `ABSENT`. |
| `leave_request_id` | `UUID` | FK → `leave_requests(id)` | `NULL` | `NULL` | Linked approved WhatsApp holiday. |
| `marked_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Trainer who recorded attendance. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Optional attendance remark. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |
| **Unique** | — | `UNIQUE (member_id, attendance_date)` | — | — | One status per member per date. |

#### Table 23: `schedule_adjustments` *(Additional Justified Table)*
- **Purpose**: Captures system-suggested workout schedule adjustments after an approved holiday and records mandatory trainer approval/edits before notifying the member via WhatsApp (`FR-ATT-004`, `FR-ATT-005`).
- **Relationships**: N:1 to `members(id)`, `leave_requests(id)`, `member_workout_assignments(id)`, `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Adjustment proposal ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `leave_request_id` | `UUID` | FK → `leave_requests(id)` | `NOT NULL` | — | Triggering approved holiday. |
| `assignment_id` | `UUID` | FK → `member_workout_assignments(id)` | `NOT NULL` | — | Affected active workout plan. |
| `missed_workout_summary` | `JSONB` | — | `NOT NULL` | — | Missed workout days detected. |
| `proposed_schedule_json` | `JSONB` | — | `NOT NULL` | — | System-suggested shifted dates & recovery check. |
| `approved_schedule_json` | `JSONB` | — | `NULL` | `NULL` | Final trainer-approved/modified schedule. |
| `status` | `VARCHAR(25)` | `CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'MODIFIED_APPROVED', 'REJECTED'))` | `NOT NULL` | `'PENDING_APPROVAL'` | Mandatory trainer gate. |
| `reviewed_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Reviewing trainer. |
| `reviewed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Review timestamp. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

---

### 5.7 Workout Performance, Strength Progression & Calorie Tables

#### Table 24: `workout_sessions`
- **Purpose**: Tracks daily workout session summaries reported via WhatsApp (or entered by trainer on website), ensuring delivered messages never auto-mark completion (`FR-LOG-001`–`004`).
- **Relationships**: N:1 to `members(id)`, `member_workout_assignments(id)`, `member_workout_days(id)`, `users(id)`; 1:N to `workout_set_logs`; 1:1 to `calorie_estimates`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Workout session ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `assignment_id` | `UUID` | FK → `member_workout_assignments(id)` | `NOT NULL` | — | Exact plan version used (`FR-WRK-004`). |
| `member_workout_day_id` | `UUID` | FK → `member_workout_days(id)` | `NOT NULL` | — | Specific workout day. |
| `session_date` | `DATE` | — | `NOT NULL` | — | Calendar date of workout. |
| `status` | `VARCHAR(20)` | `CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'PARTIAL', 'SKIPPED'))` | `NOT NULL` | `'IN_PROGRESS'` | Session completion state. |
| `total_assigned_sets` | `SMALLINT` | — | `NOT NULL` | `0` | Snapshot of assigned sets. |
| `total_completed_sets` | `SMALLINT` | — | `NOT NULL` | `0` | Explicitly reported completed sets. |
| `total_incomplete_sets` | `SMALLINT` | — | `NOT NULL` | `0` | Skipped or uncompleted sets. |
| `completion_percentage` | `NUMERIC(5,2)` | — | `NOT NULL` | `0.00` | Computed `(completed / assigned) * 100`. |
| `duration_minutes` | `SMALLINT` | — | `NULL` | `NULL` | Reported workout duration. |
| `difficulty_feedback` | `VARCHAR(50)` | — | `NULL` | `NULL` | Optional member difficulty rating/note. |
| `source` | `VARCHAR(30)` | `CHECK (source IN ('MEMBER_WHATSAPP', 'TRAINER_WEBSITE'))` | `NOT NULL` | `'MEMBER_WHATSAPP'` | Submission channel. |
| `logged_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Trainer if entered/adjusted on website. |
| `completed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Completion timestamp. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |
| **Unique** | — | `UNIQUE (member_id, session_date, member_workout_day_id)` | — | — | Prevents duplicate sessions for same day. |

#### Table 25: `workout_set_logs`
- **Purpose**: Granular per-set completion, actual reps, and actual weight lifted (`FR-LOG-002`, `FR-LOG-003`).
- **Relationships**: N:1 to `workout_sessions(id)`, `member_workout_exercises(id)`, `exercises(id)`, `whatsapp_messages(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Set log ID. |
| `workout_session_id` | `UUID` | FK → `workout_sessions(id)` | `NOT NULL` | — | Parent workout session. |
| `member_workout_exercise_id` | `UUID` | FK → `member_workout_exercises(id)` | `NOT NULL` | — | Prescribed exercise slot. |
| `exercise_id` | `UUID` | FK → `exercises(id)` | `NOT NULL` | — | Exercise reference for longitudinal queries. |
| `set_number` | `SMALLINT` | — | `NOT NULL` | — | 1-based set index. |
| `status` | `VARCHAR(20)` | `CHECK (status IN ('COMPLETED', 'SKIPPED', 'NOT_COMPLETED'))` | `NOT NULL` | — | Explicit set status. |
| `actual_reps` | `SMALLINT` | `CHECK (actual_reps >= 0)` | `NULL` | `NULL` | Actual repetitions performed. |
| `actual_weight_kg` | `NUMERIC(6,2)` | `CHECK (actual_weight_kg >= 0)` | `NULL` | `NULL` | Actual weight lifted in kg. |
| `duration_seconds` | `INTEGER` | `CHECK (duration_seconds >= 0)` | `NULL` | `NULL` | Duration for timed sets. |
| `source` | `VARCHAR(30)` | `CHECK (source IN ('MEMBER_WHATSAPP', 'TRAINER_WEBSITE'))` | `NOT NULL` | `'MEMBER_WHATSAPP'` | Entry source. |
| `whatsapp_message_id` | `UUID` | FK → `whatsapp_messages(id)` | `NULL` | `NULL` | Originating WhatsApp message. |
| `logged_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Timestamp of submission. |
| **Unique** | — | `UNIQUE (workout_session_id, member_workout_exercise_id, set_number)` | — | — | One record per set per session exercise. |

#### Table 26: `strength_history`
- **Purpose**: Preserves chronological exercise-wise strength performance (e.g., Bench Press: 20 kg → 22.5 kg → 25 kg) (`FR-STR-001`).
- **Relationships**: N:1 to `members(id)`, `exercises(id)`, `workout_sessions(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Strength ledger ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `exercise_id` | `UUID` | FK → `exercises(id)` | `NOT NULL` | — | Exercise reference. |
| `workout_session_id` | `UUID` | FK → `workout_sessions(id)` | `NOT NULL` | — | Source session. |
| `recorded_date` | `DATE` | — | `NOT NULL` | — | Date performed. |
| `max_weight_kg` | `NUMERIC(6,2)` | — | `NULL` | `NULL` | Peak weight lifted in session. |
| `best_reps` | `SMALLINT` | — | `NULL` | `NULL` | Best reps achieved in session. |
| `total_sets_completed` | `SMALLINT` | — | `NOT NULL` | `0` | Completed sets count. |
| `total_volume_kg` | `NUMERIC(10,2)` | — | `NULL` | `NULL` | Computed `sum(weight * reps)`. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 27: `strength_progression_suggestions` *(Additional Justified Table)*
- **Purpose**: Stores system-generated progressive overload recommendations requiring mandatory Trainer approval before updating `member_workout_exercises` (`FR-STR-002`, `FR-STR-003`).
- **Relationships**: N:1 to `members(id)`, `exercises(id)`, `member_workout_exercises(id)`, `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Progression suggestion ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `exercise_id` | `UUID` | FK → `exercises(id)` | `NOT NULL` | — | Target exercise. |
| `member_workout_exercise_id` | `UUID` | FK → `member_workout_exercises(id)` | `NOT NULL` | — | Target plan exercise slot. |
| `suggestion_type` | `VARCHAR(30)` | `CHECK (suggestion_type IN ('INCREASE_WEIGHT', 'INCREASE_REPS', 'ADJUST_SETS', 'ADJUST_DIFFICULTY'))` | `NOT NULL` | — | Progression type. |
| `current_prescription_json` | `JSONB` | — | `NOT NULL` | — | Current sets/reps/weight snapshot. |
| `suggested_prescription_json` | `JSONB` | — | `NOT NULL` | — | Proposed new sets/reps/weight. |
| `rationale` | `TEXT` | — | `NOT NULL` | — | Explainable data summary for trainer. |
| `status` | `VARCHAR(25)` | `CHECK (status IN ('PENDING', 'APPROVED', 'MODIFIED_APPROVED', 'REJECTED'))` | `NOT NULL` | `'PENDING'` | Never auto-applied without trainer action. |
| `approved_prescription_json` | `JSONB` | — | `NULL` | `NULL` | Final trainer-approved values. |
| `reviewed_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Reviewing trainer. |
| `reviewed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Review timestamp. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 28: `calorie_estimates`
- **Purpose**: Stores estimated calories burned per workout session, explicitly marked as an estimate alongside the formula version, intensity/activity inputs, and structured component calculation snapshot (`FR-LOG-005`). **Never presented as a clinical or exact physiological measurement.**
- **Relationships**: 1:1 with `workout_sessions(id)`; N:1 to `members(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Calorie estimate ID. |
| `workout_session_id` | `UUID` | FK → `workout_sessions(id)`, `UNIQUE` | `NOT NULL` | — | Linked workout session. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `session_date` | `DATE` | — | `NOT NULL` | — | Session date for monthly rollups. |
| `formula_version` | `VARCHAR(30)` | — | `NOT NULL` | `'MET_V1_PENDING'` | Explicit formula/methodology identifier (`PROPOSED` pending `PC-022`). |
| `activity_category` | `VARCHAR(40)` | — | `NULL` | `NULL` | Workout activity class (e.g., `STRENGTH_TRAINING`, `CARDIO`, `BEGINNER_CIRCUIT`, `MIXED_WORKOUT`). |
| `intensity_level` | `VARCHAR(20)` | `CHECK (intensity_level IS NULL OR intensity_level IN ('LOW', 'MODERATE', 'VIGOROUS', 'MIXED'))` | `NULL` | `NULL` | Estimated session intensity derived from reported work/rest/difficulty. |
| `weight_used_kg` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Latest recorded member weight used (`NULL` if unavailable). |
| `duration_minutes_used` | `SMALLINT` | — | `NULL` | `NULL` | Active workout duration in minutes used in formula. |
| `met_value_used` | `NUMERIC(4,2)` | — | `NULL` | `NULL` | Aggregate or weighted MET coefficient applied (`PC-022`). |
| `calculation_inputs_snapshot` | `JSONB` | — | `NOT NULL` | `'{}'::jsonb` | Structured component breakdown (exercise-level METs, active vs. rest minutes, weight source timestamp, assumptions) ensuring historical reproducibility. |
| `estimated_calories` | `NUMERIC(7,2)` | — | `NULL` | `NULL` | Estimated kcal (`NULL` if `calculation_status = 'INSUFFICIENT_DATA'`). |
| `is_estimate` | `BOOLEAN` | `CHECK (is_estimate = TRUE)` | `NOT NULL` | `TRUE` | Enforces estimate-only classification. |
| `calculation_status` | `VARCHAR(30)` | `CHECK (calculation_status IN ('ESTIMATED', 'INSUFFICIENT_DATA'))` | `NOT NULL` | — | Flags missing weight/duration inputs cleanly. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Assumptions/methodology note. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

---

### 5.8 Weight, Body Measurements & Progress Photographs

#### Table 29: `weight_logs`
- **Purpose**: Append-only weight history distinguishing `MEMBER_WHATSAPP` submissions from `TRAINER_VERIFIED` website entries (`FR-WGT-001`, `FR-WGT-002`).
- **Relationships**: N:1 to `members(id)`, `users(id)`, `whatsapp_messages(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Weight entry ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `weight_kg` | `NUMERIC(5,2)` | `CHECK (weight_kg > 15 AND weight_kg < 400)` | `NOT NULL` | — | Recorded weight in kg. |
| `entry_source` | `VARCHAR(25)` | `CHECK (entry_source IN ('MEMBER_WHATSAPP', 'TRAINER_VERIFIED'))` | `NOT NULL` | — | Distinguishes member vs. trainer readings. |
| `recorded_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Exact date & time recorded. |
| `recorded_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Set when `TRAINER_VERIFIED`. |
| `whatsapp_message_id` | `UUID` | FK → `whatsapp_messages(id)` | `NULL` | `NULL` | Set when `MEMBER_WHATSAPP`. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Optional context note. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 30: `body_measurements`
- **Purpose**: Historical monthly body measurements entered by trainers on the private website (`FR-PRO-003`).
- **Relationships**: N:1 to `members(id)`, `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Measurement record ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `measured_date` | `DATE` | — | `NOT NULL` | — | Date measurements were taken. |
| `measurement_month` | `DATE` | — | `NOT NULL` | — | Normalised `YYYY-MM-01` month bucket. |
| `weight_kg` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Weight at measurement time. |
| `waist_cm` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Waist circumference. |
| `chest_cm` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Chest circumference. |
| `arms_cm` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Arm circumference. |
| `thighs_cm` | `NUMERIC(5,2)` | — | `NULL` | `NULL` | Thigh circumference. |
| `custom_measurements` | `JSONB` | — | `NOT NULL` | `'{}'::jsonb` | Gym-configured extra fields (`PC-022`). |
| `recorded_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Staff user who recorded measurements. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Measurement notes. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 31: `progress_photos`
- **Purpose**: Stores private monthly Front, Side, and Back photographs submitted via WhatsApp or uploaded manually by trainers, preserving all historical months and retake versions (`FR-PRO-001`, `FR-PRO-002`).
- **Relationships**: N:1 to `members(id)`, `users(id)`; 0..1:1 with `whatsapp_media(id)` (`UNIQUE PARTIAL INDEX WHERE whatsapp_media_id IS NOT NULL`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Progress photo ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `photo_month` | `DATE` | — | `NOT NULL` | — | Normalised `YYYY-MM-01` month bucket. |
| `photo_type` | `VARCHAR(20)` | `CHECK (photo_type IN ('FRONT', 'SIDE', 'BACK', 'UNCLASSIFIED'))` | `NOT NULL` | `'UNCLASSIFIED'` | Angle; trainer can reclassify on website. |
| `version_number` | `SMALLINT` | — | `NOT NULL` | `1` | Increments when a retake photo is uploaded for the same `(member_id, photo_month, photo_type)` without overwriting prior assets. |
| `is_primary_for_month` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Marks the active comparison/report asset for `(member_id, photo_month, photo_type)` once retakes occur. |
| `storage_key` | `TEXT` | `UNIQUE` | `NOT NULL` | — | Private cloud storage path (no public URL). |
| `mime_type` | `VARCHAR(80)` | — | `NOT NULL` | — | Image MIME type. |
| `file_size_bytes` | `BIGINT` | — | `NOT NULL` | — | Size in bytes. |
| `source` | `VARCHAR(30)` | `CHECK (source IN ('MEMBER_WHATSAPP', 'TRAINER_UPLOAD'))` | `NOT NULL` | — | Submission origin (`Section 6.2` provenance check). |
| `whatsapp_media_id` | `UUID` | FK → `whatsapp_media(id)`, `UNIQUE` *(nullable)* | `NULL` | `NULL` | 1:0..1 link to inbound WhatsApp media record. |
| `review_status` | `VARCHAR(25)` | `CHECK (review_status IN ('PENDING_REVIEW', 'APPROVED', 'NEEDS_RETAKE'))` | `NOT NULL` | `'PENDING_REVIEW'` | Trainer review state. |
| `uploaded_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Upload date & time. |
| `uploaded_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Set if manually uploaded by trainer. |
| `reviewed_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Reviewing trainer. |
| `reviewed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Review timestamp. |

---

### 5.9 Monthly Analysis, Trainer Remarks & PDF Reports

#### Table 32: `monthly_analysis`
- **Purpose**: Stores compiled 6-pillar end-of-month analytics and factual observation drafts (`FR-REP-001`, `FR-REP-002`).
- **Relationships**: N:1 to `members(id)`; 1:1 with `trainer_remarks` and `monthly_reports`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Monthly analysis ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `analysis_month` | `DATE` | — | `NOT NULL` | — | Normalised `YYYY-MM-01` month. |
| `attendance_summary` | `JSONB` | — | `NOT NULL` | — | Scheduled, attended, absent, holiday, rest counts. |
| `workout_summary` | `JSONB` | — | `NOT NULL` | — | Exercises/sets assigned, completed, incomplete, %. |
| `strength_summary` | `JSONB` | — | `NOT NULL` | — | Exercise-wise previous vs. current deltas. |
| `body_progress_summary` | `JSONB` | — | `NOT NULL` | — | Weight & measurement comparison snapshots. |
| `calorie_summary` | `JSONB` | — | `NOT NULL` | — | Estimated workout & monthly calorie totals. |
| `consistency_summary` | `JSONB` | — | `NOT NULL` | — | Attendance, completion, holiday, weight regularity. |
| `draft_observation_text` | `TEXT` | — | `NOT NULL` | — | Factual Marathi/English draft (non-medical). |
| `status` | `VARCHAR(20)` | `CHECK (status IN ('DRAFT', 'APPROVED'))` | `NOT NULL` | `'DRAFT'` | Review workflow status. |
| `generated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Compilation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |
| **Unique** | — | `UNIQUE (member_id, analysis_month)` | — | — | One compiled analysis per member per month. |

#### Table 33: `trainer_remarks`
- **Purpose**: Stores trainer-reviewed/edited monthly observations, comments, and next-month suggestions (`FR-REP-003`).
- **Relationships**: 1:1 with `monthly_analysis(id)`; N:1 to `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Remarks ID. |
| `monthly_analysis_id` | `UUID` | FK → `monthly_analysis(id)`, `UNIQUE` | `NOT NULL` | — | Linked monthly analysis. |
| `trainer_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Reviewing trainer/owner. |
| `edited_observation_text` | `TEXT` | — | `NOT NULL` | — | Final Marathi/English observation text. |
| `trainer_comments` | `TEXT` | — | `NULL` | `NULL` | Section 11 comments in monthly report. |
| `next_month_suggestions` | `TEXT` | — | `NULL` | `NULL` | Section 12 suggestions in monthly report. |
| `is_approved` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Trainer approval confirmation. |
| `approved_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Approval timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last edit timestamp. |

#### Table 34: `monthly_reports`
- **Purpose**: Tracks generated 12-section monthly PDF reports, approval gate, private storage key, and WhatsApp delivery (`FR-REP-004`, `FR-REP-005`).
- **Relationships**: N:1 to `members(id)`, `users(id)`, `whatsapp_messages(id)`; 1:1 with `monthly_analysis(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Report ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `monthly_analysis_id` | `UUID` | FK → `monthly_analysis(id)`, `UNIQUE` | `NOT NULL` | — | Approved source analysis. |
| `report_month` | `DATE` | — | `NOT NULL` | — | Normalised `YYYY-MM-01` month. |
| `status` | `VARCHAR(20)` | `CHECK (status IN ('DRAFT', 'APPROVED', 'SENT'))` | `NOT NULL` | `'DRAFT'` | Must be `APPROVED` before WhatsApp send. |
| `pdf_storage_key` | `TEXT` | — | `NULL` | `NULL` | Private bucket path for PDF. |
| `is_password_protected` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Reflects `PC-016` protection setting. |
| `approved_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Approving trainer/owner. |
| `approved_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Approval timestamp. |
| `whatsapp_message_id` | `UUID` | FK → `whatsapp_messages(id)` | `NULL` | `NULL` | Outbound WhatsApp delivery record. |
| `whatsapp_sent_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp dispatched on WhatsApp. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| **Unique** | — | `UNIQUE (member_id, report_month)` | — | — | One monthly report per member per month. |

---

### 5.10 Two-Way WhatsApp & Audit Tables

#### Table 35: `whatsapp_webhook_events`
- **Purpose**: Stores deduplicated inbound webhook records—**strictly one database event per logical message or status update, even when a Meta HTTP webhook request contains multiple `messages[]` or `statuses[]` entries** (`FR-WA-005`). Uses **minimised payloads** and finite retention (`PROPOSED / PENDING APPROVAL`) to support the durable BullMQ pipeline, retry/recovery tracking, and unknown-sender expiry.
- **Per-Entry Deduplication Specification**:
  - **Incoming Messages (`event_type = 'INBOUND_MESSAGE'`)**: `meta_event_key = 'MSG:' || meta_message_id` (Meta's individual `wamid`).
  - **Status Updates (`event_type = 'STATUS_UPDATE'`)**: `meta_event_key = 'STATUS:' || meta_message_id || ':' || recipient_e164 || ':' || delivery_status || ':' || meta_timestamp` (deterministic transition fingerprint). `SENT`, `DELIVERED`, and `READ` for the same `meta_message_id` generate distinct fingerprints and are **never** suppressed as duplicates of one another; repeated identical Meta deliveries hit `UNIQUE (meta_event_key)` idempotently (`DUPLICATE_IGNORED` without side-effects).
  - **Status-Update Retention**: `STATUS_UPDATE` events update `whatsapp_messages.delivery_status` + timestamps monotonically and retain minimised payload auditability until `payload_expires_at` (`webhook_raw_payload_retention_days`, `PENDING APPROVAL`).
- **Relationships**: Enqueued to BullMQ `wa-inbound-events`; correlated logically via `meta_event_key` (no cascading link to deleted `members` rows).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Webhook event ID. |
| `meta_event_key` | `VARCHAR(220)` | `UNIQUE` | `NOT NULL` | — | Logical per-entry key (`MSG:<wamid>` or `STATUS:<wamid>:<recipient>:<status>:<timestamp>`). |
| `event_type` | `VARCHAR(30)` | `CHECK (event_type IN ('INBOUND_MESSAGE', 'STATUS_UPDATE', 'OTHER'))` | `NOT NULL` | — | Webhook entry category. |
| `signature_valid` | `BOOLEAN` | — | `NOT NULL` | — | Result of raw-body `X-Hub-Signature-256` verification. |
| `minimised_payload` | `JSONB` | — | `NULL` | `NULL` | Minimised Meta entry fields needed for parsing/diagnostics (`NULL` once redacted after retention window). |
| `processing_status` | `VARCHAR(25)` | `CHECK (processing_status IN ('RECEIVED', 'QUEUED', 'PROCESSING', 'PROCESSED', 'DUPLICATE_IGNORED', 'NEEDS_CLARIFICATION', 'FAILED'))` | `NOT NULL` | `'RECEIVED'` | Exact 7-state lifecycle aligned with `05_Backend_Architecture.md` §7.1. |
| `bullmq_job_id` | `VARCHAR(120)` | — | `NULL` | `NULL` | Linked BullMQ `wa-inbound-events` job key. |
| `processing_attempts` | `SMALLINT` | — | `NOT NULL` | `0` | Worker execution attempt count. |
| `next_retry_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Next eligible retry time after transient failure. |
| `recovery_count` | `SMALLINT` | — | `NOT NULL` | `0` | Times re-enqueued by `wa-webhook-recovery` sweeper. |
| `last_recovered_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Last timestamp re-enqueued by recovery sweeper. |
| `unknown_sender_flag` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Flags unmatched sender for short temporary retention purge. |
| `error_detail` | `TEXT` | — | `NULL` | `NULL` | Sanitized non-PII error diagnostic on failure. |
| `received_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Webhook arrival time. |
| `queued_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Enqueued to BullMQ timestamp. |
| `processing_started_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Worker pickup timestamp. |
| `processed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Final completion timestamp. |
| `payload_expires_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Scheduled redaction timestamp (`PROPOSED`: e.g. +30 days — `PENDING APPROVAL`). Does **not** delete `whatsapp_messages` content automatically. |
| `payload_redacted_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when `minimised_payload` was redacted/nulled. |

#### Table 36: `whatsapp_messages`
- **Purpose**: Complete incoming and outgoing WhatsApp communication ledger with **separated delivery vs. incoming-processing statuses**, delivery lifecycle timestamps, duplicate outbound prevention (`idempotency_key`), failure/retry support, and explicit message-content retention/redaction controls (`FR-WA-003`, `FR-WA-004`).
- **Status Separation & Content Retention Rules**:
  - **Outbound messages (`direction = 'OUTBOUND'`)**: Track `delivery_status IN ('QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED')` and timestamps (`queued_at`, `sent_at`, `delivered_at`, `read_at`, `failed_at`), while `inbound_processing_status IS NULL`. Outbound status updates advance monotonically (never regressing `READ` back to `SENT`).
  - **Inbound messages (`direction = 'INBOUND'`)**: Track `inbound_processing_status IN ('RECEIVED', 'PROCESSING', 'PROCESSED', 'NEEDS_CLARIFICATION', 'UNRECOGNISED', 'FAILED')` and `processed_at`, while `delivery_status IS NULL`.
  - **Message-Content Retention & Minimisation (`PENDING APPROVAL`)**: Webhook payload expiry (`whatsapp_webhook_events.payload_expires_at`) **does NOT automatically remove `whatsapp_messages` content**. Instead, `whatsapp_messages` governs text/JSON redaction separately via `pii_retention_expires_at` (`unknown_sender_retention_days` when `member_id IS NULL` vs. optional `message_content_retention_days` when configured, both **`PENDING APPROVAL`**) and sets `content_summary = NULL`, `payload_json = NULL`, `error_message = NULL` (and `sender_or_recipient_e164 = NULL` for expired unknown senders) while setting `content_redacted_at = NOW()`. `error_message` must never store sensitive message bodies or credentials.
  - **Domain Records Preserved After Redaction**: Redacting operational message bodies/JSON in `whatsapp_messages` preserves all committed structured domain records (`leave_requests`, `attendance`, `schedule_adjustments`, `workout_sessions`, `workout_set_logs`, `weight_logs`, `member_health_readings`, `progress_photos`, `monthly_reports`), which remain governed solely by the member's subscription retention lifecycle (`Section 8`).
- **Relationships**: N:1 to `members(id)` (nullable for unknown numbers), `users(id)` (for manual sends/retries), `whatsapp_messages(id)` (`parent_message_id`); 1:N to `whatsapp_media`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Internal message log ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NULL` | `NULL` | Matched member (`NULL` if unknown sender). |
| `sender_or_recipient_e164` | `VARCHAR(20)` | — | `NULL` | `NULL` | E.164 phone number (`NULL` once expired unknown-sender PII is redacted). |
| `direction` | `VARCHAR(10)` | `CHECK (direction IN ('INBOUND', 'OUTBOUND'))` | `NOT NULL` | — | Two-way direction. |
| `message_type` | `VARCHAR(40)` | — | `NOT NULL` | — | e.g. `DAILY_WORKOUT`, `DAILY_DIET`, `HOLIDAY_REQUEST`, `WORKOUT_LOG`, `WEIGHT_LOG`, `PROGRESS_PHOTO`, `MONTHLY_REPORT`, `CLARIFICATION`. |
| `meta_message_id` | `VARCHAR(150)` | `UNIQUE` | `NULL` | `NULL` | Meta `wamid.*` ID (`UNIQUE` prevents duplicate message records). |
| `idempotency_key` | `VARCHAR(150)` | `UNIQUE` | `NULL` | `NULL` | Outbound schedule dedup key (e.g. `DAILY_WORKOUT:<member>:<date>`). |
| `template_name` | `VARCHAR(100)` | — | `NULL` | `NULL` | Approved Meta template name if used. |
| `content_summary` | `TEXT` | — | `NULL` | `NULL` | Human-readable summary for website log (`NULL` after message-content redaction). |
| `payload_json` | `JSONB` | — | `NULL` | `NULL` | Structured/interactive details (`NULL` after message-content redaction). |
| `delivery_status` | `VARCHAR(20)` | `CHECK ((direction = 'OUTBOUND' AND delivery_status IN ('QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED')) OR (direction = 'INBOUND' AND delivery_status IS NULL))` | `NULL` | `NULL` | Separated outbound delivery state. |
| `inbound_processing_status` | `VARCHAR(25)` | `CHECK ((direction = 'INBOUND' AND inbound_processing_status IN ('RECEIVED', 'PROCESSING', 'PROCESSED', 'NEEDS_CLARIFICATION', 'UNRECOGNISED', 'FAILED')) OR (direction = 'OUTBOUND' AND inbound_processing_status IS NULL))` | `NULL` | `NULL` | Separated inbound processing state. |
| `queued_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Outbound queue time. |
| `sent_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Meta API accepted/sent timestamp. |
| `delivered_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Meta delivery callback timestamp. |
| `read_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Meta read receipt timestamp. |
| `failed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Failure timestamp. |
| `processed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Inbound processing completion timestamp. |
| `error_code` | `VARCHAR(50)` | — | `NULL` | `NULL` | Meta API / validation error code. |
| `error_message` | `TEXT` | — | `NULL` | `NULL` | Sanitized failure detail (never includes raw user text/secrets; redacted with content expiry). |
| `retry_count` | `SMALLINT` | — | `NOT NULL` | `0` | Number of retries attempted. |
| `parent_message_id` | `UUID` | FK → `whatsapp_messages(id)` | `NULL` | `NULL` | Links clarification/retry to original message. |
| `triggered_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Staff user if manually sent/retried. |
| `pii_retention_expires_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Finite purge/redaction timestamp (`unknown_sender_retention_days` if `member_id IS NULL`; optional `message_content_retention_days` if configured — `PENDING APPROVAL`). |
| `content_redacted_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when `content_summary`, `payload_json`, `error_message` (and unknown `sender_or_recipient_e164`) were redacted. |
| `occurred_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Sent or received timestamp. |

#### Table 37: `whatsapp_media`
- **Purpose**: Tracks media files received from members via WhatsApp (or uploaded to Meta for outbound delivery) and links Meta media IDs to private object storage (`FR-WA-005`).
- **Relationships**: N:1 to `whatsapp_messages(id)`, `members(id)`; 1:1 with `progress_photos.whatsapp_media_id`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | WhatsApp media record ID. |
| `whatsapp_message_id` | `UUID` | FK → `whatsapp_messages(id)` | `NOT NULL` | — | Parent message log. |
| `member_id` | `UUID` | FK → `members(id)` | `NULL` | `NULL` | Associated member. |
| `meta_media_id` | `VARCHAR(120)` | `UNIQUE` | `NOT NULL` | — | Meta Graph API Media ID. |
| `media_type` | `VARCHAR(20)` | — | `NOT NULL` | — | `IMAGE`, `VIDEO`, `DOCUMENT`. |
| `mime_type` | `VARCHAR(80)` | — | `NULL` | `NULL` | Content MIME type. |
| `file_size_bytes` | `BIGINT` | — | `NULL` | `NULL` | File size. |
| `storage_key` | `TEXT` | — | `NULL` | `NULL` | Private object storage key once downloaded. |
| `download_status` | `VARCHAR(20)` | `CHECK (download_status IN ('PENDING', 'STORED', 'FAILED', 'EXPIRED'))` | `NOT NULL` | `'PENDING'` | Ingestion status. |
| `error_detail` | `TEXT` | — | `NULL` | `NULL` | Download failure reason if any. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Record timestamp. |

#### Table 38: `whatsapp_conversation_states` *(Additional Justified Table)*
- **Purpose**: Maintains active multi-step WhatsApp conversation state (`FR-WA-007`). Keyed by `sender_e164` and nullable `member_id` so the state machine handles **both** resolved single-member conversations (holiday dates, workout sets/weights/reps, Front/Side/Back photo angles) **and** pre-identification disambiguation/verification when shared WhatsApp numbers are enabled (`PENDING OWNER CONFIRMATION`).
- **Relationships**: N:0..1 with `members(id)` (`member_id` is `NULL` while awaiting member selection/verification on a shared phone).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | State ID. |
| `sender_e164` | `VARCHAR(20)` | `UNIQUE` | `NOT NULL` | — | Normalised E.164 WhatsApp number currently in conversation (`INVALIDATED` on phone change). |
| `member_id` | `UUID` | FK → `members(id)` | `NULL` | `NULL` | Resolved member (`NULL` during `MEMBER_DISAMBIGUATION`; prevents updating any member until confirmed). |
| `candidate_member_ids` | `JSONB` | — | `NULL` | `NULL` | Candidate `member_id` list held temporarily only during shared-number disambiguation. |
| `pending_intent` | `VARCHAR(40)` | — | `NULL` | `NULL` | Buffered intent (`WORKOUT_LOG`, `HOLIDAY_REQUEST`, `WEIGHT_LOG`, `PHOTO_UPLOAD`) awaiting verification. |
| `verification_required` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Requires member PIN / verification check before binding `member_id`. |
| `active_flow` | `VARCHAR(40)` | — | `NOT NULL` | — | e.g. `MEMBER_DISAMBIGUATION`, `HOLIDAY_REQUEST`, `WORKOUT_LOG`, `WEIGHT_CONFIRM`, `PHOTO_ANGLE`. |
| `current_step` | `VARCHAR(50)` | — | `NOT NULL` | — | Current state machine step. |
| `context_json` | `JSONB` | — | `NOT NULL` | `'{}'::jsonb` | Partial collected data awaiting confirmation (never mutates domain tables while `member_id IS NULL`). |
| `clarification_attempts` | `SMALLINT` | — | `NOT NULL` | `0` | Caps loops before trainer escalation (`WF-038`). |
| `expires_at` | `TIMESTAMPTZ` | — | `NOT NULL` | — | State expiry timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last interaction time. |

#### Table 39: `audit_logs`
- **Purpose**: Immutable audit trail for critical administrative and trainer actions (`FR-SET-002`). **Privacy Rules**: (1) Passwords, hashes, tokens, PINs, and secrets are **never** logged; (2) Clinical health details are **not** copied verbatim into JSONB diffs (log metadata/fields changed only); (3) Member-identifying values (`old_values`/`new_values`) are scrubbed during permanent member deletion, retaining minimal action logs only under an approved retention period (acknowledging `entity_id`/`subject_member_id` are pseudonymous identifiers, not anonymous).
- **Relationships**: N:1 to `users(id)` (`actor_user_id`); tracks logical `subject_member_id` (no blocking FK so member deletion + audit scrubbing remain independent).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Audit entry ID. |
| `actor_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Owner/Trainer (`NULL` if system job). |
| `actor_role` | `VARCHAR(20)` | — | `NOT NULL` | — | `OWNER`, `TRAINER`, or `SYSTEM`. |
| `action` | `VARCHAR(60)` | — | `NOT NULL` | — | e.g. `MEMBER_ARCHIVED`, `PROGRESSION_APPROVED`. |
| `entity_type` | `VARCHAR(60)` | — | `NOT NULL` | — | Affected table/domain entity. |
| `entity_id` | `UUID` | — | `NOT NULL` | — | Affected record UUID. |
| `subject_member_id` | `UUID` | — | `NULL` | `NULL` | Member UUID for targeted PII scrubbing during permanent deletion (`WF-050`). |
| `old_values` | `JSONB` | — | `NULL` | `NULL` | Redacted prior metadata (`NULL` once member PII scrubbed; never contains passwords or raw health notes). |
| `new_values` | `JSONB` | — | `NULL` | `NULL` | Redacted updated metadata (`NULL` once member PII scrubbed). |
| `pii_scrubbed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when member-identifying JSONB details were scrubbed on deletion. |
| `retention_expires_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Approved retention expiry timestamp for minimal audit entries (`PENDING APPROVAL`). |
| `ip_address` | `VARCHAR(45)` | — | `NULL` | `NULL` | Staff request IP address. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Immutable creation timestamp. |

---

### 5.11 Member Subscription Lifecycle, Retention & Deletion Tables (`MOD-30`)

#### Table 40: `retention_policies`
- **Purpose**: Centrally configures the gym's data retention duration, countdown start anchor, and optional advance notification settings (`FR-RET-002`, `FR-RET-007`). The proposed 90-day member retention duration is stored as an editable policy awaiting formal Owner approval (`PC-025`–`PC-029`).
- **External Ledger TTL Safety Rule**: `external_reconciliation_ttl_days` **must NOT default to an arbitrary 90 days independently of backup retention**—it must be operationally configured as `>= max_backup_retention_days + safety_margin_days` once the backup retention duration (`PC-032`) is approved (`PENDING APPROVAL`).
- **Relationships**: 1:N with `members` and `deletion_jobs`; N:1 to `users(id)` (`updated_by_user_id`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Policy version ID. |
| `policy_name` | `VARCHAR(120)` | — | `NOT NULL` | `'Standard Member Data Retention Policy'` | Descriptive policy name. |
| `retention_duration_days` | `INTEGER` | `CHECK (retention_duration_days >= 0)` | `NOT NULL` | `90` | **`PROPOSED` default 90 days (`PENDING APPROVAL` `PC-025`; NOT a statutory mandate)**. |
| `countdown_anchor` | `VARCHAR(30)` | `CHECK (countdown_anchor IN ('SUBSCRIPTION_END_DATE', 'DISCONTINUED_AT'))` | `NOT NULL` | `'DISCONTINUED_AT'` | Countdown trigger date (**`PENDING APPROVAL` `PC-026`**). |
| `advance_notice_enabled` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Enables optional WhatsApp notice (`PENDING APPROVAL` `PC-027`). |
| `advance_notice_days_before` | `INTEGER` | `CHECK (advance_notice_days_before IS NULL OR advance_notice_days_before > 0)` | `NULL` | `NULL` | Days before deletion to notify (`PENDING APPROVAL` `PC-028`). |
| `advance_notice_max_sends` | `SMALLINT` | — | `NOT NULL` | `1` | Single vs. multiple reminders (`PENDING APPROVAL` `PC-028`). |
| `extension_allowed` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Whether extension requests are allowed (`PENDING APPROVAL` `PC-029`). |
| `max_backup_retention_days` | `INTEGER` | `CHECK (max_backup_retention_days IS NULL OR max_backup_retention_days > 0)` | `NULL` | `NULL` | Confirmed max retention across PostgreSQL snapshots & storage backups (`PC-032`, `PENDING APPROVAL`). |
| `reconciliation_safety_margin_days` | `INTEGER` | `CHECK (reconciliation_safety_margin_days >= 1)` | `NOT NULL` | `7` | Operational safety margin added above `max_backup_retention_days` (`PROPOSED`). |
| `external_reconciliation_ttl_days` | `INTEGER` | `CHECK (external_reconciliation_ttl_days IS NULL OR (max_backup_retention_days IS NOT NULL AND external_reconciliation_ttl_days >= max_backup_retention_days + reconciliation_safety_margin_days))` | `NULL` | `NULL` | Configured External Ledger TTL (`>= max_backup_retention_days + safety margin`; cannot assume 90 days without `PC-032` confirmation). |
| `audit_log_retention_days` | `INTEGER` | `CHECK (audit_log_retention_days > 0)` | `NOT NULL` | `365` | Separate finite retention for scrubbed internal `audit_logs` & `deletion_audit_logs` (`PROPOSED / PENDING APPROVAL`). |
| `effective_date` | `DATE` | — | `NOT NULL` | — | Date policy takes effect. |
| `approval_status` | `VARCHAR(25)` | `CHECK (approval_status IN ('PROPOSED', 'PENDING_APPROVAL', 'APPROVED', 'SUPERSEDED'))` | `NOT NULL` | `'PENDING_APPROVAL'` | **Safety Gate**: Automated permanent deletion jobs execute **only** when `approval_status = 'APPROVED'`, `is_current = TRUE`, and `external_reconciliation_ttl_days IS NOT NULL`. |
| `is_current` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Marks the active policy used for newly archived members. |
| `updated_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Owner who configured/approved policy. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last updated timestamp. |

#### Table 41: `member_reactivation_history`
- **Purpose**: Tracks returning members who rejoin during the restricted archive window (`FR-RET-004`), proving cancellation of scheduled deletion and continuity of historical fitness data.
- **Relationships**: N:1 to `members(id)` (explicitly deleted only when permanent deletion eventually completes), `users(id)` (`reactivated_by_user_id`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Reactivation record ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Reactivated member. |
| `previous_archived_at` | `TIMESTAMPTZ` | — | `NOT NULL` | — | Prior archive timestamp. |
| `cancelled_deletion_scheduled_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Deletion date cancelled by reactivation. |
| `new_subscription_start_date` | `DATE` | — | `NOT NULL` | — | Restored subscription start date. |
| `new_subscription_end_date` | `DATE` | — | `NULL` | `NULL` | Restored subscription end date. |
| `whatsapp_consent_reconfirmed` | `BOOLEAN` | — | `NOT NULL` | — | Confirms member opted back in cleanly. |
| `notes` | `TEXT` | — | `NULL` | `NULL` | Staff reactivation note. |
| `reactivated_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Owner/Trainer performing reactivation. |
| `reactivated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Reactivation timestamp. |

#### Table 42: `deletion_jobs`
- **Purpose**: Orchestrates scheduled and manual permanent deletion runs (`FR-RET-002`, `FR-RET-005`, `FR-RET-006`), enforces single-job duplicate protection, tracks private storage vs. PostgreSQL vs. external ledger progress, and supports safe failure inspection and retry.
- **Logical Member Reference (Intentionally No Foreign Key)**: `deletion_jobs.member_id` is a **logical UUID reference without a database foreign key** to `members(id)`. This is intentional so `deletion_jobs` survives after the `members` row is physically deleted in `Step C` (`DB_PURGE_COMMITTED`), allowing `Step D` (`PURGE_COMMITTED` on the External Reconciliation Ledger), failure retries, and restore reconciliation to complete cleanly without cascade loss.
- **Relationships**: N:1 to `retention_policies(id)` (via `policy_id` FK); 1:0..1 link from `deletion_audit_logs` (`deletion_job_id`); logical non-FK reference `member_id` to `members(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Deletion job ID. |
| `member_id` | `UUID` | — | `NOT NULL` | — | **Logical UUID reference (no FK)** to target member; preserved intentionally after `members` row deletion for `Step D` external reconciliation & retry. |
| `policy_id` | `UUID` | FK → `retention_policies(id)` | `NULL` | `NULL` | Retention policy governing this job. |
| `bullmq_job_id` | `VARCHAR(120)` | `UNIQUE` | `NULL` | `NULL` | Deterministic BullMQ job key (`delete-member-<uuid>`). |
| `scheduled_for` | `TIMESTAMPTZ` | — | `NOT NULL` | — | Scheduled UTC execution timestamp. |
| `status` | `VARCHAR(25)` | `CHECK (status IN ('PENDING', 'PROCESSING', 'CANCELLED', 'COMPLETED', 'FAILED'))` | `NOT NULL` | `'PENDING'` | Execution state (`FR-RET-005`). |
| `storage_manifest_json` | `JSONB` | — | `NULL` | `NULL` | Persistent manifest of member-only cloud keys created before any delete (strictly scrubbed on `COMPLETED`). |
| `external_ledger_intent_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when `PURGE_INTENT` was recorded in External Reconciliation Ledger before purge. |
| `storage_purged_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when private cloud files purge completed. |
| `db_purged_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when PostgreSQL member purge transaction committed. |
| `external_ledger_committed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp when `PURGE_COMMITTED` was confirmed in External Reconciliation Ledger. |
| `retry_count` | `SMALLINT` | — | `NOT NULL` | `0` | Number of retries attempted. |
| `last_error_step` | `VARCHAR(25)` | `CHECK (last_error_step IN ('PRECHECK', 'MANIFEST', 'STORAGE', 'DATABASE', 'RECONCILIATION_LEDGER'))` | `NULL` | `NULL` | Step where last failure occurred (`FR-RET-005`). |
| `last_error_detail` | `TEXT` | — | `NULL` | `NULL` | Non-PII error message for Owner monitoring. |
| `locked_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Worker `PROCESSING` lock timestamp. |
| `completed_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Completion timestamp. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Last update timestamp. |

#### Table 43: `legal_retention_holds`
- **Purpose**: Blocks generic automated deletion whenever a legitimate legal obligation, dispute, or separated financial/accounting record retention rule applies (`EXCEPTION`, `PC-031`, `PC-033`). `ON DELETE RESTRICT` prevents deleting a `members` row while any hold record remains; during permanent deletion `Step C`, released historical holds (`is_active = FALSE`) are purged explicitly only after pre-flight checks verify zero active (`is_active = TRUE`) holds exist.
- **Relationships**: N:1 to `members(id)`, `users(id)` (`placed_by_user_id`, `released_by_user_id`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Hold record ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Protected member record. |
| `hold_category` | `VARCHAR(35)` | `CHECK (hold_category IN ('LEGAL_DISPUTE', 'STATUTORY_ACCOUNTING', 'REGULATORY_REQUEST', 'OTHER_EXCEPTION'))` | `NOT NULL` | — | Exception classification. |
| `reason` | `TEXT` | — | `NOT NULL` | — | Documented business/legal justification. |
| `legal_reference` | `VARCHAR(150)` | — | `NULL` | `NULL` | Case, notice, or accounting reference ID. |
| `review_date` | `DATE` | — | `NULL` | `NULL` | Optional periodic hold review date. |
| `is_active` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Active hold blocks permanent deletion. |
| `placed_by_user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Authorised approver (`PC-031`). |
| `placed_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Hold placement timestamp. |
| `released_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Authorised user who lifted hold. |
| `released_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Hold release timestamp. |
| `release_notes` | `TEXT` | — | `NULL` | `NULL` | Reason hold ended. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 44: `deletion_audit_logs`
- **Purpose**: **Internal operational deletion confirmation** stored inside PostgreSQL (`FR-RET-002`) with restricted `OWNER`-only access and its own separate retention policy (`retention_expires_at`). Stores minimal non-direct-PII metadata proving PostgreSQL purge completed (**`DB_PURGE_COMMITTED`**), acknowledging that `deleted_member_uuid` remains a **pseudonymous identifier** (not automatically anonymous). **Important**: Backup snapshot restore reconciliation relies on the backup-independent **External Deletion Reconciliation Ledger (`Section 5.13`)** (`PURGE_INTENT` / `PURGE_COMMITTED`), not solely on this in-database table.
- **Relationships**: 1:0..1 to `deletion_jobs(id)` (via `deletion_job_id` FK); no cascading FKs to deleted member PII rows (`policy_id` stored as logical UUID).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Internal deletion confirmation ID. |
| `deleted_member_uuid` | `UUID` | `UNIQUE` | `NOT NULL` | — | Pseudonymous member UUID (zero name, phone, DOB, health, or photo keys). |
| `deletion_job_id` | `UUID` | FK → `deletion_jobs(id)`, `UNIQUE` | `NOT NULL` | — | Originating surviving `deletion_jobs.id`. |
| `policy_id` | `UUID` | — | `NULL` | `NULL` | Logical `retention_policies.id` snapshot applied. |
| `retention_days_applied` | `INTEGER` | — | `NOT NULL` | — | Applied retention duration in days. |
| `lifecycle_event` | `VARCHAR(25)` | `CHECK (lifecycle_event = 'DB_PURGE_COMMITTED')` | `NOT NULL` | `'DB_PURGE_COMMITTED'` | PostgreSQL internal confirmation event (`PURGE_INTENT` and `PURGE_COMMITTED` live on External Ledger). |
| `purge_trigger` | `VARCHAR(30)` | — | `NOT NULL` | `'RETENTION_EXPIRED'` | `RETENTION_EXPIRED` or `POST_RESTORE_RECONCILE`. |
| `private_files_deleted_count` | `INTEGER` | — | `NOT NULL` | `0` | Count of member files removed from private cloud storage. |
| `db_tables_purged` | `TEXT[]` | — | `NOT NULL` | — | List of member-owned table names purged. |
| `retention_expires_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Finite retention expiry per `retention_policies.audit_log_retention_days` (`PENDING APPROVAL`). |
| `deleted_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | PostgreSQL deletion commit timestamp (UTC). |

---

### 5.12 Longitudinal Health Readings, Staff Session & Shared-Authorisation Tables (`PROPOSED`)

#### Table 45: `member_health_readings` *(PROPOSED — Pending Owner Confirmation)*
- **Purpose**: Captures time-series diabetes, blood pressure, and other health-related readings (`FR-MEM-006`) cleanly separated from the `1:1` health profile (`member_health_records`) and profile/reading `trainer_observations` so trainers can record and compare historical numeric changes without relying on unstructured free text. **Non-Medical Boundary**: Strictly supports recording and factual comparison—never automated medical diagnosis, prescribing, or clinical treatment advice (`NFR-SEC-004`). Detailed measurement categories, WhatsApp submission support, and trending scopes remain pending Owner confirmation.
- **Relationships**: N:1 to `members(id)` and `users(id)` (`recorded_by_user_id`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Health reading ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Member reference. |
| `measurement_type` | `VARCHAR(40)` | `CHECK (measurement_type IN ('BLOOD_GLUCOSE_FASTING', 'BLOOD_GLUCOSE_PP', 'HBA1C', 'BLOOD_PRESSURE', 'RESTING_HEART_RATE', 'OTHER'))` | `NOT NULL` | — | Type of numeric reading. |
| `custom_type_label` | `VARCHAR(80)` | `CHECK ((measurement_type = 'OTHER' AND custom_type_label IS NOT NULL) OR (measurement_type <> 'OTHER' AND custom_type_label IS NULL))` | `NULL` | `NULL` | Mandatory descriptive label when `measurement_type = 'OTHER'` (must be `NULL` otherwise). |
| `primary_value` | `NUMERIC(7,2)` | `CHECK (primary_value > 0)` | `NOT NULL` | — | Primary reading (e.g. glucose mg/dL, HbA1c %, or systolic mmHg). |
| `secondary_value` | `NUMERIC(7,2)` | `CHECK ((measurement_type = 'BLOOD_PRESSURE' AND secondary_value IS NOT NULL AND secondary_value > 0) OR (measurement_type <> 'BLOOD_PRESSURE' AND (secondary_value IS NULL OR secondary_value > 0)))` | `NULL` | `NULL` | Diastolic mmHg (`NOT NULL` for `BLOOD_PRESSURE`). |
| `unit` | `VARCHAR(20)` | `CHECK (unit IN ('mg/dL', 'mmol/L', 'mmHg', '%', 'bpm', 'kg', 'other'))` | `NOT NULL` | — | Standardised unit (type-to-unit match enforced via app/CHECK, e.g., `'mmHg'` for `BLOOD_PRESSURE`). |
| `recorded_at` | `TIMESTAMPTZ` | — | `NOT NULL` | — | Date and time reading was taken/logged. |
| `source` | `VARCHAR(30)` | `CHECK ((source = 'TRAINER_RECORDED' AND recorded_by_user_id IS NOT NULL) OR (source IN ('MEMBER_PROVIDED', 'MEMBER_WHATSAPP')))` | `NOT NULL` | `'MEMBER_PROVIDED'` | Submission provenance (`Section 6.2`). |
| `recorded_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Staff user recording/entering reading on website (`NOT NULL` if `TRAINER_RECORDED`). |
| `trainer_observations` | `TEXT` | — | `NULL` | `NULL` | Optional non-diagnostic observation tied to this reading. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 46: `user_sessions` *(PROPOSED — Staff Refresh Token Family Store)*
- **Purpose**: Supports unified Owner/Trainer authentication (`05_Backend_Architecture.md` §8.1) with hashed refresh tokens, token rotation, reuse detection, and immediate revocation upon trainer deactivation (`FR-AUTH-005`). **Strictly `OWNER`/`TRAINER` only — zero gym member sessions.**
- **Relationships**: N:1 to `users(id)`.

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Session token row ID. |
| `user_id` | `UUID` | FK → `users(id)` | `NOT NULL` | — | Authenticated `OWNER` or `TRAINER`. |
| `token_family_id` | `UUID` | — | `NOT NULL` | — | Refresh rotation family identifier (revoked globally on reuse detection). |
| `refresh_token_hash` | `VARCHAR(128)` | `UNIQUE` | `NOT NULL` | — | SHA-256/HMAC hash of HTTP-only refresh cookie (raw token never stored). |
| `expires_at` | `TIMESTAMPTZ` | — | `NOT NULL` | — | Session expiration timestamp (`7 days` `PROPOSED`). |
| `revoked_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Set on logout, rotation, reuse detection, or trainer deactivation. |
| `revoke_reason` | `VARCHAR(40)` | — | `NULL` | `NULL` | `LOGOUT`, `ROTATED`, `REUSE_DETECTED`, `USER_DEACTIVATED`. |
| `user_agent` | `VARCHAR(255)` | — | `NULL` | `NULL` | Staff client metadata for security audit. |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Creation timestamp. |

#### Table 47: `member_whatsapp_recipient_authorizations` *(PROPOSED — Shared Number Safeguard, Pending Owner Approval)*
- **Purpose**: Records **explicit per-member recipient authorisation** whenever shared WhatsApp numbers are enabled (`gym_settings.allow_shared_whatsapp_numbers = TRUE`). Prevents personalised workouts, diet plans, health information, monthly progress photos, and PDF reports from ever being sent to a shared WhatsApp number unless the specific member has explicitly authorised that recipient arrangement, and blocks all personalised sends when the recipient is ambiguous. *(Not yet implemented; proposed for the future outbound WhatsApp module.)*
- **Relationships**: N:1 to `members(id)` and `users(id)` (`confirmed_by_user_id`).

| Column Name | PostgreSQL Data Type | Key / Constraint | Nullability | Default Value | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | PK | `NOT NULL` | `gen_random_uuid()` | Authorisation ID. |
| `member_id` | `UUID` | FK → `members(id)` | `NOT NULL` | — | Authorising member. |
| `shared_e164` | `VARCHAR(20)` | — | `NOT NULL` | — | Exact shared E.164 WhatsApp number covered by this authorisation. |
| `recipient_label` | `VARCHAR(120)` | — | `NOT NULL` | — | Authorised shared phone holder/household descriptor. |
| `allow_workout_and_diet` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Explicit per-member permission to receive workout & diet dispatches on this shared number. |
| `allow_progress_photos_and_reports` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Explicit per-member permission for private progress photo reminders & monthly PDF reports on this shared number. |
| `allow_health_notifications` | `BOOLEAN` | — | `NOT NULL` | `FALSE` | Explicit per-member permission for health-related notifications on this shared number. |
| `is_active` | `BOOLEAN` | — | `NOT NULL` | `TRUE` | Active/revoked flag (`UNIQUE PARTIAL INDEX (member_id, shared_e164) WHERE is_active = TRUE`). |
| `confirmation_source` | `VARCHAR(40)` | `CHECK (confirmation_source IN ('TRAINER_VERIFIED_CONSENT', 'WHATSAPP_PIN_VERIFIED'))` | `NOT NULL` | — | How per-member shared-recipient authorisation was verified. |
| `confirmed_by_user_id` | `UUID` | FK → `users(id)` | `NULL` | `NULL` | Owner/Trainer witnessing shared-number consent. |
| `confirmed_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Timestamp authorised. |
| `revoked_at` | `TIMESTAMPTZ` | — | `NULL` | `NULL` | Timestamp revoked (`is_active = FALSE`). |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL` | `NOW()` | Immutable audit timestamp. |

---

### 5.13 External (Non-PostgreSQL) Backup-Independent Deletion Reconciliation Ledger

Because restoring an older PostgreSQL backup snapshot can roll back PostgreSQL's own `deletion_audit_logs` table, **backup restore reconciliation cannot rely solely on PostgreSQL tables inside the restored backup**.

- **Storage Location**: Stored **independently outside the primary PostgreSQL database and its backup stream** (e.g., an encrypted, append-only private object-storage vault or isolated reconciliation micro-store with separate IAM/break-glass credentials).
- **Schema / Record Structure (Pseudonymous — Zero Direct PII)**:

| Field | Type | Purpose & Constraints |
|---|---|---|
| `ledger_entry_id` | `UUID` | Unique append-only entry identifier. |
| `deleted_member_uuid` | `UUID` | **Pseudonymous identifier** (not anonymous); zero names, phone numbers, DOB, emails, health data, or storage object keys. |
| `deletion_job_id` | `UUID` | Linked logical `deletion_jobs.id`. |
| `lifecycle_event` | `ENUM ('PURGE_INTENT', 'PURGE_COMMITTED')` | `PURGE_INTENT` written before any destructive delete starts; PostgreSQL purge records `DB_PURGE_COMMITTED` inside `deletion_audit_logs`; External Ledger `PURGE_COMMITTED` written only after storage + PostgreSQL purges succeed. **`PURGE_INTENT` is never treated as completed deletion.** |
| `occurred_at` | `TIMESTAMPTZ` | Timestamp of `PURGE_INTENT` or `PURGE_COMMITTED`. |
| `ttl_expires_at` | `TIMESTAMPTZ` | Explicit finite expiration set operationally to **at least `max_backup_retention_days + reconciliation_safety_margin_days`** (`retention_policies`, `PC-032`, `PENDING APPROVAL`); entries auto-expire only after all older snapshots capable of resurrecting the member have rolled off. **Never assume the proposed 90-day member archive window is a sufficient ledger TTL without confirming backup retention.** |

- **Access Control & Failure Recovery**:
  - Accessible strictly to automated restore-reconciliation tooling and Owner break-glass credentials (encrypted at rest, audited reads).
  - If failure occurs between `PURGE_INTENT` and `PURGE_COMMITTED` (`STORAGE`, `DATABASE`, or `RECONCILIATION_LEDGER` — including when PostgreSQL commits `DB_PURGE_COMMITTED` and deletes the `members` row, but the subsequent External Ledger `PURGE_COMMITTED` write fails), `deletion_jobs` survives member-row deletion (because `deletion_jobs.member_id` has no FK), records `FAILED` with `last_error_step`, preserves `storage_purged_at` / `db_purged_at`, and safely retries only the remaining phase. During disaster-recovery restore, any `PURGE_INTENT` without `PURGE_COMMITTED` blocks automatic reactivation and triggers verified completion rather than resurrecting half-deleted records.

---

## 6. Relationships & Database Integrity Requirements

### 6.1 Relationship Explanations

1. **Staff Hierarchy (`users` ↔ `trainers` ↔ `members`)**: `users` strictly isolates website authentication to `OWNER` and `TRAINER` (zero member login tables). `trainers` stores role-specific capabilities. `members.assigned_trainer_id` references `trainers(user_id)` and enables immediate enforcement of `PC-003` once confirmed.
2. **Template-to-Assignment Cloning & Plan Versioning (`workout_templates` → `member_workout_assignments`; `diet_templates` → `member_diet_assignments`)**: When a trainer assigns a template, the backend deep-copies template days/exercises into `member_workout_days`/`member_workout_exercises` (and `diet_template_meals` into `member_diet_meals`), retaining `source_template_id` solely for lineage. Editing a member's plan never writes back to template tables, and new versions increment `version_number` (`UNIQUE (member_id, version_number)`).
3. **Versioned Plan & Workout Slot Integrity (`member_workout_assignments` → `workout_sessions` → `workout_set_logs`)**: Every logged workout session points to the exact `assignment_id` and `member_workout_day_id` active on that date, guaranteeing historical workout reports remain accurate even after a member changes fitness goals or upgrades plans.
4. **WhatsApp-to-Domain Linkage, Per-Entry Deduplication, Separated Statuses & Shared-Number Privacy**:
   - Inbound `whatsapp_webhook_events` stores **one row per logical message (`MSG:<wamid>`) or status callback (`STATUS:<wamid>:<recipient>:<status>:<timestamp>`)** even inside multi-entry Meta HTTP requests, preventing `SENT`, `DELIVERED`, and `READ` updates from suppressing one another while ensuring idempotent retry handling and aligned 7-state `processing_status`.
   - `whatsapp_messages` separates outbound `delivery_status` (`QUEUED`, `SENT`, `DELIVERED`, `READ`, `FAILED`) and lifecycle timestamps from `inbound_processing_status` (`RECEIVED`, `PROCESSED`, `NEEDS_CLARIFICATION`, `IGNORED`, `FAILED`).
   - `whatsapp_conversation_states` tracks `sender_e164` even before `member_id` is resolved (`MEMBER_DISAMBIGUATION`).
   - When `allow_shared_whatsapp_numbers = TRUE`, multiple member profiles may share `members.whatsapp_number_e164` (enforced by migration `20261226T1621_allow_shared_member_whatsapp_numbers`); `member_whatsapp_recipient_authorizations` (`Table 47`, `PROPOSED` / not yet implemented) is intended for future outbound WhatsApp recipient privacy checks so ambiguous recipients never receive personalised data.
   - Resolved `whatsapp_messages` link via foreign keys directly to `leave_requests.whatsapp_message_id`, `workout_set_logs.whatsapp_message_id`, `weight_logs.whatsapp_message_id`, and `whatsapp_media` → `progress_photos.whatsapp_media_id` (`1:0..1` cardinality), giving trainers full auditability on the private website.
5. **WhatsApp Consent Lookup**: `member_consents` is an append-only historical ledger; every outbound WhatsApp check retrieves the single latest `(member_id, 'WHATSAPP_MESSAGING')` row ordered by `(created_at DESC, id DESC)` first—without filtering for `is_granted = TRUE` beforehand—and then evaluates `is_granted = TRUE AND revoked_at IS NULL`.
6. **Subscription Lifecycle & Deletion Reconciliation (`retention_policies` → `members` → `deletion_jobs` / `legal_retention_holds` → `deletion_audit_logs` & External Ledger)**:
   - Only `ARCHIVED` (formally discontinued/expired) members may enter the deletion countdown; `INACTIVE` (temporary pause) members are excluded.
   - `deletion_jobs.member_id` is intentionally a **logical UUID without a foreign key**, allowing `deletion_jobs` to survive physical deletion of the `members` row and complete or retry the External Ledger `PURGE_COMMITTED` write safely.
   - `deletion_audit_logs` holds internal PostgreSQL `DB_PURGE_COMMITTED` confirmation (`deletion_job_id FK`), `audit_logs` scrubs `subject_member_id` PII on purge, and the External Deletion Reconciliation Ledger (`Section 5.13`) holds backup-independent `PURGE_INTENT`/`PURGE_COMMITTED` tombstones.

### 6.2 Database Integrity Constraints & Transactional Validation Rules

| Domain Rule | PostgreSQL / Schema Enforcement | Transactional Application Validation (`Prisma $transaction`) |
|---|---|---|
| **1. Singleton `gym_settings` row** | `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `singleton_key BOOLEAN UNIQUE NOT NULL DEFAULT TRUE`, and `CHECK (singleton_key = TRUE)` guarantee at most one configuration row. | Settings mutations upsert/update row `singleton_key = TRUE` inside an audited transaction. |
| **2. Trainer-role validation on member assignment** | `members.assigned_trainer_id` references `trainers(user_id)` (`ON DELETE RESTRICT`), preventing non-trainer rows from being linked at the schema level. | Verify referenced `users.role = 'TRAINER'` and `users.is_active = TRUE` before assigning or reassigning a member. |
| **3. At most one current `member_goals` record per member** | `UNIQUE PARTIAL INDEX (member_id) WHERE is_current = TRUE` blocks concurrent creation of two active goal records. | Goal changes mark the prior `is_current = TRUE` row `FALSE` (`ended_at = NOW()`) before inserting the new current goal. |
| **4. Sync between `members.active_fitness_goal` and `member_goals`** | `goal_type` shares a single canonical enum (`MUSCLE_GAIN`, `FAT_LOSS`, `WEIGHT_GAIN`). | Every goal update atomically updates `members.active_fitness_goal` and closes/creates `member_goals` in one `$transaction`; periodic consistency checks validate parity. |
| **5. Unique member plan version numbers** | `UNIQUE (member_id, version_number)` on both `member_workout_assignments` and `member_diet_assignments`, plus `UNIQUE PARTIAL INDEX (member_id) WHERE status = 'ACTIVE'`. | Plan assignment reads `MAX(version_number) + 1`, sets prior `ACTIVE` plan to `SUPERSEDED` (without touching `TEMPLATE_*`), and inserts the new `ACTIVE` row atomically. |
| **6. Workout session / assignment / day / slot consistency** | Foreign keys bind `workout_sessions.assignment_id` → `member_workout_assignments(id)` and `member_workout_day_id` → `member_workout_days(id)`, and `workout_set_logs.member_workout_exercise_id` → `member_workout_exercises(id)`. | Before creating/updating `workout_sessions` or `workout_set_logs`, validate in-transaction that `member_workout_day.assignment_id = session.assignment_id`, both belong to `session.member_id`, and each exercise slot belongs to `session.member_workout_day_id`. |
| **7. Progress-photo / `whatsapp_media` cardinality & retake versioning** | `UNIQUE PARTIAL INDEX (whatsapp_media_id) WHERE whatsapp_media_id IS NOT NULL` enforces `1:0..1` linkage; `UNIQUE (member_id, photo_month, photo_type, version_number)` + `UNIQUE PARTIAL INDEX (member_id, photo_month, photo_type) WHERE is_primary_for_month = TRUE` prevent overwrites. | When a member retakes a monthly photo or a trainer reclassifies `photo_type`, increment `version_number` and toggle `is_primary_for_month` atomically while preserving earlier storage objects. |
| **8. Leave-request overlaps & attendance-to-leave consistency** | `leave_requests` `CHECK (end_date >= start_date)` and PostgreSQL `EXCLUDE USING GIST` (or transactional lock) preventing overlapping `PENDING`/`APPROVED` leave dates per `member_id`; `attendance` `UNIQUE (member_id, attendance_date)`. | Approving a leave request atomically marks covered non-rest scheduled days in `attendance` as `APPROVED_LEAVE` (`leave_request_id FK`), never overwriting `PLANNED_REST` as `ABSENT`. |
| **9. Source-dependent provenance fields (`weight_logs`, `workout_set_logs`, `member_health_readings`)** | Table `CHECK` constraints enforce: if `entry_source = 'MEMBER_WHATSAPP'`, `whatsapp_message_id IS NOT NULL` and `entered_by_user_id IS NULL`; if trainer-entered, `entered_by_user_id IS NOT NULL` (and `is_trainer_verified = TRUE` where applicable). | Inbound WhatsApp handlers and trainer forms populate the exact provenance keys atomically and reject mixed/incomplete source metadata via Zod + Prisma transactions. |
| **10. Health reading units & `OTHER` measurement label** | `CHECK` constraints enforce `custom_type_label IS NOT NULL` iff `measurement_type = 'OTHER'` (or allowed non-empty label for `OTHER`), `unit IS NOT NULL` with allowed units per measurement type, and `primary_value > 0`. | Application validation enforces type-specific physiological units (e.g., `mmHg` with optional `secondary_value` diastolic for `BLOOD_PRESSURE`, `mg/dL` for `BLOOD_GLUCOSE`, `%` for `HBA1C`). |
| **11. Owner-controlled shared WhatsApp number policy** | Migration `20261226T1621_allow_shared_member_whatsapp_numbers` replaces `members_whatsapp_number_e164_key` with non-unique `members_whatsapp_number_e164_idx` and enforces policy via triggers `trg_members_enforce_whatsapp_number_policy` and `trg_gym_settings_prevent_shared_whatsapp_disable`, synchronised with `pg_catalog.pg_advisory_xact_lock(741852963::bigint)`. | `members.service.js` checks `GymSettings.allowSharedWhatsappNumbers` inside `db.transaction(...)` and maps duplicate violations (`members_whatsapp_number_e164_policy`) to HTTP `409 MEMBER_CONFLICT`. |

### 6.3 Shared WhatsApp Number Policy Enforcement (`20261226T1621_allow_shared_member_whatsapp_numbers`)

Migration `20261226T1621_allow_shared_member_whatsapp_numbers` implements database-level policy enforcement so member WhatsApp number uniqueness is dynamically governed by `gym_settings.allow_shared_whatsapp_numbers` regardless of whether writes originate from the Express API or direct SQL:

1. **Index Conversion (`members.whatsapp_number_e164`)**:
   - Drops unique constraint `members_whatsapp_number_e164_key`.
   - Creates non-unique B-tree index `members_whatsapp_number_e164_idx` on `public.members (whatsapp_number_e164)`.
2. **Member Write Policy Trigger (`trg_members_enforce_whatsapp_number_policy` → `public.enforce_member_whatsapp_number_policy()`)**:
   - **Execution Timing**: `BEFORE INSERT OR UPDATE OF whatsapp_number_e164 ON public.members FOR EACH ROW`.
   - **Lock & Policy Read**: Acquires transaction-level advisory lock `pg_catalog.pg_advisory_xact_lock(741852963::bigint)`, then reads `allow_shared_whatsapp_numbers` from `public.gym_settings WHERE singleton_key = TRUE` (raises `check_violation` if the singleton row is missing).
   - **Duplicate Check**: When `allow_shared_whatsapp_numbers IS DISTINCT FROM TRUE`, checks `EXISTS (SELECT 1 FROM public.members m WHERE m.whatsapp_number_e164 = NEW.whatsapp_number_e164 AND m.id IS DISTINCT FROM NEW.id)`. If a match exists, raises `unique_violation` with `CONSTRAINT = 'members_whatsapp_number_e164_policy'` (mapped to HTTP `409 MEMBER_CONFLICT` by `members.service.js`).
3. **Settings Disable Guard Trigger (`trg_gym_settings_prevent_shared_whatsapp_disable` → `public.prevent_disabling_shared_member_whatsapp_numbers()`)**:
   - **Execution Timing**: `BEFORE UPDATE OF allow_shared_whatsapp_numbers ON public.gym_settings FOR EACH ROW`.
   - **Lock & Duplicate Check**: Acquires the same transaction-level advisory lock `pg_catalog.pg_advisory_xact_lock(741852963::bigint)`. When `NEW.allow_shared_whatsapp_numbers IS DISTINCT FROM TRUE`, runs `SELECT m.whatsapp_number_e164 FROM public.members m GROUP BY m.whatsapp_number_e164 HAVING COUNT(*) > 1 LIMIT 1`; if any duplicate number exists, raises `check_violation` with `CONSTRAINT = 'members_whatsapp_number_e164_policy'`, blocking disabling shared numbers until duplicates are resolved.
4. **Concurrent Race Prevention**: Because both trigger functions acquire the identical `pg_advisory_xact_lock(741852963::bigint)` for the duration of their transaction, concurrent member registrations/updates and `gym_settings.allow_shared_whatsapp_numbers` updates serialize cleanly and cannot race past each other's validation.

---

## 7. Indexing Recommendations (`PROPOSED`)

| Table | Recommended Index | Purpose |
|---|---|---|
| `gym_settings` | `UNIQUE (singleton_key)` + `CHECK (singleton_key = TRUE)` (`id UUID PRIMARY KEY`) | Enforces single global configuration row (`FR-SET-001`). |
| `user_sessions` | `INDEX (user_id, revoked_at)` & `INDEX (token_family_id)` | Fast session revocation on trainer deactivation & refresh reuse detection. |
| `members` | `INDEX (whatsapp_number_e164)` (`members_whatsapp_number_e164_idx`, non-unique) | Fast lookup on `whatsapp_number_e164` while allowing shared numbers when `gym_settings.allow_shared_whatsapp_numbers = TRUE` (`20261226T1621_allow_shared_member_whatsapp_numbers`). |
| `members` | `INDEX (membership_status, assigned_trainer_id)` | Fast active vs. paused vs. archived member filtering & fail-closed `PC-003`/`PC-030` trainer scoping. |
| `members` | `PARTIAL INDEX (deletion_scheduled_at) WHERE membership_status = 'ARCHIVED'` | Fast daily BullMQ scans strictly for `ARCHIVED` deletion-eligible members (excludes `ACTIVE` and paused `INACTIVE` members). |
| `members` | `GIN / trigram INDEX on full_name` | Responsive member search on website dashboard. |
| `member_goals` | `UNIQUE PARTIAL INDEX (member_id) WHERE is_current = TRUE` | Enforces at most one active fitness goal record per member. |
| `member_consents` | `INDEX (member_id, consent_type, created_at DESC, id DESC)` | Instant lookup of the single latest WhatsApp consent row (`ORDER BY created_at DESC, id DESC LIMIT 1`) before every dispatch. |
| `member_health_readings` | `INDEX (member_id, measurement_type, recorded_at DESC)` | Fast chronological comparisons of diabetes/BP readings (`Section 5.12`). |
| `member_whatsapp_recipient_authorizations` | `UNIQUE PARTIAL INDEX (whatsapp_number_e164, member_id) WHERE is_active = TRUE` & `INDEX (member_id, is_active)` | Fast per-member privacy verification before outbound dispatch on shared WhatsApp numbers (`PC-019`). |
| `member_workout_assignments` | `UNIQUE PARTIAL INDEX (member_id) WHERE status = 'ACTIVE'` & `UNIQUE (member_id, version_number)` | Guarantees at most one active workout plan and monotonic version history per member. |
| `member_diet_assignments` | `UNIQUE PARTIAL INDEX (member_id) WHERE status = 'ACTIVE'` & `UNIQUE (member_id, version_number)` | Guarantees at most one active diet plan and monotonic version history per member. |
| `attendance` | `UNIQUE (member_id, attendance_date)` & `INDEX (attendance_date, status)` | Fast daily register & monthly attendance aggregations. |
| `leave_requests` | `INDEX (status, created_at)` & `INDEX (member_id, start_date, end_date)` | Fast trainer pending holiday queue & overlapping leave checks. |
| `workout_sessions` | `INDEX (member_id, session_date DESC)` | Fast monthly completion summaries and trainer review feeds. |
| `strength_history` | `INDEX (member_id, exercise_id, recorded_date ASC)` | Instant exercise progression charts (`FR-STR-001`). |
| `weight_logs` | `INDEX (member_id, recorded_at DESC)` | Fast weight history charts and latest weight lookup for calorie estimation. |
| `progress_photos` | `UNIQUE (member_id, photo_month, photo_type, version_number)`, `UNIQUE PARTIAL INDEX (member_id, photo_month, photo_type) WHERE is_primary_for_month = TRUE` & `INDEX (review_status, uploaded_at)` | Preserves monthly retakes without overwriting history, enforces single primary month view, and speeds up pending WhatsApp photo review. |
| `whatsapp_webhook_events` | `UNIQUE (meta_event_key)`, `INDEX (processing_status, queued_at)` & `INDEX (payload_expires_at)` | Enforces per-entry dedup, drives `wa-webhook-recovery` stuck-event sweeper & supports minimised payload expiry redaction. |
| `whatsapp_conversation_states` | `UNIQUE (sender_e164)` & `UNIQUE PARTIAL INDEX (member_id) WHERE member_id IS NOT NULL` | Supports both pre-identification shared-number disambiguation and resolved member flows. |
| `whatsapp_messages` | `INDEX (member_id, occurred_at DESC)`, `INDEX (direction, delivery_status, occurred_at DESC)`, `INDEX (inbound_processing_status, occurred_at DESC)` & `INDEX (pii_retention_expires_at)` | Fast conversation history, outbound delivery/retry queue, inbound clarification queue & content-redaction sweeps. |
| `deletion_jobs` | `UNIQUE PARTIAL INDEX (member_id) WHERE status IN ('PENDING', 'PROCESSING')` | Prevents duplicate concurrent scheduled deletion jobs for the same member (`FR-RET-005`) while surviving member-row deletion. |
| `legal_retention_holds` | `INDEX (member_id, is_active)` | Instant pre-flight legal hold check prior to permanent deletion (`PC-031`). |
| `deletion_audit_logs` | `UNIQUE (deleted_member_uuid)`, `UNIQUE (deletion_job_id)` & `INDEX (retention_expires_at)` | Internal `DB_PURGE_COMMITTED` confirmation & finite internal log cleanup. |
| `audit_logs` | `INDEX (entity_type, entity_id, created_at DESC)`, `INDEX (subject_member_id)` & `INDEX (retention_expires_at)` | Fast Owner audit inspection, targeted member PII scrubbing on deletion, and finite audit retention. |

---

## 8. Data Retention, Automatic Deletion & Backup Reconciliation (`FR-RET-001`–`007`)

- **Explicit 4-State Subscription & Deletion Lifecycle Separation**:
  - **`ACTIVE`**: Current paid/active membership; full training and WhatsApp workflows enabled (`deletion_status = 'NOT_SCHEDULED'`).
  - **`INACTIVE`**: Temporary pause/freeze only (if pause policy is supported); automated daily workout/diet messages stop, **not deletion-eligible**, and `deletion_status` remains `'NOT_SCHEDULED'`.
  - **`ARCHIVED`**: Formally discontinued or expired membership entering the Owner-approved retention window (`PROPOSED`: **90 days** — **`PENDING APPROVAL` `PC-025`**; NOT a legal mandate). Daily workout/diet automation halts, records move out of active trainer lists into restricted archive view (`deletion_status = 'PENDING'`), and all prior goals, workouts, diets, weights, measurements, health readings, photos, and PDF reports remain intact. Returning members reactivated before purge retain 100% of their history (`FR-RET-004`).
  - **`DELETED`**: Terminal post-deletion state **represented exclusively on surviving deletion records** (`deletion_jobs.status = 'COMPLETED'`, `deletion_audit_logs` event `DB_PURGE_COMMITTED`, and External Ledger event `PURGE_COMMITTED`), **not** as durable columns on a physically deleted `members` row. No permanent deletion job may run unless the active policy carries `retention_policies.approval_status = 'APPROVED'`.
  - Similarly, deactivating a trainer (`users.is_active = FALSE`) revokes `user_sessions` while preserving staff authorship/audit references (`FR-AUTH-005`).
- **No Uncontrolled `ON DELETE CASCADE` Across Shared Tables**:
  - Core shared tables (`exercises`, `exercise_media`, `workout_templates`, `diet_templates`, `users`) **never** cascade-delete from member purges.
  - Member child tables use `ON DELETE RESTRICT` / `NO ACTION` by default (with `deletion_jobs.member_id` intentionally carrying **no foreign key** so the job record outlives the member row), ensuring ad-hoc bugs cannot drop member history or wipe out deletion tracking prematurely. The authorised Redis + BullMQ deletion worker executes the **manifest-first saga**: (1) `PURGE_INTENT` on External Reconciliation Ledger (`Section 5.13`), (2) idempotent cloud object deletion (`WF-051`), (3) **explicit ordered PostgreSQL transaction** (`WF-050`, deleting member-owned rows, inserting `DB_PURGE_COMMITTED` into `deletion_audit_logs`, and scrubbing `subject_member_id` PII in `audit_logs`), and (4) `PURGE_COMMITTED` on External Reconciliation Ledger after confirming zero active `legal_retention_holds` (`EXCEPTION`).
- **Independent Webhook Payload vs. Message Content & Audit Log PII Redaction**:
  - `whatsapp_webhook_events.payload_expires_at` purges temporary raw webhook payloads (`PROPOSED`: 30 days — `PENDING APPROVAL`), **which does NOT automatically remove content in `whatsapp_messages`**.
  - Instead, `whatsapp_messages` enforces its own retention rules (`message_content_retention_days` and `unknown_sender_retention_days`, both `PENDING APPROVAL`): once `pii_retention_expires_at` passes, a background redaction sweep clears `content_summary`, `error_message` (if PII-bearing), and `sender_phone_e164` on expired unknown-sender logs (`member_id IS NULL`), sets `content_redacted_at = NOW()`, and **preserves structured operational domain records** (`attendance`, `leave_requests`, `workout_set_logs`, `weight_logs`, `progress_photos` during active/archive lifecycles, plus de-identified delivery counts).
  - `audit_logs` never stores passwords/tokens or raw clinical health notes; on permanent member deletion, `old_values`/`new_values` for matching `subject_member_id` rows are scrubbed (`pii_scrubbed_at = NOW()`), and minimal rows obey a finite `retention_expires_at`.
- **Private Cloud Object Storage & Ephemeral Queue Scrubbing**:
  - Permanent deletion removes member objects under `progress-photos/{member_id}/`, `monthly-reports/{member_id}/`, and `whatsapp-inbound-media/{member_id}/` while strictly preserving shared `exercise-media/` assets (`FR-RET-003`).
  - `deletion_jobs.storage_manifest_json`, Redis caches, and BullMQ payloads are scrubbed upon completion so no stray member PII remains outside finite backup snapshots.
- **Database Backup Retention & Backup-Independent Post-Restore Reconciliation (`NFR-REL-001`, `WF-055`)**:
  - Automated daily encrypted PostgreSQL `pg_dump`/snapshot backups and object storage backups obey a finite defined retention window (`PENDING APPROVAL` `PC-032`).
  - Because an older PostgreSQL backup snapshot does not contain newer `deletion_audit_logs` rows created after that snapshot, disaster-recovery restoration reads the **independently stored External Deletion Reconciliation Ledger (`Section 5.13`)** (`PURGE_COMMITTED` and unresolved `PURGE_INTENT` tombstones) **before** enabling web traffic or BullMQ outbound WhatsApp queues, purging any resurrected deleted member records cleanly.
  - Because pseudonymous UUIDs remain personal data, External Ledger entries carry `ttl_expires_at >= max_backup_retention_days + reconciliation_safety_margin_days` (`PC-032`, `PENDING APPROVAL`) rather than an arbitrary 90-day assumption.
- **External WhatsApp Service Limitation & Architecture Alignment**:
  - Purging PostgreSQL and object storage deletes **this application's stored copies** only; it cannot remove messages/media already delivered to a member's personal WhatsApp client or retained independently by Meta.
  - This schema and lifecycle design aligns with `05_Backend_Architecture.md` (`v1.5`).

---

## 9. Shared WhatsApp Number Verification & Limitations (`20261226T1621_allow_shared_member_whatsapp_numbers`)

### 9.1 Verified Test Results

The following database and API checks were verified against migration `20261226T1621_allow_shared_member_whatsapp_numbers`:

1. Duplicate rejected when sharing disabled: **PASSED**.
2. Duplicate accepted directly by PostgreSQL when enabled: **PASSED** *(transaction rolled back)*.
3. Disabling sharing while duplicates exist: **REJECTED CORRECTLY**.
4. Owner `PATCH` enables sharing: **PASSED**.
5. Owner `GET` confirms enabled setting: **PASSED**.
6. Owner `PATCH` disables sharing: **PASSED**.
7. Owner `GET` confirms disabled setting: **PASSED**.
8. API duplicate registration while disabled: **HTTP `409` `MEMBER_CONFLICT`**.
9. API registration with duplicate number while enabled: **Duplicate check passed; registration subsequently returned HTTP `404` `TRAINER_NOT_FOUND` because an intentionally invalid Trainer ID was supplied**.
10. Final database integrity: **1 member, 1 unique WhatsApp number**.

> **Scope Note**: Neither a complete end-to-end successful duplicate-member API registration (with a valid Trainer ID) nor a concurrent stress test has been performed.

### 9.2 Architectural Limitations & Unimplemented Scope

- **No Profile or Data Merging**: Sharing a phone number does **not** merge member profiles, subscriptions, fitness goals, health records, consents, or any member-owned data.
- **Future Inbound Identification (`NOT YET IMPLEMENTED`)**: Multiple profiles sharing one WhatsApp number will eventually require inbound WhatsApp identification using **Member Code + PIN**; inbound WhatsApp identity disambiguation and PIN verification are **not** yet implemented in the repository.
- **No Member Website Accounts (`CONFIRMED`)**: Gym members must never receive website accounts, logins, or dashboards; their interactions remain exclusively through WhatsApp.
