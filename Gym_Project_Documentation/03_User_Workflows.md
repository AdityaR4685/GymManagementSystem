# 03. User Workflows — Gym Management and Fitness Progress Tracking System

## 1. Document Information

| Field | Details |
|---|---|
| **Document Title** | User Workflows — Gym Management and Fitness Progress Tracking System |
| **Document ID** | GMS-WFL-003 |
| **Version** | 1.0 |
| **Preparation Date** | 2026-12-23 |
| **Status** | Draft – Pending Client Approval |
| **Prepared By** | Senior Business Analyst & Software Project Manager (Two-Developer Commercial Project Team) |
| **Reference Documents** | [01_Requirements.md](file:///d:/gym_management_system/Gym_Project_Documentation/01_Requirements.md), [02_Features.md](file:///d:/gym_management_system/Gym_Project_Documentation/02_Features.md) |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-12-23 | Project Team (BA/PM) | Initial 34-workflow specification and Mermaid process diagrams aligned with SRS and Feature Catalogue. |

---

## 2. Key Process Flowcharts (Mermaid Diagrams)

### 2.1 New Member Onboarding Flow (`WF-003`, `WF-011`)

```mermaid
flowchart TD
    A["Owner or Trainer Opens Add New Member Form"] --> B["Enter Personal Details, Goal, Level, Food Preference & Health Info"]
    B --> C["Record Initial Weight, Measurements, Initial Photos & WhatsApp Consent"]
    C --> D{"Validation & Duplicate Mobile Check Passed?"}
    D -- "No" --> E["Display Field Validation or Duplicate Warning"]
    E --> B
    D -- "Yes" --> F["Create Member Profile and Baseline Historical Records"]
    F --> G{"Is Member a Beginner?"}
    G -- "Yes" --> H["Assign 15-Day Beginner Programme"]
    G -- "No" --> I["Assign Goal-Based Workout Template & Diet Plan"]
    H --> J["Enable Member Personal Page Access and Opted-In WhatsApp Messages"]
    I --> J
```

### 2.2 Workout Assignment and Customisation Flow (`WF-006`, `WF-007`)

```mermaid
flowchart TD
    A["Trainer Selects Member Profile"] --> B{"Assignment Method"}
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
    J --> K["Display Updated Workout on Member Personal Page"]
```

### 2.3 Member Holiday Request and Schedule Adjustment Flow (`WF-014`, `WF-015`, `WF-016`)

```mermaid
flowchart TD
    A["Member Opens Personal Page"] --> B["Select Holiday Date(s) and Submit Request"]
    B --> C["System Saves Request as Pending and Alerts Trainer Dashboard"]
    C --> D["Trainer Reviews Holiday Request"]
    D --> E{"Approve Holiday?"}
    E -- "Rejected" --> F["Update Request Status to Rejected with Remarks"]
    F --> G["Member Views Rejected Status on Personal Page"]
    E -- "Approved" --> H["Mark Date(s) as Approved Leave in Attendance"]
    H --> I["System Detects Missed Workouts and Suggests Schedule Shift Respecting Recovery Rules"]
    I --> J["Trainer Reviews, Edits if Needed, and Approves Adjusted Schedule"]
    J --> K["Update Member Next Workout Schedule and Send WhatsApp Confirmation"]
```

### 2.4 Daily Workout Completion Flow (`WF-017`, `WF-018`, `WF-019`, `WF-020`, `WF-025`)

```mermaid
flowchart TD
    A["Member Accesses Personal Page"] --> B["View Today's Assigned Workout and Next Workout Status"]
    B --> C["Open Exercise Demonstration Photo or Video if Needed"]
    C --> D["Perform Exercise Set"]
    D --> E["Explicitly Tick Completed Set or Mark Skipped"]
    E --> F["Enter Actual Weight Lifted, Actual Reps, Duration and Optional Difficulty"]
    F --> G{"More Exercises or Sets Remaining?"}
    G -- "Yes" --> D
    G -- "No" --> H["Save Workout Session Log"]
    H --> I["Compute Completion Percentage and Update Exercise Performance History"]
    I --> J["Calculate Estimated Calories Burned (Clearly Labelled as Estimate)"]
    J --> K["Display Summary to Member and Trainer Dashboard"]
```

### 2.5 Strength Progression Suggestion and Trainer Approval Flow (`WF-022`, `WF-023`, `WF-024`)

```mermaid
flowchart TD
    A["Member Saves Workout Performance Logs"] --> B["System Appends Actual Weight and Reps to Exercise History"]
    B --> C["Progression Analyser Evaluates History, Completed Sets, Level, Attendance & Recovery"]
    C --> D{"Progression Criteria Met?"}
    D -- "No" --> E["Keep Current Assigned Targets Unchanged"]
    D -- "Yes" --> F["Generate Pending Progression Suggestion (Weight, Reps, Sets, or Difficulty)"]
    F --> G["Trainer Reviews Suggestion and Supporting History on Dashboard"]
    G --> H{"Trainer Decision"}
    H -- "Reject" --> I["Mark Suggestion Rejected; Plan Remains Unchanged"]
    H -- "Approve or Modify & Approve" --> J["Archive Prior Plan Version and Apply Approved Targets to Member Plan"]
    J --> K["Notify Member of Updated Workout Targets"]
```

### 2.6 Monthly Progress Analysis and Report Delivery Flow (`WF-026`, `WF-027`, `WF-029`, `WF-030`, `WF-031`, `WF-033`)

```mermaid
flowchart TD
    A["End of Month Reached or Triggered"] --> B["Trainer Uploads Front, Side, Back Monthly Photos and Body Measurements"]
    B --> C["System Compiles Attendance, Workout Completion, Strength, Body Progress, Calories & Consistency"]
    C --> D["System Generates Factual Draft Observations without Unsupported Medical Claims"]
    D --> E["Trainer Reviews Data, Edits Observations, Adds Comments & Next-Month Suggestions"]
    E --> F{"Trainer Approves Monthly Analysis?"}
    F -- "No" --> E
    F -- "Yes" --> G["Generate 12-Section Downloadable Monthly PDF Report"]
    G --> H["Trainer Triggers WhatsApp Report Delivery to Consented Member"]
    H --> I["Log Delivery Status in WhatsApp Message History"]
```

### 2.7 WhatsApp Daily Message Automation Flow (`WF-032`, `WF-034`)

```mermaid
flowchart TD
    A["Scheduled Time Window Reached in Configured Time Zone"] --> B["Query Active Members with Valid WhatsApp Consent"]
    B --> C{"Duplicate Check: Already Sent for Today's Window?"}
    C -- "Yes" --> D["Skip Member to Prevent Duplicate Dispatch"]
    C -- "No" --> E["Load Approved Daily Workout and Diet Plan Payload"]
    E --> F["Send via Official WhatsApp Business Cloud API"]
    F --> G{"API & Webhook Delivery Status"}
    G -- "Sent / Delivered / Read" --> H["Record Success Status and Timestamp in Message History"]
    G -- "Failed" --> I["Record Failure Reason in Message History and Surface Alert"]
    I --> J["Trainer or Owner Triggers Manual Retry When Ready"]
    J --> F
```

---

## 3. Detailed User Workflows (`WF-001` to `WF-034`)

---

### Workflow 1 (`WF-001`): Owner Login
- **Primary User**: Gym Owner
- **Classification**: `CONFIRMED`
- **Preconditions**: Owner account exists and is active; system is accessible via HTTPS.
- **Step-by-Step Process**:
  1. Owner navigates to the management dashboard login URL.
  2. Owner enters registered login identifier (email/username) and password.
  3. Owner submits the login form.
  4. System validates credentials against hashed password records and checks `Owner` role and `Active` status.
  5. System creates an authenticated session and redirects the Owner to the full Management Dashboard (`MOD-02`).
- **Expected Outcome**: Owner gains full access to all management, trainer, member, template, report, and settings modules.
- **Alternative Scenarios**: Owner selects "Remember session" (`PROPOSED` if enabled) or uses password reset flow if forgotten (`PROPOSED`).
- **Error / Exception Handling**: Incorrect credentials display a generic authentication error; repeated failed attempts trigger rate limiting (`PROPOSED`).
- **Relevant Features & Requirements**: `MOD-01`, `MOD-02`; `FR-AUTH-001`, `FR-AUTH-002`, `NFR-SEC-001`.

---

### Workflow 2 (`WF-002`): Trainer Login
- **Primary User**: Gym Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Trainer account has been created and activated by the Owner (`FR-AUTH-004`).
- **Step-by-Step Process**:
  1. Trainer opens the management dashboard login page.
  2. Trainer enters their assigned credentials and submits.
  3. System verifies credentials, `Trainer` role, `Active` status, and configured permission scope (`PC-003`).
  4. System opens the Trainer Dashboard scoped to permitted members and modules.
- **Expected Outcome**: Trainer can perform daily member, workout, diet, attendance, progression, and reporting operations within granted permissions.
- **Alternative Scenarios**: If the Owner configured restricted template editing or assigned-only member visibility (`PC-003`), those filters apply immediately upon login.
- **Error / Exception Handling**: If the trainer account is `Inactive`, login is denied with a clear account-disabled notice; invalid credentials show a generic error.
- **Relevant Features & Requirements**: `MOD-01`, `MOD-02`, `MOD-29`; `FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-004`, `FR-AUTH-005`.

---

### Workflow 3 (`WF-003`): Add New Member
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: User is authenticated on the management dashboard.
- **Step-by-Step Process**:
  1. User opens **Members → Add New Member**.
  2. User enters personal and physical details: full name, mobile number, joining date, age or date of birth, height, and initial body weight.
  3. User selects initial Fitness Goal (`Muscle Gain`, `Fat Loss`, or `Weight Gain`), Fitness Level, and Food Preference (`Vegetarian` or `Non-Vegetarian`).
  4. User records relevant health information (e.g., diabetes, blood pressure, conditions), allergies, dietary restrictions, and explicit health/photo/WhatsApp consent flags.
  5. User optionally records initial body measurements and uploads initial Front, Side, and Back progress photographs.
  6. User clicks **Save Member**.
  7. System validates required fields, checks for duplicate mobile numbers, creates the member profile, saves baseline weight/measurement/photo historical records, and activates personal-page access (per `PC-009`).
- **Expected Outcome**: New member profile is created with complete baseline data and ready for 15-day beginner or goal-based plan assignment.
- **Alternative Scenarios**: Initial measurements or photos may be uploaded separately shortly after registration if not taken at the desk.
- **Error / Exception Handling**: Missing mandatory fields or invalid mobile format blocks submission with inline errors; duplicate mobile numbers prompt confirmation/correction.
- **Relevant Features & Requirements**: `MOD-03`, `MOD-04`, `MOD-20`, `MOD-21`, `MOD-22`, `MOD-27`; `FR-MEM-001`, `FR-MEM-006`, `NFR-SEC-003`.

---

### Workflow 4 (`WF-004`): Edit Member Information
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Member profile exists and user has permission to view/edit the member (`PC-003`).
- **Step-by-Step Process**:
  1. User searches for the member by name or mobile number (`MOD-03`).
  2. User opens the member's unified profile and clicks **Edit Profile**.
  3. User updates permitted details (contact info, fitness level, food preference, health restrictions, WhatsApp consent, or Active/Inactive status).
  4. User clicks **Save Changes**.
  5. System updates current profile values, logs audit metadata (`PROPOSED`), and preserves all historical baseline and past records untouched.
- **Expected Outcome**: Member profile reflects updated current details while maintaining complete historical integrity.
- **Alternative Scenarios**: Deactivating a member revokes personal-page access and halts scheduled WhatsApp dispatches immediately (`FR-AUTH-005`).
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
- **Expected Outcome**: Member's active diet plan is saved without altering common diet templates and is available for WhatsApp dispatch and personal-page viewing (if enabled).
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
  5. System uploads media to private cloud object storage, links the reusable asset IDs to the exercise record, and makes the exercise available across all templates and custom plans.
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
  5. System activates the 15-day beginner schedule on the member's profile and personal page.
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

### Workflow 14 (`WF-014`): Member Requests a Holiday
- **Primary User**: Gym Member
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is active and authenticated on their personal page (`MOD-15`, `PC-009`).
- **Step-by-Step Process**:
  1. Member opens their Personal Page on mobile (`MOD-15`).
  2. Member navigates to **Holidays / Leave Request**.
  3. Member selects the desired holiday date (or date range) and enters an optional reason.
  4. Member submits the holiday request.
  5. System validates the date(s), creates a request with status `Pending`, displays the `Pending` status to the member, and adds it to the Trainer's review queue (`MOD-02`).
- **Expected Outcome**: Holiday request is submitted and visible to both member (`Pending`) and trainer (review queue).
- **Alternative Scenarios**: Member views previously submitted holiday requests and their current `Pending` / `Approved` / `Rejected` statuses.
- **Error / Exception Handling**: Duplicate request for an already requested/approved date is blocked with an informative message; invalid past-date rules follow gym configuration (`MOD-29`).
- **Relevant Features & Requirements**: `MOD-13`, `MOD-15`; `FR-ATT-002`.

---

### Workflow 15 (`WF-015`): Trainer Reviews a Holiday Request
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: At least one `Pending` member holiday request exists (`WF-014`).
- **Step-by-Step Process**:
  1. Trainer opens the **Pending Holiday Requests** queue from the Dashboard (`MOD-02`) or `MOD-13`.
  2. Trainer inspects member name, requested date(s), active workout schedule on those dates, and optional reason.
  3. Trainer clicks **Approve** or **Reject** (adding optional remarks).
  4. If **Approved**, system updates attendance for those dates to `Approved leave` (`MOD-12`) and initiates Workout Schedule Adjustment (`WF-016`).
  5. System updates request status on the member's personal page and queues a WhatsApp holiday confirmation (`MOD-26`).
- **Expected Outcome**: Holiday request receives a trainer decision, attendance is updated accurately, and the member is notified.
- **Alternative Scenarios**: If **Rejected**, attendance remains scheduled and member sees the rejection status and trainer remarks.
- **Error / Exception Handling**: Concurrent review by two trainers prevents duplicate approval by locking/checking current request status.
- **Relevant Features & Requirements**: `MOD-13`, `MOD-12`, `MOD-14`, `MOD-02`, `MOD-26`; `FR-ATT-003`, `FR-WA-002`.

---

### Workflow 16 (`WF-016`): Workout Schedule Adjustment
- **Primary User**: Owner or Authorised Trainer (Member views final result)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member has an approved holiday (`WF-015`) overlapping scheduled workout day(s).
- **Step-by-Step Process**:
  1. System identifies the exact workout session(s) missed due to the approved holiday(s).
  2. System generates one or more schedule adjustment suggestions (e.g., shifting the split sequence to resume the missed day next, while respecting muscle recovery intervals and trainer-defined scheduling rules).
  3. Trainer reviews the suggested schedule change in `MOD-14`.
  4. Trainer approves the suggested adjustment as-is, modifies specific workout days, or rejects shifting (resuming standard calendar).
  5. System saves the **Trainer-Approved** schedule update, updates the "Next Workout" indicator on `MOD-15`, and triggers an updated workout notification via WhatsApp (`MOD-26`).
- **Expected Outcome**: Member knows clearly which workout to perform next, and recovery rules are respected under trainer authority.
- **Alternative Scenarios**: Multi-day holidays trigger a re-sequenced week/split review rather than stacking missed heavy days back-to-back.
- **Error / Exception Handling**: If a proposed manual edit violates configured minimum recovery rules (e.g., consecutive heavy sessions on the same muscle group), system displays a trainer advisory warning.
- **Relevant Features & Requirements**: `MOD-14`, `MOD-13`, `MOD-15`, `MOD-26`; `FR-ATT-004`, `FR-ATT-005`, `FR-WA-002`.

---

### Workflow 17 (`WF-017`): Member Views Daily Workout
- **Primary User**: Gym Member
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is active, authenticated (`PC-009`), and has an active workout plan or 15-day beginner plan.
- **Step-by-Step Process**:
  1. Member opens their Personal Page (`MOD-15`)—either directly or via a daily WhatsApp link.
  2. System determines today's scheduled workout (accounting for any trainer-approved schedule adjustments from `WF-016`).
  3. Member views the exercise list showing exercise name, assigned sets, assigned repetitions, recommended weight (where applicable), rest duration, and instructions.
  4. System leaves all set checkboxes unticked by default (never marking anything complete merely because the page was opened).
- **Expected Outcome**: Member has a clear, mobile-ready view of today's workout and upcoming schedule.
- **Alternative Scenarios**: If today is a `Scheduled rest day` or `Approved leave`, the page displays a clear rest/holiday message and shows the date and details of the next workout.
- **Error / Exception Handling**: If no workout plan is currently assigned, display a clear message advising the member to contact their trainer.
- **Relevant Features & Requirements**: `MOD-15`, `MOD-14`, `MOD-16`; `FR-LOG-001`, `FR-LOG-002`, `FR-ATT-005`.

---

### Workflow 18 (`WF-018`): Member Views Exercise Demonstration
- **Primary User**: Gym Member
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is viewing an exercise in their daily workout (`WF-017`); exercise has attached media in `MOD-06`.
- **Step-by-Step Process**:
  1. Member taps on an exercise card or the **View Demo / Instructions** button on their Personal Page (`MOD-15`).
  2. System requests authorised access to the central Exercise Library media asset (`MOD-06`).
  3. Member views the demonstration photograph, plays the demonstration video, and reads form and safety instructions.
- **Expected Outcome**: Member understands proper exercise form and safety precautions before performing sets.
- **Alternative Scenarios**: Member opens a direct secure demonstration link received in their daily WhatsApp message (`PC-015`).
- **Error / Exception Handling**: If a video is temporarily unavailable or slow on mobile data, fallback to displaying the demonstration photograph and written instructions cleanly.
- **Relevant Features & Requirements**: `MOD-05`, `MOD-06`, `MOD-15`, `MOD-26`; `FR-EXL-002`, `FR-LOG-001`, `FR-WA-002`.

---

### Workflow 19 (`WF-019`): Member Marks Completed Exercise Sets
- **Primary User**: Gym Member
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is viewing today's assigned workout (`WF-017`).
- **Step-by-Step Process**:
  1. After performing a set, the member taps the checkbox for that specific set (e.g., Bench Press — Set 1: Completed, Set 2: Completed, Set 3: Not Completed / Skipped).
  2. Member saves/submits the checklist updates (either per exercise or at end of session).
  3. System records each set's explicit state (`Completed`, `Skipped`, or `Not Completed`) and updates total assigned sets, completed sets, incomplete sets, and completion percentage.
- **Expected Outcome**: Accurate set-level completion data is stored without ever assuming completion from page views.
- **Alternative Scenarios**: Member marks a set as `Skipped` if fatigued or advised by trainer.
- **Error / Exception Handling**: Network drop during gym-floor usage displays a retry/save warning rather than silently discarding ticked sets (`PROPOSED`).
- **Relevant Features & Requirements**: `MOD-16`, `MOD-15`; `FR-LOG-002`, `FR-LOG-004`.

---

### Workflow 20 (`WF-020`): Member Enters Actual Weights and Repetitions
- **Primary User**: Gym Member (or Trainer on member's behalf)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member has an active daily workout (`WF-017`).
- **Step-by-Step Process**:
  1. Alongside ticking completed sets (`WF-019`), member enters actual repetitions completed and actual weight lifted for each set/exercise.
  2. Member enters total workout duration (minutes) and optional difficulty feedback.
  3. Member submits the workout log.
  4. System validates numeric inputs, stores the **Member-Entered** actuals with timestamp, and triggers history update (`WF-022`) and calorie estimation (`WF-025`).
- **Expected Outcome**: Granular actual performance data is captured for trainer review and strength progression analysis.
- **Alternative Scenarios**: For bodyweight or cardio exercises where weight is not applicable, member enters actual reps or duration only.
- **Error / Exception Handling**: Negative weights/reps or unrealistic extreme typos trigger input validation errors before saving.
- **Relevant Features & Requirements**: `MOD-17`, `MOD-16`, `MOD-15`; `FR-LOG-003`, `FR-STR-001`.

---

### Workflow 21 (`WF-021`): Member Enters Current Body Weight
- **Primary User**: Gym Member (Trainer can also enter Trainer-Verified weight)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member is active and authenticated on `MOD-15`.
- **Step-by-Step Process**:
  1. Member opens **Body Weight** on their Personal Page (`MOD-15`).
  2. Member views their starting weight, latest weight, and net change.
  3. Member enters their current body weight and submits.
  4. System saves the new weight entry with Member ID, weight value, current date/time, and entry source tagged explicitly as `Member` (`FR-WGT-001`).
  5. System updates weekly/monthly weight history and weight progress graph (`MOD-20`).
- **Expected Outcome**: Weight history updates transparently while distinguishing self-entered readings from trainer-verified measurements.
- **Alternative Scenarios**: Trainer records a gym-scale weigh-in via the dashboard (`MOD-20`), which is tagged `Trainer-Verified`.
- **Error / Exception Handling**: Out-of-range weight values (e.g., `<= 0` or obvious typo) are rejected by validation with clear prompt.
- **Relevant Features & Requirements**: `MOD-20`, `MOD-15`; `FR-WGT-001`, `FR-WGT-002`.

---

### Workflow 22 (`WF-022`): Workout Performance History Update
- **Primary User**: System (automated upon `WF-019` / `WF-020`; viewed by Trainer, Owner, Member)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member or trainer submits workout performance log (`WF-020`).
- **Step-by-Step Process**:
  1. System commits completed/skipped sets, actual weight lifted, actual reps, duration, and completion percentage.
  2. System appends the session data to the member's exercise-wise historical ledger linked to the exact active workout plan version.
  3. System refreshes dashboard summaries (assigned sets, completed sets, incomplete sets, completion %) and exercise history charts (e.g., Bench Press: 20 kg → 20 kg → 22.5 kg → 25 kg).
  4. System triggers Strength Progression analysis (`WF-023`).
- **Expected Outcome**: Up-to-date exercise-wise performance history preserved permanently regardless of future plan edits.
- **Alternative Scenarios**: Trainer edits/corrects an erroneous log entry from the dashboard with audit logging (`PROPOSED`).
- **Error / Exception Handling**: Database transaction ensures all sets in a submitted session save atomically without partial corruption.
- **Relevant Features & Requirements**: `MOD-17`, `MOD-16`, `MOD-18`; `FR-LOG-004`, `FR-STR-001`, `FR-MEM-004`.

---

### Workflow 23 (`WF-023`): Strength Progression Suggestion
- **Primary User**: System (reviewed by Trainer)
- **Classification**: `CONFIRMED`
- **Preconditions**: Member has sufficient historical exercise logs (`WF-022`).
- **Step-by-Step Process**:
  1. System analyses exercise-wise historical weights and repetitions alongside completed sets, current strength trend, member fitness level, attendance consistency, recovery, and trainer observations.
  2. System checks whether progression thresholds are met (e.g., consistent completion of target sets and reps across recent sessions without excessive difficulty/absences).
  3. System creates a `Pending` strength progression suggestion specifying recommended change (increase weight, increase reps, adjust sets, or change exercise difficulty) and rationale.
  4. System surfaces the pending suggestion on the Trainer Dashboard (`MOD-02`) and member profile (`MOD-18`).
- **Expected Outcome**: Actionable, data-backed progression recommendations are queued for trainer judgement; **no active workout plan is modified automatically**.
- **Alternative Scenarios**: If attendance is irregular or sets are incomplete, system withholds upward progression suggestions.
- **Error / Exception Handling**: Incomplete historical data (e.g., missing actual weights) skips automated progression generation for that exercise without error.
- **Relevant Features & Requirements**: `MOD-18`, `MOD-17`, `MOD-12`, `MOD-02`; `FR-STR-001`, `FR-STR-002`, `FR-STR-003`.

---

### Workflow 24 (`WF-024`): Trainer Approves Progression
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: At least one `Pending` strength progression suggestion exists (`WF-023`).
- **Step-by-Step Process**:
  1. Trainer opens the member's **Strength Progression** panel (`MOD-18`) or Dashboard approval queue (`MOD-02`).
  2. Trainer reviews the exercise history chart, attendance context, recovery status, and system suggestion.
  3. Trainer chooses **Approve**, **Modify & Approve** (adjusting suggested weight/reps/sets), or **Reject**.
  4. Upon approval, system archives the prior version of the member's workout plan, applies the approved progression targets to the active member plan (`MOD-11`), and records trainer approval metadata.
  5. System updates the member's personal page and optionally triggers an updated workout notice via WhatsApp (`MOD-26`).
- **Expected Outcome**: Safe, coach-governed strength progression takes effect only after explicit trainer approval.
- **Alternative Scenarios**: Trainer rejects the suggestion and adds an observation note explaining why (e.g., form refinement needed first).
- **Error / Exception Handling**: Members attempting to invoke progression approval endpoints receive immediate access denial (`FR-AUTH-002`).
- **Relevant Features & Requirements**: `MOD-18`, `MOD-11`, `MOD-02`, `MOD-26`; `FR-STR-003`, `FR-WRK-004`.

---

### Workflow 25 (`WF-025`): Estimate Calories Burned
- **Primary User**: System (viewed by Member, Trainer, Owner)
- **Classification**: `CONFIRMED` (Requirement & estimate disclaimer); `PROPOSED` (Calculation structure pending `PC-022`)
- **Preconditions**: Member completes/saves a workout log (`WF-020`); current body weight (`MOD-20`) and workout duration/activity info are available.
- **Step-by-Step Process**:
  1. System retrieves member's latest recorded weight, workout/exercise type, logged duration, and set completion/intensity data.
  2. System computes estimated calories burned for the workout session using the configured estimation formula (`FR-LOG-005`).
  3. System stores the estimate against the workout session and aggregates monthly estimated totals.
  4. System displays the figure on `MOD-15`, `MOD-02`, and `MOD-24`/`MOD-25` explicitly labelled **"Estimated Calories Burned"** with methodology disclaimer.
- **Expected Outcome**: Member and trainer see helpful approximate calorie expenditure without confusing estimates for exact clinical measurements.
- **Alternative Scenarios**: If duration was not entered by the member, system either uses configured fallback duration rules (`PC-022`) or flags the session estimate as unavailable.
- **Error / Exception Handling**: Missing weight or activity data displays "Insufficient data to estimate" instead of displaying `0` or fabricated numbers.
- **Relevant Features & Requirements**: `MOD-19`, `MOD-17`, `MOD-20`, `MOD-24`, `MOD-25`; `FR-LOG-005`.

---

### Workflow 26 (`WF-026`): Monthly Photo Upload
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Member exists and has consented to progress photo storage (`FR-MEM-006`).
- **Step-by-Step Process**:
  1. Trainer opens the member's profile → **Progress Photos** tab (`MOD-22`).
  2. Trainer selects the target **Month and Year**.
  3. Trainer uploads three photographs: **Front**, **Side**, and **Back**.
  4. Trainer saves the monthly photo set.
  5. System validates image files, stores them securely in private cloud object storage (`NFR-SEC-003`), and associates them with the member and selected month without overwriting any previous months.
- **Expected Outcome**: Monthly photo set is privately archived and ready for side-by-side comparison and monthly PDF reporting.
- **Alternative Scenarios**: Trainer uploads photos in two steps (e.g., Front/Side today, Back later) for the same month slot.
- **Error / Exception Handling**: Unconsented photo upload triggers a consent warning; invalid file formats or upload timeouts show clear retry prompts.
- **Relevant Features & Requirements**: `MOD-22`, `MOD-03`, `MOD-27`; `FR-PRO-001`, `FR-PRO-002`, `NFR-SEC-003`.

---

### Workflow 27 (`WF-027`): Body Measurement Update
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Member profile exists.
- **Step-by-Step Process**:
  1. Trainer opens the member's profile → **Body Measurements** tab (`MOD-21`).
  2. Trainer selects the measurement date/month and enters: Weight, Waist, Chest, Arms, Thighs, and any configured custom gym measurement fields (`MOD-29`).
  3. Trainer saves the entry.
  4. System stores a new historical measurement record, calculates changes from the previous month and baseline, and updates trend graphs.
- **Expected Outcome**: Dated monthly body measurements are saved and visualised cleanly alongside historical records.
- **Alternative Scenarios**: Trainer also records Weight as a `Trainer-Verified` entry in `MOD-20` simultaneously (`PROPOSED` sync).
- **Error / Exception Handling**: Non-numeric or negative measurement values are blocked by form validation.
- **Relevant Features & Requirements**: `MOD-21`, `MOD-20`, `MOD-29`; `FR-PRO-003`, `FR-MEM-004`.

---

### Workflow 28 (`WF-028`): Previous and Current Photo Comparison
- **Primary User**: Owner, Trainer, or Authorised Member (own photos only)
- **Classification**: `CONFIRMED`
- **Preconditions**: At least two monthly photo sets exist for the member (`WF-026`).
- **Step-by-Step Process**:
  1. User opens **Photo Comparison** (`MOD-23`) on the member's profile (or member's personal page if enabled).
  2. User selects **Month A** (previous month) and **Month B** (current or comparison month).
  3. System verifies authorisation and fetches short-lived signed URLs from private storage.
  4. System displays Front vs. Front, Side vs. Side, and Back vs. Back side by side alongside corresponding month weight/measurement metrics (`PROPOSED`).
- **Expected Outcome**: Clear, private visual comparison of transformation across any two recorded months.
- **Alternative Scenarios**: Comparing baseline joining photos against the latest month.
- **Error / Exception Handling**: If one angle is missing in a chosen month, display an empty placeholder slot without breaking the remaining angles.
- **Relevant Features & Requirements**: `MOD-23`, `MOD-22`, `MOD-21`; `FR-PRO-002`, `NFR-SEC-003`.

---

### Workflow 29 (`WF-029`): Monthly Performance Analysis
- **Primary User**: System (triggered at month-end or on demand by Trainer/Owner)
- **Classification**: `CONFIRMED`
- **Preconditions**: Target month has recorded attendance, workout logs, weights, measurements, or photos for active members.
- **Step-by-Step Process**:
  1. System compiles all six analytical pillars for the selected member and month (`MOD-24`):
     - Attendance Analysis (scheduled, attended, absences, holidays, planned rest days).
     - Workout Completion Analysis (assigned/completed exercises, assigned/completed/incomplete sets, completion %).
     - Strength Analysis (previous vs. current weights/reps and improvements).
     - Body Progress Analysis (initial/current weight, weight delta, measurements, photos).
     - Calorie Analysis (estimated per-workout and monthly calorie totals where data exists).
     - Consistency Analysis (attendance consistency, workout completion consistency, holiday frequency, incomplete workout frequency, weight update regularity).
  2. System generates factual observation draft text (supporting Marathi/English per `PC-013`) strictly reflecting recorded metrics, avoiding medical diagnoses or unsupported causal claims.
  3. System saves the analysis in `Draft` status and notifies the Trainer for review (`WF-030`).
- **Expected Outcome**: Comprehensive, objective monthly analysis draft prepared for trainer review.
- **Alternative Scenarios**: Trainer triggers analysis regeneration mid-month or after late photo/measurement uploads.
- **Error / Exception Handling**: Missing photos or missing measurement entries are flagged cleanly as "Not recorded for this period" rather than failing the report compilation.
- **Relevant Features & Requirements**: `MOD-24`, `MOD-12`, `MOD-16`, `MOD-17`, `MOD-18`, `MOD-19`, `MOD-20`, `MOD-21`, `MOD-22`; `FR-REP-001`, `FR-REP-002`.

---

### Workflow 30 (`WF-030`): Trainer Reviews Monthly Analysis
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED`
- **Preconditions**: Monthly analysis `Draft` exists (`WF-029`).
- **Step-by-Step Process**:
  1. Trainer opens the **Monthly Analysis Review** screen (`MOD-24`).
  2. Trainer inspects all calculated attendance, workout, strength, calorie, and body metrics alongside the auto-generated factual observation draft.
  3. Trainer edits the observation text (e.g., refining Marathi or English remarks), adds **Trainer's Comments**, and enters **Suggestions for the Next Month**.
  4. Trainer clicks **Approve Analysis**.
  5. System locks/marks the analysis as `Approved` with trainer attribution and timestamp, unlocking PDF generation (`WF-031`) and WhatsApp delivery (`WF-033`).
- **Expected Outcome**: Trainer-verified, accurate monthly analysis distinguishing recorded data from trainer commentary.
- **Alternative Scenarios**: Trainer saves edits as `Draft` and returns later before final approval.
- **Error / Exception Handling**: Attempting to dispatch a monthly report before completing `Approve Analysis` is blocked by the system.
- **Relevant Features & Requirements**: `MOD-24`, `MOD-25`; `FR-REP-002`, `FR-REP-003`, `FR-REP-005`.

---

### Workflow 31 (`WF-031`): Generate Monthly PDF Report
- **Primary User**: Owner or Authorised Trainer (Member views/downloads if enabled per `PC-011`)
- **Classification**: `CONFIRMED`
- **Preconditions**: Monthly analysis is reviewed and approved (`WF-030`).
- **Step-by-Step Process**:
  1. Trainer clicks **Generate Monthly PDF Report** (`MOD-25`).
  2. System assembles all 12 mandatory sections: member info, starting & current weight, weight changes, body measurement comparisons, previous & current photos, attendance summary, holiday summary, workout completion summary, strength progression, estimated calorie info, trainer's comments, and next-month suggestions.
  3. System renders the PDF document (with full Unicode/Marathi font support), stores it in private cloud storage, and provides a **Download PDF** option.
- **Expected Outcome**: Print-ready, private 12-section PDF progress report generated and stored historically.
- **Alternative Scenarios**: If `PC-011` confirms member portal access, the approved PDF becomes visible for download on the member's Personal Page (`MOD-15`).
- **Error / Exception Handling**: If PDF generation fails due to missing/corrupted photo asset, log the specific error and allow regenerating with fallback placeholder or re-uploaded image.
- **Relevant Features & Requirements**: `MOD-25`, `MOD-24`; `FR-REP-004`, `NFR-USE-002`, `NFR-SEC-003`.

---

### Workflow 32 (`WF-032`): Send Daily WhatsApp Workout and Diet
- **Primary User**: System (Automated Scheduler; Owner configures, Trainer can monitor/trigger)
- **Classification**: `CONFIRMED` (`Automation Release` `PROPOSED`)
- **Preconditions**: Official WhatsApp Business Cloud API configured and templates approved (`PC-012`); member is `Active`, has valid WhatsApp opt-in consent, and has active workout/diet plans.
- **Step-by-Step Process**:
  1. Automated scheduler triggers at the configured sending time in the gym/member time zone (`PC-014`).
  2. System identifies all active, consented members due for daily messages and checks the message log to prevent duplicate sends for the same date/message type.
  3. System formats the approved WhatsApp template payload containing today's workout summary, demonstration links/media (`PC-015`), and daily diet summary (if enabled).
  4. System dispatches messages via the official WhatsApp Business Cloud API.
  5. System records each message in `MOD-28` and updates delivery status (`Sent`, `Delivered`, `Read`, or `Failed`) via webhook callbacks.
- **Expected Outcome**: Consented members receive timely, non-duplicated daily workout and diet guidance on WhatsApp.
- **Alternative Scenarios**: On a `Scheduled rest day` or `Approved leave`, system sends a rest/recovery notice or diet-only message per configured template rules (`PC-014`).
- **Error / Exception Handling**: API errors or invalid phone numbers log `Failed` status with error details in `MOD-28` for review and retry (`WF-034`).
- **Relevant Features & Requirements**: `MOD-26`, `MOD-28`, `MOD-29`; `FR-WA-001`, `FR-WA-002`, `FR-WA-003`, `FR-WA-004`.

---

### Workflow 33 (`WF-033`): Send Monthly WhatsApp Progress Report
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED` (`Automation Release` `PROPOSED`)
- **Preconditions**: Monthly PDF report is approved and generated (`WF-031`); member has active WhatsApp opt-in consent.
- **Step-by-Step Process**:
  1. From the approved monthly report screen (`MOD-25`), trainer clicks **Send via WhatsApp**.
  2. System verifies member's `Active` status, WhatsApp consent, and report `Approved` status.
  3. System constructs the approved monthly summary WhatsApp template including either the PDF attachment or a secure download link (`PC-016`).
  4. System sends the message through WhatsApp Business Cloud API and records the dispatch in `MOD-28`.
- **Expected Outcome**: Member receives their trainer-approved monthly progress summary and PDF report on WhatsApp, with full delivery audit logging.
- **Alternative Scenarios**: Trainer downloads the PDF (`WF-031`) if the member has opted out of WhatsApp and hands over/prints it in person.
- **Error / Exception Handling**: Sending is blocked if the report is still `Draft` or member has withdrawn WhatsApp consent; API failures route to `WF-034`.
- **Relevant Features & Requirements**: `MOD-25`, `MOD-26`, `MOD-28`; `FR-REP-005`, `FR-WA-002`, `FR-WA-004`.

---

### Workflow 34 (`WF-034`): Handle Failed WhatsApp Delivery
- **Primary User**: Owner or Authorised Trainer
- **Classification**: `CONFIRMED` (`Automation Release` `PROPOSED`)
- **Preconditions**: One or more WhatsApp messages recorded `Failed` status in `MOD-28`.
- **Step-by-Step Process**:
  1. User sees a failed delivery alert on the Dashboard (`MOD-02`) or opens **Notifications & Message History (`MOD-28`)** filtered by `Failed`.
  2. User inspects the failure details returned by the WhatsApp Cloud API (e.g., invalid mobile number format, member WhatsApp unavailable, temporary API rate limit/outage).
  3. If the issue is a wrong mobile number, user updates the member's mobile number (`WF-004`) first; if transient, user proceeds directly.
  4. User clicks **Retry** on the failed message record.
  5. System verifies no duplicate succeeded message already exists for that window, re-submits via WhatsApp Business Cloud API, and logs the retry attempt and updated status.
- **Expected Outcome**: Failed communications are diagnosed, corrected, and retried cleanly without duplicate spam.
- **Alternative Scenarios**: If a member permanently blocks WhatsApp or withdraws consent, trainer disables WhatsApp consent on the member's profile (`WF-004`).
- **Error / Exception Handling**: If retry fails again due to Meta template rejection or account billing/quota issue, system highlights the configuration error for the Owner (`MOD-29`).
- **Relevant Features & Requirements**: `MOD-28`, `MOD-26`, `MOD-02`, `MOD-03`; `FR-WA-004`, `NFR-REL-002`.
