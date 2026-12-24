# 03. User Workflows — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | User Workflows — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-WFL-003 |
| **Version** | 1.2 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Reference Documents** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md), [02_Features.md](file:///d:/gym_management_system/Gym_Project_Documentation/02_Features.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial 34-workflow specification and Mermaid process diagrams aligned with SRS and Feature Catalogue. |
| 1.1 | 2026-12-23 | Project Team (BA/PM) | Architecture correction: removed all member website login/personal-page workflows; updated all member interactions to two-way WhatsApp flows and expanded incoming message/photo validation workflows (`WF-001`–`WF-039`). |
| 1.2 | 2026-12-23 | Project Team (BA/PM) | Added Member Subscription Lifecycle, Data Retention, Reactivation, Automatic Permanent Deletion, Failed Deletion Retry, Legal Retention Exception, Backup Reconciliation, and Optional Advance Deletion Notification (`PENDING APPROVAL`) workflows (`WF-040`–`WF-056`) and 4 Mermaid flowcharts (`2.8`–`2.11`). |

---

## 2. Key Process Flowcharts (Mermaid Diagrams)

### 2.1 New Member Onboarding Flow (`WF-003`, `WF-011`)

```mermaid
flowchart TD
    A["Owner or Trainer Logs In to Private Management Website"] --> B["Enter Personal Details, Verified WhatsApp Number, Goal, Level, Food Preference & Health Info"]
    B --> C["Record Initial Weight, Measurements, Initial Photos & WhatsApp Consent"]
    C --> D{"Validation & Duplicate Mobile Check Passed?"}
    D -- "No" --> E["Display Field Validation or Duplicate Warning on Website"]
    E --> B
    D -- "Yes" --> F["Create Member Profile and Baseline Historical Records (No Website Login Created)"]
    F --> G{"Is Member a Beginner?"}
    G -- "Yes" --> H["Assign 15-Day Beginner Programme"]
    G -- "No" --> I["Assign Goal-Based Workout Template & Diet Plan"]
    H --> J["Enable Two-Way WhatsApp Messaging for Consented Member"]
    I --> J
```

### 2.2 Workout Assignment and Customisation Flow (`WF-006`, `WF-007`)

```mermaid
flowchart TD
    A["Trainer Selects Member Profile on Private Website"] --> B{"Assignment Method"}
    B -- "From Goal Template" --> C["Filter Templates by Fitness Goal and Level"]
    C --> D["Clone Selected Common Template into Member-Specific Plan"]
    B -- "Create Custom Plan" --> E["Build New Day-Wise Plan Using Exercise Library"]
    D --> F{"Customisation Needed?"}
    F -- "Yes" --> G["Add, Remove, Replace Exercises or Adjust Sets, Reps, Weight, Days"]
    F -- "No" --> H["Confirm Effective Start Date"]
    G --> H
    E --> H
    H --> I["Archive Any Previous Active Workout Plan Version in History"]
    I --> J["Save New Active Member Plan without Modifying Common Templates"]
    J --> K["Send Updated Workout Plan to Member via WhatsApp"]
```

### 2.3 Member Holiday Request and Schedule Adjustment Flow (`WF-014`–`WF-018`)

```mermaid
flowchart TD
    A["Member Sends Holiday Request via WhatsApp"] --> B["System Identifies Registered Member by WhatsApp Number"]
    B --> C{"Holiday Date Provided & Valid?"}
    C -- "Missing or Unclear" --> D["System Asks Member for Date or Confirmation via WhatsApp"]
    D --> A
    C -- "Yes" --> E["Save Holiday Request as Pending and Alert Trainer Website Queue"]
    E --> F["Trainer Reviews Holiday Request on Private Website"]
    F --> G{"Approve Holiday?"}
    G -- "Rejected" --> H["Update Request to Rejected & Send WhatsApp Rejection Notice"]
    G -- "Approved" --> I["Mark Date(s) as Approved Leave in Attendance"]
    I --> J["System Detects Missed Workouts and Suggests Schedule Adjustment"]
    J --> K["Trainer Reviews, Edits if Needed, and Approves Adjusted Schedule on Website"]
    K --> L["Send Updated Workout Schedule to Member via WhatsApp"]
```

### 2.4 Daily Workout Delivery & WhatsApp Completion Flow (`WF-019`–`WF-023`, `WF-026`, `WF-037`, `WF-038`)

```mermaid
flowchart TD
    A["System Sends Daily Assigned Workout & Exercise Media/Links via WhatsApp"] --> B["Member Performs Exercises and Replies via WhatsApp"]
    B --> C["System Identifies Registered Member & Validates Reply"]
    C --> D{"Valid Set, Rep, Weight or Status Input?"}
    D -- "Incomplete or Invalid" --> E["Send WhatsApp Clarification Prompt; Do Not Save Bad Data"]
    E --> B
    D -- "Valid" --> F["Save Completed/Skipped Sets, Actual Weight, Reps & Duration"]
    F --> G["Update Exercise Performance History & Compute Completion Percentage"]
    G --> H["Calculate Estimated Calories Burned (Labelled as Estimate)"]
    H --> I["Send WhatsApp Confirmation & Display Submission on Trainer Website"]
```

### 2.5 Strength Progression Suggestion and Trainer Approval Flow (`WF-023`, `WF-024`, `WF-025`)

```mermaid
flowchart TD
    A["Member WhatsApp Workout Logs Saved"] --> B["System Appends Actual Weight and Reps to Exercise History"]
    B --> C["Progression Analyser Evaluates History, Completed Sets, Level, Attendance & Recovery"]
    C --> D{"Progression Criteria Met?"}
    D -- "No" --> E["Keep Current Assigned Targets Unchanged"]
    D -- "Yes" --> F["Generate Pending Progression Suggestion (Weight, Reps, Sets, or Difficulty)"]
    F --> G["Trainer Reviews Suggestion and Supporting History on Private Website"]
    G --> H{"Trainer Decision"}
    H -- "Reject" --> I["Mark Suggestion Rejected; Plan Remains Unchanged"]
    H -- "Approve or Modify & Approve" --> J["Archive Prior Plan Version and Apply Approved Targets to Member Plan"]
    J --> K["Notify Member of Updated Workout Targets via WhatsApp"]
```

### 2.6 Monthly Progress Analysis and WhatsApp PDF Delivery Flow (`WF-028`–`WF-035`)

```mermaid
flowchart TD
    A["Member Sends Monthly Photos via WhatsApp (or Trainer Uploads on Website)"] --> B["System Identifies Member & Classifies Front, Side, Back (Asks if Unclear)"]
    B --> C["Trainer Reviews/Reclassifies Photos & Enters Body Measurements on Website"]
    C --> D["System Compiles Monthly Analysis (Attendance, Completion, Strength, Body, Calories, Consistency)"]
    D --> E["System Generates Factual Draft Observations without Unsupported Medical Claims"]
    E --> F["Trainer Reviews Data, Edits Remarks & Approves Monthly Report on Website"]
    F --> G["Generate 12-Section Monthly PDF Report"]
    G --> H["Send Approved PDF Directly to Member as WhatsApp Document/Protected Attachment"]
    H --> I["Log Delivery Status in Two-Way WhatsApp Message History"]
```

### 2.7 Two-Way WhatsApp Automation & Failure Handling Flow (`WF-036`–`WF-039`)

```mermaid
flowchart TD
    A["Scheduled Outbound Time Window Reached"] --> B["Query Active Consented Members & Check Duplicate-Send Guard"]
    B --> C["Send Daily Workout & Diet via Official WhatsApp Cloud API"]
    C --> D{"Delivery Status"}
    D -- "Sent / Delivered / Read" --> E["Log Outbound Success in Message History"]
    D -- "Failed" --> F["Log Failure Reason on Website & Enable Trainer Retry"]
    G["Incoming Member WhatsApp Text or Media Webhook"] --> H{"Duplicate Message ID?"}
    H -- "Yes" --> I["Ignore Duplicate Webhook Safely"]
    H -- "No" --> J["Identify Member by WhatsApp Number & Validate Content"]
    J --> K{"Valid Input?"}
    K -- "Yes" --> L["Save Record / Private Photo & Surface to Trainer Website"]
    K -- "No" --> M["Send Clarification Prompt or Unknown-Number Response"]
```

### 2.8 Subscription Discontinuation and Archival Flow (`WF-040`–`WF-043`)

```mermaid
flowchart TD
    A["Membership Expiry Reached OR Trainer/Owner Confirms Discontinuation"] --> B["Set Status to INACTIVE / ARCHIVED (PENDING_DELETION)"]
    B --> C["Record End Date, Discontinued Date, Archived Timestamp"]
    C --> D["Remove Member from Active Lists & Stop Daily Workout/Diet WhatsApp Jobs"]
    D --> E["Cancel Pending Routine Notifications & Block New Assignments"]
    E --> F{"Countdown Anchor (PC-026) + Approved Retention Period (PROPOSED: 90 Days, PC-025)"}
    F --> G["Store Scheduled Deletion Date & Preserve Historical Records in Restricted Archive"]
    G --> H{"Authorized Staff Accesses Archive (PC-030)?"}
    H -- "Yes" --> I["View Read-Only History, Photos, Measurements & Retention Countdown"]
    H -- "No" --> J["Wait for Reactivation or Retention Expiry"]
```

### 2.9 Reactivation Before Deletion Flow (`WF-045`–`WF-047`)

```mermaid
flowchart TD
    A["Archived Member Returns & Requests to Rejoin Gym"] --> B["Trainer/Owner Searches Archived Directory by WhatsApp Number or Member Code"]
    B --> C{"Existing Archived Profile Verified Before Permanent Deletion?"}
    C -- "No (Already DELETED)" --> D["Cannot Restore Deleted Data; Register as New Member (WF-003)"]
    C -- "Yes" --> E["Confirm Identity & Update New Subscription Start/End Dates"]
    E --> F["Cancel Queued Scheduled Deletion Job & Clear PENDING_DELETION Status"]
    F --> G["Restore Status to ACTIVE & Log Event in Reactivation History"]
    G --> H["Preserve Historical Workouts, Weights, Measurements & Photos"]
    H --> I["Confirm WhatsApp Consent & Assign Updated Workout/Diet Plan"]
```

### 2.10 Automatic Deletion Flow (`WF-048`–`WF-051`, `WF-054`, `WF-056`)

```mermaid
flowchart TD
    A["Daily BullMQ Retention Scanner Checks Eligible Archived Members"] --> B{"Optional Advance WhatsApp Notice Enabled (PC-027–PC-029 PENDING APPROVAL)?"}
    B -- "Yes & Window Reached" --> C["Send Advance Deletion Notice via WhatsApp"]
    B -- "No / Already Sent" --> D{"Retention Period Expired & Deletion Date Reached?"}
    D -- "No" --> E["Keep in Restricted Archive"]
    D -- "Yes" --> F{"Member Reactivated OR Active Legal Retention Hold (PC-031)?"}
    F -- "Reactivated" --> G["Abort & Cancel Deletion Job"]
    F -- "Legal Hold" --> H["Keep Exception-Protected Records & Defer/Exclude from Purge"]
    F -- "Eligible" --> I["Lock Deletion Job as PROCESSING (Duplicate Guard)"]
    I --> J["Purge Member Private Photos, Videos & PDFs in Cloud Storage (Preserve Shared Exercise Media)"]
    J --> K["Delete Member PII, Plans, Logs, Measurements & Stored WhatsApp PII/Media in PostgreSQL"]
    K --> L["Mark Job COMPLETED, Set Status DELETED & Write Minimal Non-PII Deletion Audit Record"]
```

### 2.11 Failed Deletion and Retry Flow (`WF-052`–`WF-053`)

```mermaid
flowchart TD
    A["Deletion Worker Executing Storage or Database Purge"] --> B{"All Member-Owned Files & DB Records Deleted?"}
    B -- "Yes" --> C["Mark Job COMPLETED & Write Minimal Non-PII Deletion Audit"]
    B -- "No (Storage Timeout / DB Lock / Partial Error)" --> D["Do NOT Mark COMPLETED; Set Job Status FAILED & Log Error Context"]
    D --> E{"Automatic Retry Attempts Remaining?"}
    E -- "Yes" --> F["Schedule Idempotent Exponential Backoff Retry via BullMQ"]
    F --> A
    E -- "No (Max Retries Exhausted)" --> G["Flag Unresolved Deletion Failure on Owner/Admin Monitoring View"]
    G --> H["Authorised Administrator Reviews Cause & Triggers Manual Safe Retry"]
    H --> A
```

---

## 3. Detailed User Workflows (`WF-001` to `WF-056`)

---

### Workflow 1 (`WF-001`): Owner Login
- **Primary User**: Gym Owner
- **Classification**: `CONFIRMED`
- **Preconditions**: Owner account exists and is active on the private management website; system is accessible via HTTPS.
- **Step-by-Step Process**:
  1. Owner navigates to the private management website login URL.
  2. Owner enters registered login identifier (email/username) and password.
  3. Owner submits the login form.
  4. System validates credentials against hashed password records and checks `Owner` role and `Active` status.
  5. System creates an authenticated session and redirects the Owner to the private Management Dashboard (`MOD-02`).
- **Expected Outcome**: Owner gains full access to all management, trainer, member, template, incoming WhatsApp submission, report, and settings modules.
- **Alternative Scenarios**: Owner uses password reset flow if forgotten (`PROPOSED`).
- **Error / Exception Handling**: Incorrect credentials display a generic authentication error; repeated failed attempts trigger rate limiting (`PROPOSED`).
- **Relevant Features & Requirements**: `MOD-01`, `MOD-02`; `FR-AUTH-001`, `FR-AUTH-002`, `NFR-SEC-001`.

---

### Workflow 2 (`WF-002`): Trainer Login
- **Primary User**: Gym Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Trainer account has been created and activated by the Owner (`FR-AUTH-004`).
- **Step-by-Step Process**:
  1. Trainer opens the private management website login page.
  2. Trainer enters their assigned credentials and submits.
  3. System verifies credentials, `Trainer` role, `Active` status, and configured permission scope (`PC-003`).
  4. System opens the private Trainer Dashboard scoped to permitted members and modules.
- **Expected Outcome**: Trainer can perform daily member, workout, diet, attendance, WhatsApp submission review, progression, and reporting operations within granted permissions.
- **Alternative Scenarios**: If the Owner configured restricted template editing or assigned-only member visibility (`PC-003`), those filters apply immediately upon login.
- **Error / Exception Handling**: If the trainer account is `Inactive`, login is denied with a clear account-disabled notice; invalid credentials show a generic error.
- **Relevant Features & Requirements**: `MOD-01`, `MOD-02`, `MOD-29`; `FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-004`, `FR-AUTH-005`.

---

### Workflow 3 (`WF-003`): Add New Member
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: User is authenticated on the private management website.
- **Step-by-Step Process**:
  1. User opens **Members → Add New Member** on the website.
  2. User enters personal and physical details: full name, verified WhatsApp mobile number, joining date, age or date of birth, height, and initial body weight.
  3. User selects initial Fitness Goal (`Muscle Gain`, `Fat Loss`, or `Weight Gain`), Fitness Level, and Food Preference (`Vegetarian` or `Non-Vegetarian`).
  4. User records relevant health information (e.g., diabetes, blood pressure, conditions), allergies, dietary restrictions, and explicit health/photo/WhatsApp consent flags.
  5. User optionally records initial body measurements and uploads initial Front, Side, and Back progress photographs.
  6. User clicks **Save Member**.
  7. System validates required fields, checks for duplicate mobile numbers, creates the member profile, saves baseline weight/measurement/photo historical records, and registers the member's mobile number for two-way WhatsApp communication (without creating any website login or account).
- **Expected Outcome**: New member profile is created with complete baseline data and ready for 15-day beginner or goal-based plan assignment and WhatsApp messaging.
- **Alternative Scenarios**: Initial measurements or photos may be added shortly after registration (or received from the member via WhatsApp `WF-028`).
- **Error / Exception Handling**: Missing mandatory fields or invalid mobile format blocks submission with inline errors; duplicate mobile numbers prompt confirmation/correction.
- **Relevant Features & Requirements**: `MOD-03`, `MOD-04`, `MOD-15`, `MOD-20`, `MOD-21`, `MOD-22`, `MOD-27`; `FR-MEM-001`, `FR-MEM-006`, `FR-AUTH-003`, `NFR-SEC-003`.

---

### Workflow 4 (`WF-004`): Edit Member Information
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Member profile exists and user has permission to view/edit the member (`PC-003`).
- **Step-by-Step Process**:
  1. User searches for the member by name or mobile number (`MOD-03`) on the private website.
  2. User opens the member's unified profile and clicks **Edit Profile**.
  3. User updates permitted details (contact/WhatsApp number, fitness level, food preference, health restrictions, WhatsApp consent, or Active/Inactive status).
  4. User clicks **Save Changes**.
  5. System updates current profile values, logs audit metadata (`PROPOSED`), and preserves all historical baseline and past records untouched.
- **Expected Outcome**: Member profile reflects updated current details while maintaining complete historical integrity.
- **Alternative Scenarios**: Deactivating a member halts scheduled WhatsApp dispatches and stops processing incoming WhatsApp submissions into active workflows (`FR-AUTH-005`).
- **Error / Exception Handling**: Validation errors prevent saving malformed mobile numbers or clearing mandatory fields.
- **Relevant Features & Requirements**: `MOD-03`, `MOD-27`, `MOD-29`; `FR-MEM-002`, `FR-MEM-003`, `FR-MEM-004`, `FR-SET-002`.

---

### Workflow 5 (`WF-005`): Change Member Fitness Goal
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Member exists and has an active fitness goal.
- **Step-by-Step Process**:
  1. User opens the member profile and selects **Change Fitness Goal**.
  2. User chooses the new goal (`Muscle Gain`, `Fat Loss`, or `Weight Gain`), sets the effective date, and optionally adds a trainer note.
  3. User confirms the goal change.
  4. System closes the previous goal period in the goal history log, sets the new active goal, and retains all past workouts, diets, logs, measurements, and photos under history.
  5. System prompts the user to assign a matching workout plan and diet plan for the new goal.
- **Expected Outcome**: Member's active goal updates without losing any prior progress or plan history.
- **Alternative Scenarios**: Trainer updates the goal immediately after completing the 15-day beginner assessment (`WF-012`).
- **Error / Exception Handling**: Selecting the exact same active goal displays an informational notice rather than creating a redundant transition.
- **Relevant Features & Requirements**: `MOD-04`, `MOD-03`, `MOD-11`; `FR-MEM-004`, `FR-MEM-005`.

---

### Workflow 6 (`WF-006`): Assign a Goal-Based Workout Template
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Goal-based workout templates exist in `MOD-07`; member exists.
- **Step-by-Step Process**:
  1. Trainer opens the member profile → **Workout Plan** tab → **Assign Plan**.
  2. Trainer filters common workout templates by the member's Fitness Goal (`Muscle Gain`, `Fat Loss`, `Weight Gain`) and Fitness Level.
  3. Trainer previews template days, exercises, sets, reps, rest intervals, and safety notes.
  4. Trainer selects the template and sets the effective start date.
  5. System clones the template into a new **Member-Specific Plan** instance and archives any previous active plan version.
- **Expected Outcome**: Member has an active workout schedule ready for daily viewing and logging; the common template remains unchanged.
- **Alternative Scenarios**: Trainer proceeds directly into `WF-007` to tweak exercises before publishing.
- **Error / Exception Handling**: If no template matches the goal/level, trainer can select another template or build a custom plan from scratch (`WF-007`).
- **Relevant Features & Requirements**: `MOD-07`, `MOD-11`; `FR-WRK-001`, `FR-WRK-002`, `FR-WRK-004`.

---

### Workflow 7 (`WF-007`): Customise an Individual Workout
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Member exists (either editing an assigned template copy or creating a new custom plan).
- **Step-by-Step Process**:
  1. Trainer opens the member's workout plan editor (`MOD-11`).
  2. Trainer chooses **Customise Current Plan** or **Create New Custom Plan**.
  3. Trainer adds exercises from the Exercise Library (`MOD-05`), removes exercises, or replaces exercises.
  4. Trainer adjusts sets, repetitions, recommended weight, exercise duration, rest intervals, and workout days/rest days.
  5. Trainer saves the customised plan with effective date.
  6. System saves a new member-specific plan version, archives any prior version, and keeps all common templates completely unchanged.
- **Expected Outcome**: Member receives a personalised workout plan tailored to their needs without affecting any other member or master template.
- **Alternative Scenarios**: Trainer reviews member health restrictions (`MOD-27`) displayed as warnings while substituting exercises.
- **Error / Exception Handling**: Saving a workout day with zero exercises requires explicit marking as a `Scheduled rest day` to avoid empty workout days.
- **Relevant Features & Requirements**: `MOD-05`, `MOD-07`, `MOD-11`, `MOD-27`; `FR-WRK-003`, `FR-WRK-004`.

---

### Workflow 8 (`WF-008`): Assign a Diet Plan
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Gym-approved diet templates exist in `MOD-09`; member profile includes goal, food preference, and health/allergy details.
- **Step-by-Step Process**:
  1. Trainer opens the member profile → **Diet Plan** tab → **Assign Diet Plan**.
  2. System surfaces the member's fitness goal, food preference, allergies, and health restrictions at the top of the selector.
  3. Trainer selects a matching diet template (or creates a custom diet plan) covering Breakfast, Lunch, Evening Snacks, Dinner, and optional Pre-Workout/Post-Workout meals.
  4. Trainer adjusts food items, quantities, or optional nutrition notes if needed for allergies/restrictions.
  5. Trainer saves the plan; system creates a versioned member-specific diet plan and archives any previous diet plan version.
- **Expected Outcome**: Member's active diet plan is saved without altering common diet templates and is ready for automated WhatsApp dispatch (`WF-036`).
- **Alternative Scenarios**: Trainer creates a custom diet directly without starting from a template.
- **Error / Exception Handling**: If selected food items or template conflict with recorded allergies/health notes, the system shows a prominent confirmation warning.
- **Relevant Features & Requirements**: `MOD-09`, `MOD-10`, `MOD-11`, `MOD-27`; `FR-DIET-002`, `FR-DIET-003`, `FR-DIET-004`.

---

### Workflow 9 (`WF-009`): Assign Vegetarian or Non-Vegetarian Diet
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Diet templates are populated for all 6 Goal × Food Preference combinations (`MOD-10`).
- **Step-by-Step Process**:
  1. Trainer opens **Assign Diet Plan** for a member.
  2. System automatically filters available diet templates by the member's recorded Food Preference (`Vegetarian` or `Non-Vegetarian`) and Fitness Goal (`Muscle Gain`, `Fat Loss`, `Weight Gain`).
  3. Trainer reviews meal slots, verifies allergy/health compatibility, customises if needed, and confirms assignment.
  4. System assigns the cloned member-specific Veg or Non-Veg diet plan and retains history.
- **Expected Outcome**: Member receives a goal-aligned Vegetarian or Non-Vegetarian diet plan matching their preference.
- **Alternative Scenarios**: If a member changes food preference (e.g., Vegetarian to Non-Vegetarian), trainer updates profile (`WF-004`) and assigns a new compatible diet plan.
- **Error / Exception Handling**: Selecting a Non-Vegetarian template for a Vegetarian member triggers an explicit mismatch warning requiring confirmation or correction.
- **Relevant Features & Requirements**: `MOD-10`, `MOD-09`, `MOD-03`; `FR-DIET-001`, `FR-DIET-003`.

---

### Workflow 10 (`WF-010`): Add an Exercise with Photograph and Video
- **Primary User**: Owner or Authorised Trainer (subject to permissions)
- **Classification**: `CONFIRMED`
- **Preconditions**: User has permission to manage Exercise Library (`MOD-05`); exercise media file is available (`PC-005`).
- **Step-by-Step Process**:
  1. User navigates to **Exercise Library → Add Exercise**.
  2. User enters exercise name, selects category (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Legs`, `Core`, `Cardio`, `Full Body`), target muscle, difficulty level, instructions, and safety guidance.
  3. User uploads or attaches the demonstration photograph and demonstration video (`MOD-06`).
  4. User clicks **Save Exercise**.
  5. System uploads media to cloud storage, links the reusable asset IDs to the exercise record, and makes the exercise available across all website templates, custom plans, and WhatsApp exercise demonstrations (`PC-015`).
- **Expected Outcome**: Exercise and its reusable demonstration media are stored centrally once and immediately usable across plans and WhatsApp demonstrations.
- **Alternative Scenarios**: User saves an exercise with a photo only while awaiting video upload (`PROPOSED` pending `PC-005`).
- **Error / Exception Handling**: Unsupported file formats or oversized media uploads return clear format/size validation messages without losing entered text fields.
- **Relevant Features & Requirements**: `MOD-05`, `MOD-06`; `FR-EXL-001`, `FR-EXL-002`.

---

### Workflow 11 (`WF-011`): Assign the 15-Day Beginner Programme
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED` (`PC-008` common vs. goal-specific template variant pending)
- **Preconditions**: Newly registered member is assessed as a beginner; 15-day beginner template(s) exist in `MOD-08`.
- **Step-by-Step Process**:
  1. Trainer opens the beginner member's profile → **Workout Plan → Assign 15-Day Beginner Programme**.
  2. Trainer selects the 15-day beginner template (`PC-008`).
  3. Trainer reviews the day-wise schedule (Day 1 to Day 15), including basic exercises, media, instructions, gradual progression, and built-in rest days.
  4. Trainer applies any member-specific adjustments (without modifying the master 15-day template) and sets the Day 1 start date.
  5. System activates the 15-day beginner schedule on the member's website profile and schedules daily beginner workouts for WhatsApp delivery (`WF-036`).
- **Expected Outcome**: Beginner member receives a structured, day-by-day 15-day onboarding workout plan.
- **Alternative Scenarios**: Trainer adjusts rest days or swaps an exercise if the beginner has joint/health restrictions (`MOD-27`).
- **Error / Exception Handling**: Assigning a 15-day programme while another plan is active prompts confirmation to archive the existing active plan.
- **Relevant Features & Requirements**: `MOD-08`, `MOD-05`, `MOD-06`, `MOD-11`; `FR-WRK-005`, `FR-WRK-003`.

---

### Workflow 12 (`WF-012`): Complete the Beginner Programme
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is nearing or has finished Day 15 of the assigned 15-Day Beginner Programme (`MOD-08`).
- **Step-by-Step Process**:
  1. Trainer opens the member's 15-day beginner progress summary and reviews attendance and completed workout logs.
  2. Trainer conducts post-beginner assessment and confirms the member's fitness goal (`WF-005` if a goal update is needed) and fitness level.
  3. Trainer marks the 15-Day Beginner Programme as **Completed**.
  4. System archives the 15-day programme and all Day 1–15 logs in the member's historical records.
  5. Trainer immediately proceeds to assign an appropriate regular goal-based workout plan (`WF-006` / `WF-007`).
- **Expected Outcome**: Member transitions seamlessly from beginner onboarding to a regular workout plan with full 15-day history preserved.
- **Alternative Scenarios**: If the member missed days due to holidays, trainer may extend or adjust remaining beginner days before marking complete.
- **Error / Exception Handling**: System warns if no regular plan is assigned immediately after marking the beginner programme completed, preventing an unassigned gap.
- **Relevant Features & Requirements**: `MOD-08`, `MOD-07`, `MOD-04`, `MOD-11`; `FR-WRK-006`, `FR-WRK-004`.

---

### Workflow 13 (`WF-013`): Record Daily Attendance
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Active members exist; current date is selected in the attendance register (`MOD-12`).
- **Step-by-Step Process**:
  1. Trainer opens **Attendance → Daily Register** for the selected date.
  2. System displays active members alongside pre-filled indicators for `Scheduled rest day` or `Approved leave` (from approved holidays).
  3. Trainer marks each attending member as `Present` and non-attending scheduled members as `Absent` (or verifies `Approved leave` / `Scheduled rest day`).
  4. Trainer saves the daily attendance entries.
  5. System records attendance statuses and updates monthly attendance statistics.
- **Expected Outcome**: Accurate daily attendance log that never classifies planned rest days as absences.
- **Alternative Scenarios**: Trainer updates/corrects a single member's attendance status for a past date if marked inaccurately.
- **Error / Exception Handling**: Attempting to mark an unapproved holiday as `Present` prompts confirmation or overrides cleanly with audit trail (`PROPOSED`).
- **Relevant Features & Requirements**: `MOD-12`, `MOD-13`; `FR-ATT-001`, `FR-REP-001`.

---

### Workflow 14 (`WF-014`): Member Sends Holiday Request Through WhatsApp
- **Primary User**: Gym Member (via WhatsApp)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is active, registered with a valid WhatsApp mobile number, and has WhatsApp communication enabled.
- **Step-by-Step Process**:
  1. Member sends a holiday request message (or selects a holiday option) to the gym's official WhatsApp Business number.
  2. System receives the incoming webhook and invokes Member Identification (`WF-015`).
  3. System checks whether a valid holiday date (or date range) was included in the message.
  4. If the date is missing or ambiguous, system replies via WhatsApp asking the member to provide or confirm the holiday date.
  5. Member replies confirming the exact holiday date(s) (and optional reason).
  6. System validates the date(s) (`WF-037`), saves the holiday request with status `Pending`, replies with an acknowledgement, and adds the request to the Trainer's review queue on the private management website (`MOD-02`, `MOD-13`).
- **Expected Outcome**: Holiday request is captured accurately via WhatsApp and queued for trainer review on the private website without any member website access.
- **Alternative Scenarios**: Member asks about the status of an existing holiday request via WhatsApp and receives its current `Pending` / `Approved` / `Rejected` status.
- **Error / Exception Handling**: Duplicate request for an already requested/approved date triggers a clear WhatsApp notice; invalid/past dates follow `WF-038`.
- **Relevant Features & Requirements**: `MOD-13`, `MOD-15`, `MOD-28`; `FR-ATT-002`, `FR-WA-005`, `FR-WA-006`, `FR-WA-007`.

---

### Workflow 15 (`WF-015`): System Identifies Registered Member
- **Primary User**: System (Automated Inbound WhatsApp Handler)
- **Classification**: `CONFIRMED`
- **Preconditions**: Incoming WhatsApp webhook payload received from the official WhatsApp Business Platform (`MOD-26`).
- **Step-by-Step Process**:
  1. System verifies the webhook signature and checks the platform `message_id` to prevent duplicate processing (`FR-WA-005`).
  2. System extracts the sender's verified WhatsApp phone number (normalised to E.164 format `PROPOSED`).
  3. System queries active member profiles (`MOD-03`) for a matching registered mobile number.
  4. Upon a unique active match, system attaches `member_id`, active plans, and current multi-step conversation state to the inbound event and logs the message in `MOD-28`.
- **Expected Outcome**: Every valid incoming message or photo is deterministically linked to the exact active gym member.
- **Alternative Scenarios**: If the matched member is `Inactive` (`FR-AUTH-005`), system logs the message safely without updating active plans or attendance.
- **Error / Exception Handling**: If no registered member matches the phone number, system logs the inbound event without modifying member records and follows the unrecognised-number policy (`PC-024`, `WF-038`).
- **Relevant Features & Requirements**: `MOD-15`, `MOD-03`, `MOD-26`, `MOD-28`; `FR-AUTH-003`, `FR-WA-005`, `FR-WA-006`.

---

### Workflow 16 (`WF-016`): Trainer Reviews Holiday Request
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: At least one `Pending` member WhatsApp holiday request exists (`WF-014`).
- **Step-by-Step Process**:
  1. Trainer opens the **Pending Holiday Requests** queue on the private management website (`MOD-02` / `MOD-13`).
  2. Trainer inspects member name, WhatsApp-submitted holiday date(s), active workout schedule on those dates, and optional reason.
  3. Trainer clicks **Approve** or **Reject** (adding optional remarks).
  4. If **Approved**, system updates attendance for those dates to `Approved leave` (`MOD-12`) and triggers System Suggests Updated Workout Schedule (`WF-017`).
  5. If **Rejected**, system updates request status and sends a WhatsApp notification informing the member.
- **Expected Outcome**: Holiday request receives a trainer decision on the website, attendance updates accurately, and confirmation/status is sent via WhatsApp.
- **Alternative Scenarios**: Trainer adjusts date range slightly after speaking with the member before approving.
- **Error / Exception Handling**: Concurrent review by two trainers prevents duplicate approval by checking current request status atomically.
- **Relevant Features & Requirements**: `MOD-13`, `MOD-12`, `MOD-14`, `MOD-02`, `MOD-15`, `MOD-26`; `FR-ATT-003`, `FR-WA-002`, `FR-WA-008`.

---

### Workflow 17 (`WF-017`): System Suggests Updated Workout Schedule
- **Primary User**: System & Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member has an approved holiday (`WF-016`) overlapping scheduled workout day(s).
- **Step-by-Step Process**:
  1. System identifies the exact workout session(s) missed due to the approved holiday(s).
  2. System evaluates muscle recovery intervals and trainer-defined scheduling rules (`MOD-14`).
  3. System generates one or more schedule adjustment suggestions (e.g., shifting the split sequence to perform the missed workout next while preserving recovery days).
  4. System presents the suggested schedule diff to the Trainer on the private website for review.
  5. Trainer approves the suggested adjustment as-is, modifies specific workout days, or rejects shifting (resuming standard calendar).
  6. System saves the **Trainer-Approved** schedule update (`FR-ATT-005`) and triggers `WF-018`.
- **Expected Outcome**: Missed workouts are accounted for safely under trainer authority without violating recovery rules.
- **Alternative Scenarios**: Multi-day holidays trigger a re-sequenced week/split review rather than stacking missed heavy sessions back-to-back.
- **Error / Exception Handling**: If a trainer's manual edit violates configured minimum recovery rules, system displays a warning before saving.
- **Relevant Features & Requirements**: `MOD-14`, `MOD-13`, `MOD-12`; `FR-ATT-004`, `FR-ATT-005`.

---

### Workflow 18 (`WF-018`): Member Receives Updated Schedule
- **Primary User**: System (Sends) & Gym Member (Receives via WhatsApp)
- **Classification**: `CONFIRMED`
- **Preconditions**: Trainer has approved a holiday (`WF-016`) and/or workout schedule adjustment (`WF-017`) on the private website.
- **Step-by-Step Process**:
  1. System formats an approved WhatsApp notification containing holiday confirmation, the revised workout schedule, and which workout should be performed next.
  2. System dispatches the message via the official WhatsApp Business Cloud API (`MOD-26`).
  3. System records the outbound message and delivery status in `MOD-28`.
  4. Member reads their updated workout schedule directly inside WhatsApp.
- **Expected Outcome**: Member knows clearly which workout is next and when, without accessing any website.
- **Alternative Scenarios**: If a member opted out of WhatsApp (`FR-WA-003`), the trainer is alerted on the website to inform the member in person.
- **Error / Exception Handling**: Outbound delivery failure routes to Failed WhatsApp Message Handling (`WF-039`).
- **Relevant Features & Requirements**: `MOD-14`, `MOD-15`, `MOD-26`, `MOD-28`; `FR-ATT-005`, `FR-WA-002`, `FR-WA-004`.

---

### Workflow 19 (`WF-019`): Member Receives Daily Workout
- **Primary User**: System (Sends) & Gym Member (Receives via WhatsApp)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is active, has valid WhatsApp consent, and has an active regular workout plan or 15-day beginner programme.
- **Step-by-Step Process**:
  1. Scheduler (or trainer manual trigger) determines today's scheduled workout for the member (incorporating any trainer-approved adjustments from `WF-017`).
  2. System compiles exercise names, assigned sets, assigned repetitions, recommended weights (where applicable), rest duration, instructions, and demonstration photographs/videos or public demonstration links (`PC-015`).
  3. System sends the daily workout message (and interactive prompt/reply instructions where supported) to the member's WhatsApp (`WF-036`).
  4. System keeps all sets marked as uncompleted until the member explicitly reports completion (`FR-LOG-002`).
- **Expected Outcome**: Member receives complete daily workout guidance and exercise demonstrations directly on WhatsApp.
- **Alternative Scenarios**: On a `Scheduled rest day` or `Approved leave`, system sends a rest/holiday message instead of an active workout list.
- **Error / Exception Handling**: If no workout plan is currently assigned, trainer sees an alert on the website dashboard rather than sending an empty message; delivery failures go to `WF-039`.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-05`, `MOD-06`, `MOD-26`; `FR-LOG-001`, `FR-LOG-002`, `FR-EXL-002`, `FR-WA-002`.

---

### Workflow 20 (`WF-020`): Member Reports Completed Sets Through WhatsApp
- **Primary User**: Gym Member (via WhatsApp) & System
- **Classification**: `CONFIRMED`
- **Preconditions**: Member received today's assigned workout (`WF-019`); member replies via WhatsApp.
- **Step-by-Step Process**:
  1. Member responds on WhatsApp using interactive buttons, lists, or structured conversational replies (e.g., reporting `Exercise Completed`, `Set 1 Completed`, `Set 2 Completed`, `Set 3 Skipped`, or `Workout Finished`).
  2. System identifies the registered member (`WF-015`) and validates the message against today's active workout exercises/sets (`WF-037`).
  3. If needed, system guides the member through a multi-step conversation to capture remaining exercises or set statuses (`FR-WA-007`).
  4. System saves explicit set statuses (`Completed`, `Skipped`, or `Not Completed`), calculates assigned vs. completed vs. incomplete sets and completion percentage, and sends a WhatsApp confirmation.
- **Expected Outcome**: Accurate set-level completion data is stored in the database and visible to trainers on the private website.
- **Alternative Scenarios**: Member reports only partial completion mid-workout and completes remaining exercises in a follow-up reply.
- **Error / Exception Handling**: Incomplete or unrecognised replies trigger `WF-038` clarification instead of guessing or auto-marking sets complete.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-16`, `MOD-28`; `FR-LOG-002`, `FR-LOG-004`, `FR-WA-007`, `FR-WA-008`.

---

### Workflow 21 (`WF-021`): Member Submits Actual Weight and Repetitions
- **Primary User**: Gym Member (via WhatsApp) & System
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is reporting workout performance via WhatsApp (`WF-020`).
- **Step-by-Step Process**:
  1. Through interactive or multi-step WhatsApp prompts, member replies with actual repetitions completed, actual weight lifted, workout duration (minutes), and optional difficulty feedback for their exercises/sets.
  2. System identifies the member (`WF-015`) and runs Incoming WhatsApp Message Validation (`WF-037`).
  3. If values are valid, system saves the actuals tagged as `Member-WhatsApp` with timestamp and links them to the exact active workout plan version.
  4. System sends a summary confirmation reply on WhatsApp and triggers `WF-022` and `WF-025`.
- **Expected Outcome**: Granular actual performance data is saved accurately and displayed in the trainer's website review queue (`FR-WA-008`).
- **Alternative Scenarios**: For bodyweight/cardio exercises without external weight, member submits reps or duration only; trainers can also enter/adjust logs on the website if assisting on the gym floor.
- **Error / Exception Handling**: Negative numbers, non-numeric text, or missing required fields trigger `WF-038` asking the member to re-enter valid numbers.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-17`, `MOD-28`; `FR-LOG-003`, `FR-STR-001`, `FR-WA-007`, `FR-WA-008`.

---

### Workflow 22 (`WF-022`): System Updates Workout Performance History
- **Primary User**: System (automated upon `WF-020` / `WF-021`; viewed by Trainer & Owner on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Validated set completion, weight, and repetition logs saved (`WF-021`).
- **Step-by-Step Process**:
  1. System commits completed/skipped sets, actual weight lifted, actual reps, duration, and completion percentage atomically.
  2. System appends the session data to the member's exercise-wise historical ledger linked to the active workout plan version.
  3. System refreshes private website dashboard metrics (assigned sets, completed sets, incomplete sets, completion %) and exercise history charts (e.g., Bench Press: 20 kg → 20 kg → 22.5 kg → 25 kg).
  4. System triggers Strength Progression analysis (`WF-023`).
- **Expected Outcome**: Up-to-date exercise-wise performance history preserved permanently regardless of future plan edits.
- **Alternative Scenarios**: Trainer reviews and corrects an erroneous WhatsApp submission from the private website with audit logging (`PROPOSED`).
- **Error / Exception Handling**: Database transaction rollback prevents partial/corrupt saves if an error occurs mid-commit.
- **Relevant Features & Requirements**: `MOD-17`, `MOD-16`, `MOD-18`, `MOD-02`; `FR-LOG-004`, `FR-STR-001`, `FR-MEM-004`, `FR-WA-008`.

---

### Workflow 23 (`WF-023`): Strength Progression Suggestion
- **Primary User**: System (reviewed by Trainer on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member has sufficient historical exercise logs (`WF-022`).
- **Step-by-Step Process**:
  1. System analyses exercise-wise historical weights and repetitions alongside completed sets, current strength trend, member fitness level, attendance consistency, recovery, and trainer observations.
  2. System checks whether progression thresholds are met.
  3. System creates a `Pending` strength progression suggestion specifying recommended change (increase weight, increase reps, adjust sets, or change exercise difficulty) and supporting rationale.
  4. System surfaces the pending suggestion on the private Trainer Dashboard (`MOD-02`) and member profile (`MOD-18`).
- **Expected Outcome**: Actionable, data-backed progression recommendations are queued for trainer judgement; **no active workout plan is modified automatically**.
- **Alternative Scenarios**: If attendance is irregular or sets are incomplete, system withholds upward progression suggestions.
- **Error / Exception Handling**: Incomplete historical data skips automated progression generation for that exercise without error.
- **Relevant Features & Requirements**: `MOD-18`, `MOD-17`, `MOD-12`, `MOD-02`; `FR-STR-001`, `FR-STR-002`, `FR-STR-003`.

---

### Workflow 24 (`WF-024`): Trainer Approves Progression
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: At least one `Pending` strength progression suggestion exists (`WF-023`).
- **Step-by-Step Process**:
  1. Trainer opens the member's **Strength Progression** panel (`MOD-18`) or Dashboard approval queue (`MOD-02`) on the private website.
  2. Trainer reviews the exercise history chart, attendance context, recovery status, and system suggestion.
  3. Trainer chooses **Approve**, **Modify & Approve** (adjusting suggested weight/reps/sets), or **Reject**.
  4. Upon approval, system archives the prior version of the member's workout plan, applies the approved progression targets to the active member plan (`MOD-11`), and records trainer approval metadata.
  5. System sends an updated workout notification to the member via WhatsApp (`MOD-26`).
- **Expected Outcome**: Safe, coach-governed strength progression takes effect only after explicit trainer approval on the website.
- **Alternative Scenarios**: Trainer rejects the suggestion and records an observation note on the website explaining why.
- **Error / Exception Handling**: Unauthorised trainer roles (if restricted) cannot approve; members have zero website access and cannot self-approve.
- **Relevant Features & Requirements**: `MOD-18`, `MOD-11`, `MOD-02`, `MOD-26`; `FR-STR-003`, `FR-WRK-004`, `FR-WA-002`.

---

### Workflow 25 (`WF-025`): Estimate Calories Burned
- **Primary User**: System (viewed by Trainer/Owner on Website; sent to Member in WhatsApp/PDF summaries)
- **Classification**: `CONFIRMED` (Requirement & estimate disclaimer); `PROPOSED` (Calculation structure pending `PC-022`)
- **Preconditions**: Workout completion log is saved (`WF-022`); current body weight (`MOD-20`) and workout duration/activity info are available.
- **Step-by-Step Process**:
  1. System retrieves member's latest recorded weight, workout/exercise type, logged duration, and set completion/intensity data.
  2. System computes estimated calories burned for the workout session using the configured estimation formula (`FR-LOG-005`).
  3. System stores the estimate against the workout session and aggregates monthly estimated totals.
  4. System displays the figure on the website (`MOD-02`, `MOD-19`), in optional post-workout WhatsApp summaries, and in monthly PDF reports (`MOD-25`) explicitly labelled **"Estimated Calories Burned"** with methodology disclaimer.
- **Expected Outcome**: Approximate calorie expenditure visibility without confusing estimates for exact clinical measurements.
- **Alternative Scenarios**: If duration was not reported by the member via WhatsApp, system either uses configured fallback duration rules (`PC-022`) or flags the session estimate as unavailable.
- **Error / Exception Handling**: Missing weight or activity data displays "Insufficient data to estimate" instead of fabricating numbers.
- **Relevant Features & Requirements**: `MOD-19`, `MOD-17`, `MOD-20`, `MOD-24`, `MOD-25`; `FR-LOG-005`.

---

### Workflow 26 (`WF-026`): Member Submits Current Body Weight Through WhatsApp
- **Primary User**: Gym Member (via WhatsApp) & System
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is active and registered with a verified WhatsApp number (`WF-015`).
- **Step-by-Step Process**:
  1. Member sends a weight message to the gym's WhatsApp Business number (e.g., `"Today's weight 78.5 kg"`) or uses a structured WhatsApp weight reply (`PC-023`).
  2. System identifies the registered member (`WF-015`).
  3. System extracts the numeric weight value and validates it (`WF-037`).
  4. If the extracted value looks ambiguous or requires confirmation, system asks the member via WhatsApp to confirm (e.g., `"Did you mean 78.5 kg? Reply Yes/No"`).
  5. Once confirmed, system saves the weight with Member ID, recorded weight, date/time, and entry source tagged `Member-WhatsApp` (`FR-WGT-001`), updates weight history graphs on the website (`MOD-20`), and sends a WhatsApp confirmation message.
- **Expected Outcome**: Member body weight is recorded cleanly via WhatsApp without website login and distinguished from `Trainer-Verified` gym weigh-ins on the website.
- **Alternative Scenarios**: Trainer records a `Trainer-Verified` weight directly on the private website (`MOD-20`).
- **Error / Exception Handling**: Unparseable text or out-of-range weight values trigger `WF-038` clarification prompt before saving.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-20`, `MOD-28`; `FR-WGT-001`, `FR-WGT-002`, `FR-WA-006`, `FR-WA-007`.

---

### Workflow 27 (`WF-027`): Member Sends Monthly Progress Photographs
- **Primary User**: Gym Member (via WhatsApp) & System
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is active, registered with a verified WhatsApp number, and has consented to progress photo storage (`FR-MEM-006`).
- **Step-by-Step Process**:
  1. Member receives a monthly photo reminder via WhatsApp (`FR-WA-002`) or proactively initiates photo submission.
  2. Member sends progress photograph(s) directly to the gym's registered WhatsApp Business number (never through a website upload).
  3. System identifies the registered member (`WF-015`) and checks consent status.
  4. System downloads the image(s) from the WhatsApp Business API and stores them in private cloud object storage (`NFR-SEC-003`).
  5. System invokes `WF-028` to associate each photo with `Member ID`, `Month`, `Photograph type (Front, Side, or Back)`, `Upload date`, and `Review status = Pending Trainer Review`, without overwriting any previous month's photos.
- **Expected Outcome**: Monthly progress photographs are securely received via WhatsApp, privately stored, and queued for trainer review on the website.
- **Alternative Scenarios**: An authorised trainer uploads Front/Side/Back photos manually on the private website (`MOD-22`) if taken in person at the gym.
- **Error / Exception Handling**: Non-image attachments, corrupted files, or missing photo consent trigger an informative WhatsApp reply and log the event without exposing files publicly.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-22`, `MOD-27`, `MOD-28`; `FR-PRO-001`, `FR-WA-005`, `FR-WA-006`, `NFR-SEC-003`.

---

### Workflow 28 (`WF-028`): System Identifies Front, Side and Back Photos
- **Primary User**: System & Gym Member (via WhatsApp)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member submitted one or more progress images via WhatsApp (`WF-027`).
- **Step-by-Step Process**:
  1. System checks whether the member included a clear angle label in the image caption or active WhatsApp conversation step (e.g., `"Front"`, `"Side"`, `"Back"`, or interactive button selection).
  2. If the photograph type is clear, system tags the image with `Front`, `Side`, or `Back` and confirms receipt to the member.
  3. If the photograph type is unclear, system sends a WhatsApp message (with interactive buttons or reply options) asking the member whether the uploaded photo is a **Front**, **Side**, or **Back** photograph.
  4. Member replies with the angle; system updates the photo classification metadata and marks `Review status = Pending Trainer Review` (`WF-029`).
- **Expected Outcome**: Every WhatsApp-submitted progress photograph is tagged with its member, month, date, review status, and angle (`Front`/`Side`/`Back`) or flagged if unresolved.
- **Alternative Scenarios**: Member sends all three photos in one batch and labels them sequentially via guided WhatsApp replies.
- **Error / Exception Handling**: If the member does not respond to the angle clarification prompt, the photo remains stored privately as `Unclassified / Pending Trainer Review` for manual classification on the website (`WF-029`).
- **Relevant Features & Requirements**: `MOD-15`, `MOD-22`; `FR-PRO-001`, `FR-WA-007`.

---

### Workflow 29 (`WF-029`): Trainer Reviews Submitted Photographs
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member progress photographs have been received via WhatsApp (`WF-027`, `WF-028`).
- **Step-by-Step Process**:
  1. Trainer opens the **Submitted Progress Photos Review Queue** on the private management website (`MOD-02` / `MOD-22`).
  2. System loads private short-lived signed image previews along with `Member ID`, `Month`, `Photograph type`, `Upload date`, and `Review status`.
  3. Trainer verifies image quality and angle classification (`Front`, `Side`, `Back`), correcting/reclassifying the photograph type on the website if needed.
  4. Trainer marks the photo set as `Reviewed / Approved` (or uploads/replaces a clearer photo manually if taken at the gym, preserving historical months).
- **Expected Outcome**: Verified, accurately classified Front/Side/Back monthly photos ready for side-by-side comparison (`WF-031`) and monthly PDF reports (`WF-035`).
- **Alternative Scenarios**: Trainer marks an unusable/blurry photo as `Needs Retake` and sends a WhatsApp request for a clearer photo.
- **Error / Exception Handling**: Expired signed preview URLs refresh automatically for authenticated Owner/Trainer sessions; public unauthenticated URL access is strictly blocked.
- **Relevant Features & Requirements**: `MOD-22`, `MOD-02`, `MOD-23`; `FR-PRO-001`, `FR-WA-008`, `NFR-SEC-003`.

---

### Workflow 30 (`WF-030`): Body Measurement Update
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member profile exists.
- **Step-by-Step Process**:
  1. Trainer opens the member's profile → **Body Measurements** tab (`MOD-21`) on the private website.
  2. Trainer selects the measurement date/month and enters: Weight, Waist, Chest, Arms, Thighs, and any configured custom gym measurement fields (`MOD-29`).
  3. Trainer saves the entry.
  4. System stores a new historical measurement record, calculates changes from the previous month and baseline, and updates website trend graphs.
- **Expected Outcome**: Dated monthly body measurements are saved and visualised cleanly alongside historical records.
- **Alternative Scenarios**: Trainer also records Weight as a `Trainer-Verified` entry in `MOD-20` simultaneously (`PROPOSED` sync).
- **Error / Exception Handling**: Non-numeric or negative measurement values are blocked by form validation.
- **Relevant Features & Requirements**: `MOD-21`, `MOD-20`, `MOD-29`; `FR-PRO-003`, `FR-MEM-004`.

---

### Workflow 31 (`WF-031`): Previous and Current Photo Comparison
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: At least two monthly photo sets exist for the member (`WF-027` / `WF-029`).
- **Step-by-Step Process**:
  1. Trainer or Owner opens **Photo Comparison** (`MOD-23`) on the member's profile on the private website.
  2. User selects **Month A** (previous month) and **Month B** (current or comparison month).
  3. System verifies Owner/Trainer authorisation and fetches short-lived signed URLs from private storage.
  4. System displays Front vs. Front, Side vs. Side, and Back vs. Back side by side alongside corresponding month weight/measurement metrics (`PROPOSED`).
- **Expected Outcome**: Clear, private visual comparison of transformation across any two recorded months on the management website.
- **Alternative Scenarios**: Comparing baseline joining photos against the latest month (and embedding selected pairs into the monthly PDF report).
- **Error / Exception Handling**: If one angle is missing in a chosen month, display an empty placeholder slot without breaking the remaining angles.
- **Relevant Features & Requirements**: `MOD-23`, `MOD-22`, `MOD-21`; `FR-PRO-002`, `NFR-SEC-003`.

---

### Workflow 32 (`WF-032`): Monthly Progress Analysis
- **Primary User**: System (triggered at month-end or on demand by Trainer/Owner on Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Target month has recorded attendance, WhatsApp workout logs, weights, measurements, or photos for active members.
- **Step-by-Step Process**:
  1. System compiles all six analytical pillars for the selected member and month (`MOD-24`):
     - Attendance Analysis (scheduled, attended, absences, approved holidays, planned rest days).
     - Workout Completion Analysis (assigned/completed exercises, assigned/completed/incomplete sets, completion %).
     - Strength Analysis (previous vs. current weights/reps and improvements).
     - Body Progress Analysis (initial/current weight, weight delta, measurements, photos).
     - Calorie Analysis (estimated per-workout and monthly calorie totals where data exists).
     - Consistency Analysis (attendance consistency, workout completion consistency, holiday frequency, incomplete workout frequency, weight update regularity).
  2. System generates factual observation draft text (supporting Marathi/English per `PC-013`) strictly reflecting recorded metrics, avoiding medical diagnoses or unsupported causal claims.
  3. System saves the analysis in `Draft` status and notifies the Trainer on the private website for review (`WF-033`).
- **Expected Outcome**: Comprehensive, objective monthly analysis draft prepared for trainer review.
- **Alternative Scenarios**: Trainer triggers analysis regeneration mid-month or after reviewing late WhatsApp photo submissions.
- **Error / Exception Handling**: Missing photos or missing measurement entries are flagged cleanly as "Not recorded for this period" rather than failing analysis compilation.
- **Relevant Features & Requirements**: `MOD-24`, `MOD-12`, `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-20`, `MOD-21`, `MOD-22`; `FR-REP-001`, `FR-REP-002`.

---

### Workflow 33 (`WF-033`): Trainer Reviews Monthly Analysis
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Monthly analysis `Draft` exists (`WF-032`).
- **Step-by-Step Process**:
  1. Trainer opens the **Monthly Analysis Review** screen (`MOD-24`) on the private website.
  2. Trainer inspects all calculated attendance, workout, strength, calorie, and body metrics alongside the auto-generated factual observation draft.
  3. Trainer edits the observation text (e.g., refining Marathi or English remarks), adds **Trainer's Comments**, and enters **Suggestions for the Next Month**.
  4. Trainer saves reviewed edits and proceeds to approval (`WF-034`).
- **Expected Outcome**: Human-reviewed monthly narrative separating recorded metrics from trainer commentary.
- **Alternative Scenarios**: Trainer saves edits as `Draft` and returns later before final approval.
- **Error / Exception Handling**: Attempting to generate/dispatch a final member report before review and approval is blocked.
- **Relevant Features & Requirements**: `MOD-24`, `MOD-25`; `FR-REP-002`, `FR-REP-003`.

---

### Workflow 34 (`WF-034`): Trainer Approves Monthly Report
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Monthly analysis has been reviewed (`WF-033`) and any submitted photos verified (`WF-029`).
- **Step-by-Step Process**:
  1. Trainer verifies all 12 report sections in the preview on the private website: member info, starting & current weight, weight changes, body measurement comparisons, previous & current photos, attendance summary, holiday summary, workout completion summary, strength progression, estimated calorie info, trainer's comments, and next-month suggestions.
  2. Trainer clicks **Approve Monthly Report** (`MOD-24`, `MOD-25`).
  3. System locks/marks the report status as `Approved` with trainer attribution and timestamp.
  4. System generates the final 12-section PDF document (supporting Unicode/Marathi fonts), stores it privately, enables trainer PDF download on the website, and unlocks WhatsApp delivery (`WF-035`).
- **Expected Outcome**: Trainer-approved monthly PDF report ready for direct WhatsApp delivery.
- **Alternative Scenarios**: Owner or senior trainer revokes/re-opens a `Draft` if an error is spotted prior to WhatsApp dispatch (`PROPOSED`).
- **Error / Exception Handling**: If PDF rendering fails due to a missing/corrupted photo asset, system logs the exact error and allows regenerating with a clean placeholder or refreshed photo.
- **Relevant Features & Requirements**: `MOD-24`, `MOD-25`; `FR-REP-003`, `FR-REP-004`, `FR-REP-005`, `NFR-USE-002`.

---

### Workflow 35 (`WF-035`): Monthly PDF Report Delivered Through WhatsApp
- **Primary User**: Owner or Authorised Trainer (Triggers on Website) & Gym Member (Receives via WhatsApp)
- **Classification**: `CONFIRMED` (`Two-Way WhatsApp Release` `PROPOSED`)
- **Preconditions**: Monthly PDF report is approved and generated (`WF-034`); member has active WhatsApp opt-in consent.
- **Step-by-Step Process**:
  1. From the approved monthly report screen (`MOD-25`) on the private website, trainer clicks **Send Report via WhatsApp**.
  2. System verifies member's `Active` status, WhatsApp consent, and report `Approved` status.
  3. System constructs the approved monthly summary WhatsApp template and attaches the PDF directly as a WhatsApp document or appropriately protected report attachment (`PC-016`)—never requiring the member to visit the management website.
  4. System dispatches the message through the official WhatsApp Business Cloud API (`MOD-26`) and records the outbound event in `MOD-28`.
  5. Member opens and reads the monthly PDF progress report directly in WhatsApp.
- **Expected Outcome**: Member receives their trainer-approved monthly progress summary and PDF report directly via WhatsApp, with full delivery audit logging.
- **Alternative Scenarios**: Trainer downloads the PDF on the website if the member has opted out of WhatsApp and provides a printed/in-person copy.
- **Error / Exception Handling**: Sending is blocked if the report is still `Draft` or member has withdrawn WhatsApp consent; API delivery failures route to `WF-039`.
- **Relevant Features & Requirements**: `MOD-25`, `MOD-15`, `MOD-26`, `MOD-28`; `FR-REP-005`, `FR-WA-002`, `FR-WA-004`.

---

### Workflow 36 (`WF-036`): Send Daily WhatsApp Workout and Diet
- **Primary User**: System (Automated Scheduler; Owner configures, Trainer monitors on Website)
- **Classification**: `CONFIRMED` (`Two-Way WhatsApp Release` `PROPOSED`)
- **Preconditions**: Official WhatsApp Business Cloud API configured and templates approved (`PC-012`); member is `Active`, has valid WhatsApp opt-in consent, and has active workout/diet plans.
- **Step-by-Step Process**:
  1. Automated scheduler triggers at the configured sending time in the gym/member time zone (`PC-014`).
  2. System identifies all active, consented members due for daily messages and checks `MOD-28` to prevent duplicate sends for the same date/message type.
  3. System formats the approved WhatsApp template payloads containing today's workout summary, demonstration photos/videos or public demonstration links (`PC-015`), and daily diet plan (Veg/Non-Veg).
  4. System dispatches messages via the official WhatsApp Business Cloud API.
  5. System records each outbound message in `MOD-28` and updates delivery status (`Sent`, `Delivered`, `Read`, or `Failed`) via webhook callbacks.
- **Expected Outcome**: Consented members receive timely, non-duplicated daily workout and diet guidance directly on WhatsApp.
- **Alternative Scenarios**: On a `Scheduled rest day` or `Approved leave`, system sends a rest/recovery notice or diet-only message per configured template rules (`PC-014`).
- **Error / Exception Handling**: API errors or invalid phone numbers log `Failed` status with error details in `MOD-28` and trigger `WF-039`.
- **Relevant Features & Requirements**: `MOD-26`, `MOD-15`, `MOD-28`, `MOD-29`; `FR-WA-001`, `FR-WA-002`, `FR-WA-003`, `FR-WA-004`.

---

### Workflow 37 (`WF-037`): Incoming WhatsApp Message Validation
- **Primary User**: System (Automated Two-Way WhatsApp Processor)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member has been identified via verified WhatsApp number (`WF-015`); incoming text, interactive selection, or media payload is received.
- **Step-by-Step Process**:
  1. System determines the member's intent or active conversation step (holiday request, workout set completion, actual weight/reps, body weight submission, or monthly progress photo).
  2. System checks payload completeness and business rules:
     - Holiday date: valid calendar format and non-duplicate.
     - Workout completion: matches assigned exercises/sets; numeric weight >= 0, reps >= 0, duration > 0 within sanity limits.
     - Body weight: realistic numeric weight value (`kg`).
     - Progress photo: valid image format, member consent confirmed, and angle (`Front`, `Side`, `Back`) specified or prompted (`WF-028`).
  3. If validation passes (and any required confirmation step succeeds), system saves the validated record to the database, logs status `Processed` in `MOD-28`, and sends a confirmation reply.
  4. If validation fails or required details are missing, system routes to `WF-038`.
- **Expected Outcome**: Only clean, validated, member-attributed data enters core fitness and attendance tables.
- **Alternative Scenarios**: System uses multi-step conversational state (or interactive buttons/lists where supported) to collect missing fields step by step rather than requiring everything in one message.
- **Error / Exception Handling**: Transient database/storage failure logs error internally, avoids marking `Processed`, and sends a polite retry prompt without corrupting state.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-26`, `MOD-28`; `FR-WA-005`, `FR-WA-007`.

---

### Workflow 38 (`WF-038`): Invalid or Unrecognised WhatsApp Response Handling
- **Primary User**: System & Gym Member (via WhatsApp; visible to Trainer on Website)
- **Classification**: `CONFIRMED`
- **Preconditions**: Incoming WhatsApp message is from an unrecognised number (`WF-015`), contains incomplete/invalid data (`WF-037`), or cannot be parsed reliably.
- **Step-by-Step Process**:
  1. System detects invalid values (e.g., `"weight abc kg"`, negative reps, invalid date `"32/13"`), ambiguous intent, or missing required context (e.g., photo sent without angle label).
  2. System **does not save** invalid values into workout, weight, attendance, or holiday records.
  3. System logs the inbound message in `MOD-28` with status `Needs Clarification` (or `Unrecognised`).
  4. System replies to the member via WhatsApp with a clear, polite clarification prompt or structured interactive options (e.g., `"Please reply with your weight in kg, for example: 78.5"` or buttons for `Front` / `Side` / `Back`).
  5. If repeated clarification attempts still fail, system flags the conversation in the Trainer's website inbox (`MOD-28`) for human trainer follow-up.
- **Expected Outcome**: Corrupt records are prevented while members receive helpful guidance to complete their submission over WhatsApp.
- **Alternative Scenarios**: For an unrecognised phone number not registered to any active member, system responds according to configured unknown-sender policy (`PC-024`) without exposing any gym member data.
- **Error / Exception Handling**: Rate limits or loops are prevented by capping automated clarification retries per message thread before flagging for trainer review.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-28`, `MOD-02`; `FR-WA-006`, `FR-WA-007`, `FR-WA-008`.

---

### Workflow 39 (`WF-039`): Failed WhatsApp Message Handling
- **Primary User**: Owner or Authorised Trainer (on Private Website)
- **Classification**: `CONFIRMED` (`Two-Way WhatsApp Release` `PROPOSED`)
- **Preconditions**: One or more outgoing WhatsApp messages recorded `Failed` status in `MOD-28` (or an inbound media download from WhatsApp API failed).
- **Step-by-Step Process**:
  1. User sees a failed message alert on the private Website Dashboard (`MOD-02`) or opens **Notifications & Message History (`MOD-28`)** filtered by `Failed`.
  2. User inspects the failure details returned by the official WhatsApp Cloud API (e.g., invalid mobile number format, 24-hour window expired requiring approved template, member WhatsApp unavailable, temporary API rate limit/outage, or expired media download link).
  3. If the issue is an incorrect member mobile number, user updates the number (`WF-004`) first; if a 24-hour window closed, system uses an approved Meta template where applicable.
  4. User clicks **Retry** on the failed message record (or requests member re-send if inbound media expired).
  5. System verifies no duplicate succeeded message already exists for that window, re-submits via WhatsApp Business Cloud API, and logs the retry attempt and updated status.
- **Expected Outcome**: Failed communications are diagnosed, corrected, and retried cleanly without duplicate spam.
- **Alternative Scenarios**: If a member permanently blocks WhatsApp or withdraws consent, trainer updates WhatsApp consent on the member's website profile (`WF-004`).
- **Error / Exception Handling**: If retry fails again due to Meta template rejection or account billing/quota issue, system highlights the configuration error for the Owner (`MOD-29`).
- **Relevant Features & Requirements**: `MOD-28`, `MOD-26`, `MOD-15`, `MOD-02`, `MOD-03`; `FR-WA-004`, `FR-WA-009`, `NFR-REL-002`.

---

### Workflow 40 (`WF-040`): Member Subscription Expires
- **Classification**: `CONFIRMED` / `PROPOSED`
- **Primary User**: System (Scheduled Subscription Expiry Job) / Gym Owner / Authorised Gym Trainer
- **Preconditions**: Active member record has a recorded `subscription_end_date` that is earlier than or equal to the current gym business date (`Asia/Kolkata` `PROPOSED`), with no renewal recorded.
- **Step-by-Step Process**:
  1. Daily scheduled background job inspects active members whose `subscription_end_date` has passed.
  2. System checks whether a renewal or new subscription period has already been entered on the website.
  3. If no renewal exists, system transitions the member out of `ACTIVE` status into `INACTIVE` / `ARCHIVED` (`WF-042`).
  4. System records the expiry trigger and triggers cessation of active daily automation.
  5. Member is surfaced on the Owner/Trainer website under expired/archived subscriptions rather than active daily rosters.
- **Expected Outcome**: Expired memberships do not continue receiving routine daily workout or diet messages indefinitely.
- **Alternative Scenarios**: If the member renews on the same day or trainer extends the end date before the job runs, status remains `ACTIVE`.
- **Error / Exception Handling**: If the gym has a grace-period rule before expiry transition (pending operational confirmation), expiry checks honour the configured setting; job failures are logged for admin review.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-03`, `MOD-26`; `FR-RET-001`, `FR-MEM-003`.

---

### Workflow 41 (`WF-041`): Member Subscription Is Manually Discontinued
- **Classification**: `CONFIRMED`
- **Primary User**: Gym Owner / Authorised Gym Trainer
- **Preconditions**: User is authenticated on the private website with permission to manage the target active member.
- **Step-by-Step Process**:
  1. Staff opens the member's profile on the private management website.
  2. Staff selects **Discontinue Subscription** and enters/confirms the `discontinued_at` date and optional discontinuation reason.
  3. System asks for explicit confirmation that daily WhatsApp automation will stop and retention countdown will start (or follow `PC-026` anchor rule).
  4. Staff confirms the action.
  5. System invokes automatic archival (`WF-042`) and logs the status change in staff audit logs (`MOD-29`).
- **Expected Outcome**: Member subscription is formally discontinued in a controlled, auditable way without destroying historical fitness records immediately.
- **Alternative Scenarios**: If a member temporarily pauses for a short holiday rather than discontinuing, staff records approved leave/holidays (`WF-014`–`WF-016`) instead of discontinuing membership.
- **Error / Exception Handling**: Attempting to discontinue an already `DELETED` or `ARCHIVED` profile is rejected with an informative status message.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-03`, `MOD-29`; `FR-RET-001`, `FR-MEM-003`.

---

### Workflow 42 (`WF-042`): Member Is Automatically Archived
- **Classification**: `CONFIRMED`
- **Primary User**: System (Lifecycle Transition Handler)
- **Preconditions**: Either `WF-040` (subscription expiry) or `WF-041` (manual discontinuation) has occurred.
- **Step-by-Step Process**:
  1. System updates `membership_status` to `INACTIVE` / `ARCHIVED` and records `archived_at`.
  2. System removes the member from default active-member lists and daily trainer queues.
  3. System disables future scheduled daily workout and diet WhatsApp sends (`MOD-26`) and cancels pending non-essential routine workout reminders.
  4. System blocks new workout or diet plan assignments while archived.
  5. System ensures any subsequent routine inbound WhatsApp progress message from this number is not saved as active-member daily performance data.
  6. System calculates `deletion_scheduled_at` (`WF-043`) and records `deletion_status = PENDING_DELETION` (unless blocked by a legal hold `WF-054`).
- **Expected Outcome**: Member stops active automation cleanly and enters restricted archive state with all historical data intact during retention.
- **Alternative Scenarios**: If a monthly report generated prior to discontinuation is already queued for trainer review, trainer may review whether to close or issue the final summary manually before archiving locks routine sends.
- **Error / Exception Handling**: If cancelling pending WhatsApp jobs partially fails, system marks the member archived first (gatekeeper check before send prevents dispatch) and logs cleanup retry.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-26`, `MOD-28`; `FR-RET-001`, `FR-WA-001`, `FR-WA-005`.

---

### Workflow 43 (`WF-043`): Member Enters Retention Period
- **Classification**: `CONFIRMED` Lifecycle / `PROPOSED` 90-Day Default (`PENDING APPROVAL` `PC-025`, `PC-026`)
- **Primary User**: System (Retention Policy Engine)
- **Preconditions**: Member has entered `ARCHIVED` state (`WF-042`) and an active central retention policy exists (`PROPOSED` 90 days, `PENDING APPROVAL` `PC-025`).
- **Step-by-Step Process**:
  1. System reads the currently approved retention duration (`retention_period_days`, `PROPOSED` default: 90 days — `PENDING APPROVAL`, `PC-025`) and the configured countdown anchor (`subscription_end_date` vs. `discontinued_at` — `PENDING APPROVAL`, `PC-026`).
  2. System computes `deletion_scheduled_at` and stores it against the member lifecycle record.
  3. System exposes remaining retention days, archive date, and `PENDING_DELETION` status on the restricted archive view.
  4. All existing workouts, strength history, weights, body measurements, monthly photographs, and PDF reports remain preserved during the retention window.
- **Expected Outcome**: Exact retention countdown and scheduled permanent deletion date are transparently tracked for every archived member.
- **Alternative Scenarios**: If an administrator updates the approved central retention policy (`PC-025`) with prospective rules, newly archived members use the active policy version.
- **Error / Exception Handling**: If no retention policy is configured/approved, system raises a configuration alert for the Owner and does not schedule unapproved automatic deletion.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-29`; `FR-RET-001`, `FR-RET-002`, `FR-RET-006`.

---

### Workflow 44 (`WF-044`): Trainer Views Archived Member
- **Classification**: `PENDING APPROVAL` (`PC-030`: Owner only vs. Owner + Authorised Trainers)
- **Primary User**: Gym Owner / Authorised Gym Trainer (subject to `PC-030` confirmation)
- **Preconditions**: User is logged into the private website and authorised to view archived members (`PC-030`: Owner only vs. Owner + Authorised Trainers).
- **Step-by-Step Process**:
  1. Staff opens the **Archived Members** view inside Member Management (`MOD-03` / `MOD-30`).
  2. System enforces role/scope authorisation (`FR-AUTH-002`, `PC-003`, `PC-030`).
  3. Staff searches or selects an archived member.
  4. Website displays read-only historical workouts, strength history, weights, measurements, progress photographs, previous PDF reports, plus lifecycle metadata (`membership_status`, `subscription_end_date`, `archived_at`, `deletion_scheduled_at`, remaining retention days, `deletion_status`).
  5. Editing routines, assigning plans, or scheduling daily WhatsApp messages remains blocked while archived.
- **Expected Outcome**: Authorised staff can inspect historical records and retention countdowns safely during the archive window without polluting active rosters.
- **Alternative Scenarios**: If `PC-030` restricts archive viewing to Gym Owner only, trainers see an access-denied or hidden archive view and escalate reactivation/review requests to the Owner.
- **Error / Exception Handling**: Unauthorised URL access returns HTTP 403 Forbidden and is audit-logged (`NFR-SEC-002`).
- **Relevant Features & Requirements**: `MOD-30`, `MOD-03`, `MOD-29`; `FR-RET-001`, `FR-RET-006`, `NFR-SEC-002`.

---

### Workflow 45 (`WF-045`): Member Rejoins During Retention Period
- **Classification**: `CONFIRMED`
- **Primary User**: Returning Gym Member (in person / WhatsApp) & Gym Owner / Authorised Gym Trainer
- **Preconditions**: Former member whose subscription discontinued is still inside the retention window (`status = ARCHIVED / PENDING_DELETION`) and permanent deletion (`WF-049`) has not completed.
- **Step-by-Step Process**:
  1. Former member contacts the gym (in person or via WhatsApp) to rejoin.
  2. Owner or Trainer searches the Archived Members directory using the member's registered WhatsApp number (`E.164`) or member code.
  3. System locates the existing archived profile and shows subscription end date, archive date, and scheduled deletion date.
  4. Staff verifies identity (full name, mobile number, DOB/age) to confirm the returning person is the same individual.
  5. Staff proceeds to **Reactivate Member** (`WF-046`).
- **Expected Outcome**: Returning member is matched to their preserved profile rather than creating a duplicate member record.
- **Alternative Scenarios**: If permanent deletion (`WF-049`–`WF-051`) has already completed, no personal profile exists to restore; staff registers the person as a new member (`WF-003`) without promising restoration of purged records.
- **Error / Exception Handling**: If the returning person uses a brand-new WhatsApp number, staff verifies identity with previous details and updates `whatsapp_number_e164` upon reactivation with audit logging.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-03`; `FR-RET-004`, `FR-MEM-001`, `FR-MEM-002`.

---

### Workflow 46 (`WF-046`): Trainer Reactivates Existing Member
- **Classification**: `CONFIRMED`
- **Primary User**: Gym Owner / Authorised Gym Trainer
- **Preconditions**: Archived member profile verified in `WF-045` and deletion is not currently completed (`deletion_status != COMPLETED`).
- **Step-by-Step Process**:
  1. Staff clicks **Reactivate Membership** on the archived member profile.
  2. Staff enters the new `subscription_start_date`, `subscription_end_date`, updated health/fitness assessment if changed, and reconfirms WhatsApp opt-in consent (`MOD-03`).
  3. System triggers cancellation of any scheduled deletion (`WF-047`).
  4. System transitions `membership_status` back to `ACTIVE`, clears `archived_at` / `discontinued_at` active-block flags (preserving historical lifecycle log), and writes a reactivation entry (`member_reactivation_history`).
  5. Previous workout logs, strength history, weights, body measurements, monthly photographs, and reports remain intact.
  6. Trainer assigns an appropriate workout plan (`WF-006`/`WF-007`) and diet plan (`WF-008`/`WF-009`), and daily WhatsApp communication resumes according to consent.
- **Expected Outcome**: Member returns seamlessly to active gym training with all historical progress preserved and zero duplicate profile.
- **Alternative Scenarios**: If a deletion worker job was in `PROCESSING` lock at that exact moment, reactivation is blocked until the job finishes or fails safely; once `COMPLETED`, reactivation is impossible (`WF-045`).
- **Error / Exception Handling**: Validation rejects missing subscription dates or unverified WhatsApp consent; failed reactivation leaves member safely archived and logs the error.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-03`, `MOD-07`, `MOD-09`, `MOD-26`; `FR-RET-004`, `FR-MEM-003`, `FR-MEM-004`.

---

### Workflow 47 (`WF-047`): Scheduled Deletion Is Cancelled
- **Classification**: `CONFIRMED`
- **Primary User**: System (Lifecycle / BullMQ Cancellation Handler)
- **Preconditions**: `WF-046` reactivation is initiated (or an authorised legal retention hold `WF-054` is applied) while `deletion_status` is `PENDING` / `SCHEDULED`.
- **Step-by-Step Process**:
  1. System locates the pending `deletion_jobs` record and queued BullMQ job for the member.
  2. System removes/revokes the queued BullMQ job safely inside the lifecycle transaction.
  3. System updates `deletion_status` to `NOT_SCHEDULED` (on reactivation) or `HOLD_APPLIED` (on legal hold) and clears `deletion_scheduled_at` on reactivation.
  4. System records the cancellation event and timestamp in the audit log (`MOD-29`).
- **Expected Outcome**: Member's preserved data is protected from unintended background permanent deletion.
- **Alternative Scenarios**: As an extra safety guard, even if a queued worker wakes up later, `WF-049` always re-checks live DB `membership_status` and `legal_retention_holds` before touching any record or file.
- **Error / Exception Handling**: If BullMQ queue removal fails transiently, DB state (`membership_status = ACTIVE`) still prevents execution by the worker's pre-flight check, and queue cleanup is logged.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-29`; `FR-RET-004`, `FR-RET-002`.

---

### Workflow 48 (`WF-048`): Retention Period Expires
- **Classification**: `CONFIRMED` (`Retention Duration` `PENDING APPROVAL` `PC-025`)
- **Primary User**: System (Daily Retention Scanner Job)
- **Preconditions**: Archived member has `deletion_status = PENDING_DELETION` and `deletion_scheduled_at <= CURRENT_TIMESTAMP`.
- **Step-by-Step Process**:
  1. Daily scheduled Redis + BullMQ scanner queries archived members whose `deletion_scheduled_at` has been reached.
  2. System verifies the member has NOT been reactivated (`membership_status` is still archived/inactive).
  3. System checks `legal_retention_holds` (`WF-054`) to verify no legal hold applies.
  4. If eligible and no active `PROCESSING` job exists (duplicate-job prevention), system enqueues/triggers the permanent deletion job (`WF-049`).
- **Expected Outcome**: Eligible expired retention accounts enter controlled permanent deletion without duplicate jobs.
- **Alternative Scenarios**: If an optional advance WhatsApp notice (`WF-056`, `PENDING APPROVAL`) has not yet completed its configured lead time, deletion remains queued until lead time passes.
- **Error / Exception Handling**: Scanner failures alert the administrator without dropping pending eligible members; subsequent runs pick them up idempotently.
- **Relevant Features & Requirements**: `MOD-30`; `FR-RET-002`, `FR-RET-005`, `FR-RET-006`.

---

### Workflow 49 (`WF-049`): Automatic Deletion Begins
- **Classification**: `CONFIRMED` / `PROPOSED` (Redis + BullMQ Worker)
- **Primary User**: System (Redis + BullMQ Permanent Deletion Worker)
- **Preconditions**: Member passed eligibility checks in `WF-048`.
- **Step-by-Step Process**:
  1. Worker acquires an atomic `PROCESSING` lock on the member's deletion job so no concurrent worker can process the same member twice.
  2. Worker performs a final live re-check of `membership_status` (must be archived), `deletion_scheduled_at <= NOW()`, and absence of active legal holds (`WF-054`).
  3. Worker builds a deterministic **deletion manifest** listing all private object storage keys (`WF-051`) and PostgreSQL child tables owned by that member (`WF-050`), explicitly excluding shared `exercise_media`, `workout_templates`, `diet_templates`, and exempt legal/accounting records (`PC-031`, `PC-033`).
  4. Worker proceeds to private cloud file deletion (`WF-051`) followed by database deletion (`WF-050`).
- **Expected Outcome**: Permanent deletion runs safely under an idempotent lock with zero risk to shared gym templates or active/held members.
- **Alternative Scenarios**: If live pre-check finds recent reactivation (`WF-046`) or legal hold (`WF-054`), worker aborts cleanly and updates job status to `CANCELLED` / `HOLD`.
- **Error / Exception Handling**: If lock acquisition fails because another worker already holds `PROCESSING`, worker exits without duplicating work (`WF-052`).
- **Relevant Features & Requirements**: `MOD-30`; `FR-RET-002`, `FR-RET-003`, `FR-RET-005`.

---

### Workflow 50 (`WF-050`): Member's Database Records Are Deleted
- **Classification**: `CONFIRMED` / `PROPOSED`
- **Primary User**: System (Permanent Deletion Worker)
- **Preconditions**: Deletion worker holds `PROCESSING` lock (`WF-049`) and private storage files for the member have been deleted (`WF-051`) or verified absent.
- **Step-by-Step Process**:
  1. Inside an explicit PostgreSQL transaction, system deletes member-owned records in dependency-safe order (never relying on uncontrolled broad cascades across shared tables):
     - Member-specific workout plans (`member_workout_exercises`, `member_workout_days`, `member_workout_assignments`)
     - Member-specific diet assignments (`member_diet_assignments`)
     - Workout performance & calorie records (`workout_set_logs`, `workout_sessions`, `strength_history`, `calorie_estimates`)
     - Attendance, leave requests, weights, measurements (`attendance`, `leave_requests`, `weight_logs`, `body_measurements`)
     - Progress photo metadata, monthly analysis, trainer remarks, monthly PDF metadata (`progress_photos`, `monthly_analysis`, `trainer_remarks`, `monthly_reports`)
     - Member-related WhatsApp messages, media references, webhook payloads containing member PII (`whatsapp_messages`, `whatsapp_media`, member-linked PII payloads in `whatsapp_webhook_events`)
     - Member profile, goals, health records, consents, reactivation history (`member_goals`, `member_health_records`, `member_consents`, `member_reactivation_history`, `members` PII fields or row)
  2. System preserves shared gym tables (`exercises`, `exercise_media`, `workout_templates`, `diet_templates`).
  3. System updates deletion job status to `COMPLETED` and writes a **minimal non-PII deletion audit record** (`deletion_audit_logs`: member UUID/tombstone reference, completion timestamp, policy ID, purged counts, zero name/phone/health PII).
  4. System invalidates any application/Redis cache keys referencing that member.
- **Expected Outcome**: All eligible member personal records are permanently removed from PostgreSQL while leaving shared gym templates, exercise library, and non-PII audit/reconciliation logs intact.
- **Alternative Scenarios**: If a specific record category is subject to an approved legal/financial exception (`WF-054`), that separated record remains untouched while fitness/health/photo/WhatsApp PII is purged.
- **Error / Exception Handling**: Any SQL error rolls back the DB transaction, prevents marking `COMPLETED`, transitions the job to `FAILED` (`WF-052`), and schedules safe retry.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-29`; `FR-RET-002`, `NFR-SEC-005`.

---

### Workflow 51 (`WF-051`): Member's Private Media Files Are Deleted
- **Classification**: `CONFIRMED` / `PROPOSED`
- **Primary User**: System (File Deletion Service inside Deletion Worker)
- **Preconditions**: Deletion worker holds `PROCESSING` lock (`WF-049`) and has collected all member-owned storage object keys from `progress_photos`, `monthly_reports`, `whatsapp_media`, and any member-specific uploaded videos.
- **Step-by-Step Process**:
  1. File deletion service validates every object key against allowed member-owned storage prefixes (e.g., `member-progress-photos/{member_id}/...`, `member-reports/{member_id}/...`, `whatsapp-inbound-media/{member_id}/...`).
  2. Service explicitly rejects any key inside shared exercise library prefixes (e.g., `exercise-media/`).
  3. Service issues permanent delete API calls to private cloud object storage for every file in the manifest.
  4. Service confirms deletion (treating already-deleted/404 objects idempotently on retry) and records purged file counts before database row deletion (`WF-050`) completes.
- **Expected Outcome**: Actual private photographs, member videos, WhatsApp media copies, and PDF report files are permanently removed from cloud storage—not merely detached in the database—while shared exercise demonstrations remain untouched.
- **Alternative Scenarios**: If a member had zero uploaded photos or PDFs, storage purge step records `0` files deleted and proceeds cleanly to `WF-050`.
- **Error / Exception Handling**: If cloud storage returns an error for any file, service marks the deletion job `FAILED` (`WF-052`) so remaining files and DB records are not prematurely marked `COMPLETED`.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-06`, `MOD-22`, `MOD-25`; `FR-RET-003`, `FR-RET-005`, `NFR-SEC-003`.

---

### Workflow 52 (`WF-052`): Deletion Process Fails
- **Classification**: `CONFIRMED` / `PROPOSED`
- **Primary User**: System (Deletion Worker Error Handler)
- **Preconditions**: An unexpected failure occurs during `WF-051` (private storage deletion) or `WF-050` (database transaction).
- **Step-by-Step Process**:
  1. Worker catches the failure and ensures `deletion_status` is set to `FAILED` (NEVER `COMPLETED`).
  2. Worker increments `retry_count`, saves non-sensitive failure diagnostics (error code/message, failed step: storage vs. DB), and preserves remaining deletion manifest state so retries remain idempotent.
  3. If `retry_count` is below the configured maximum retry threshold, BullMQ schedules an automatic exponential-backoff retry.
  4. If retries are exhausted, worker creates a high-priority admin monitoring alert (`WF-053`).
- **Expected Outcome**: Failed deletions are never silently ignored or falsely marked complete, and duplicate destructive side-effects are avoided on retry.
- **Alternative Scenarios**: If a member is reactivated while the job sits in `FAILED` awaiting review (and before completion), staff reviews whether partial files were already deleted before deciding whether reactivation with preserved history is still possible (`WF-053`).
- **Error / Exception Handling**: Unhandled worker crashes trigger BullMQ stalled-job recovery without leaving a permanent zombie `PROCESSING` lock.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-29`; `FR-RET-005`, `FR-RET-006`, `NFR-REL-001`.

---

### Workflow 53 (`WF-053`): Administrator Reviews Failed Deletion
- **Classification**: `CONFIRMED` / `PROPOSED`
- **Primary User**: Gym Owner (or Authorised Admin Staff)
- **Preconditions**: One or more deletion jobs have status `FAILED` and appear in the Owner's Retention & Deletion Monitoring dashboard (`MOD-30`).
- **Step-by-Step Process**:
  1. Owner opens **Retention & Deletion Monitoring** on the private management website.
  2. Dashboard lists scheduled deletions, completed count, held accounts, and `FAILED` deletion jobs with failure step (`STORAGE` vs. `DATABASE`), timestamp, and retry count.
  3. Owner inspects the failure reason (e.g., temporary cloud storage credential error, network outage, unexpected FK lock).
  4. After resolving the underlying operational issue, Owner triggers **Retry Deletion Job** via an authenticated owner-only control.
  5. System re-queues the idempotent deletion job (`WF-049`–`WF-051`) and updates status to `COMPLETED` once clean.
- **Expected Outcome**: Administrators have full operational visibility into deletion failures and a safe recovery path until permanent purge succeeds.
- **Alternative Scenarios**: If investigation reveals a legitimate legal reason the record should not be deleted, Owner applies a Legal Retention Hold (`WF-054`) instead of retrying deletion.
- **Error / Exception Handling**: Triggering a manual retry while a job is already `PROCESSING` or `COMPLETED` is blocked with a clear validation error.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-02`, `MOD-29`; `FR-RET-005`, `FR-RET-006`.

---

### Workflow 54 (`WF-054`): Legal Retention Exception
- **Classification**: `EXCEPTION` (`PENDING APPROVAL` `PC-031`, `PC-033`)
- **Primary User**: Authorised Administrator (Gym Owner — pending confirmation `PC-031`)
- **Preconditions**: A member record (or specific separated financial/legal category if ever handled, `PC-033`) requires retention beyond the standard retention period due to a legitimate legal obligation, dispute, or compliance hold (`EXCEPTION`).
- **Step-by-Step Process**:
  1. Authorised Owner opens the archived member record (or deletion schedule queue) on the private management website.
  2. Owner selects **Apply Legal Retention Exception / Hold**, specifies the legal category/reason, optional review date, and approval reference (`PC-031`).
  3. System creates an active `legal_retention_holds` record and sets `deletion_status = HOLD_APPLIED`.
  4. If a BullMQ deletion job was scheduled, system cancels it (`WF-047`).
  5. System records the hold creation in staff audit logs (`MOD-29`).
  6. Subsequent daily deletion scanners (`WF-048`) skip held records automatically until an authorised person explicitly lifts the hold.
- **Expected Outcome**: Legally required or exception-protected records are never overwritten or purged by a generic 90-day timer, and non-fitness accounting records (if any, `PC-033`) remain separated from fitness/health purges.
- **Alternative Scenarios**: When the legal obligation ends, the authorised approver lifts the hold; the system then recalculates or immediately queues permanent deletion according to policy.
- **Error / Exception Handling**: Non-owner trainers cannot unilaterally lift a legal hold unless explicitly permitted under `PC-031`.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-29`; `FR-RET-002`, `FR-RET-006`, `NFR-SEC-002`.

---

### Workflow 55 (`WF-055`): Backup Restoration and Deletion Reconciliation
- **Classification**: `PROPOSED` (`PENDING APPROVAL` `PC-032`)
- **Primary User**: Gym Owner / System Operations Engineer (Backend Deployment & Recovery)
- **Preconditions**: An older PostgreSQL or object storage backup snapshot must be restored following an infrastructure failure, accidental corruption, or disaster recovery event. Backup snapshots follow a defined finite retention window (`PENDING APPROVAL`, `PC-032`).
- **Step-by-Step Process**:
  1. Operations restores the target PostgreSQL snapshot into an isolated staging/recovery state **before** exposing traffic or starting outbound BullMQ workers.
  2. Operations loads the preserved **non-PII Deletion Reconciliation Registry** (`deletion_audit_logs` / external protected deletion ledger maintained alongside backups) listing all `member_id` UUIDs permanently deleted up to the present date.
  3. Reconciliation process identifies any `member_id` present in the restored older backup snapshot that appears in the deletion ledger as already permanently deleted.
  4. Reconciliation automatically purges those resurrected member records (`WF-050`) and verifies their private storage files remain absent (`WF-051`) before activating the restored database.
  5. System notes explicitly in recovery logs that messages/media already delivered to a member's own WhatsApp device or retained independently by Meta cannot be deleted remotely (`NFR-SEC-005`).
- **Expected Outcome**: Restoring a point-in-time backup never accidentally resurrects permanently deleted members back into active or archived views.
- **Alternative Scenarios**: Routine restore drills in staging validate reconciliation behaviour prior to production launch.
- **Error / Exception Handling**: Production API and BullMQ WhatsApp workers remain paused in maintenance mode if reconciliation fails, preventing accidental outbound WhatsApp contact with previously deleted members.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-29`; `NFR-REL-001`, `NFR-SEC-005`.

---

### Workflow 56 (`WF-056`): Advance WhatsApp Deletion Notification (`PENDING APPROVAL`)
- **Classification**: `PENDING APPROVAL` (`PC-027`, `PC-028`, `PC-029`)
- **Primary User**: System (Scheduled Notification Job) & Archived Gym Member (WhatsApp)
- **Preconditions**: Feature is enabled by Owner (`PC-027` confirmed), configured lead-time days before `deletion_scheduled_at` (`PC-028`) and repeat rules (`PC-028`) are defined, member has valid WhatsApp opt-in, and Meta-approved template exists.
- **Step-by-Step Process**:
  1. Daily retention notification job checks archived members approaching `deletion_scheduled_at` within the Owner-approved lead window (e.g., X days prior — `PC-028`, `PENDING APPROVAL`).
  2. System verifies the member has not reactivated, has no legal hold preventing notice, and has not already received the maximum allowed advance notifications.
  3. System sends an approved WhatsApp notification (e.g., Marathi/preferred language `PC-013` advising that membership has ended and historical data is scheduled for removal after the retention window, inviting them to contact the gym if they wish to rejoin).
  4. System logs delivery status (`MOD-28`).
  5. If the member visits/contacts the gym to rejoin before deletion, trainer follows `WF-045`–`WF-046`; if extension requests are permitted (`PC-029`, `PENDING APPROVAL`), trainer handles extension per Owner rule.
- **Expected Outcome**: Where approved by the Owner, former members receive transparent advance notice before permanent deletion and a chance to rejoin cleanly during retention.
- **Alternative Scenarios**: If the Owner declines advance notifications (`PC-027 = No`), this workflow remains disabled and routine silence is maintained throughout the archive period.
- **Error / Exception Handling**: If WhatsApp delivery fails (e.g., user blocked business number or number disconnected), system logs delivery failure without crashing or blocking scheduled permanent deletion when the retention period expires.
- **Relevant Features & Requirements**: `MOD-30`, `MOD-26`, `MOD-28`; `FR-RET-007`, `FR-WA-001`, `FR-WA-004`.
