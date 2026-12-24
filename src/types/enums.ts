/**
 * Exact enums & CHECK-constrained value sets from 06_Database_Design.md (v1.3)
 * and 07_API_Documentation.md (v1.1). Do not add invented values.
 */

export type UserRole = 'OWNER' | 'TRAINER';

export type TrainerMemberScope = 'ASSIGNED_ONLY' | 'ALL_MEMBERS';
export type ArchivedMemberAccessScope = 'OWNER_ONLY' | 'OWNER_AND_PERMITTED_TRAINERS';

export type FitnessGoal = 'MUSCLE_GAIN' | 'FAT_LOSS' | 'WEIGHT_GAIN';
export type FitnessLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type FoodPreference = 'VEG' | 'NON_VEG';

export type MembershipStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type DeletionStatus = 'NOT_SCHEDULED' | 'PENDING' | 'HOLD_APPLIED' | 'PROCESSING' | 'FAILED';

export type ConsentType = 'WHATSAPP_MESSAGING' | 'PROGRESS_PHOTOS' | 'HEALTH_DATA';
export type ConsentSource =
  | 'TRAINER_RECORDED'
  | 'WHATSAPP_OPT_IN'
  | 'WHATSAPP_OPT_OUT'
  | 'REACTIVATION_RECONFIRMED';

export type MediaType = 'PHOTO' | 'VIDEO';

export type WorkoutTemplateType = 'REGULAR_GOAL' | 'BEGINNER_15_DAY';
export type WorkoutAssignmentType = 'REGULAR_GOAL' | 'BEGINNER_15_DAY' | 'CUSTOM';
export type PlanStatus = 'ACTIVE' | 'COMPLETED' | 'SUPERSEDED' | 'ARCHIVED';

export type MealSlot =
  | 'BREAKFAST'
  | 'LUNCH'
  | 'EVENING_SNACKS'
  | 'DINNER'
  | 'PRE_WORKOUT'
  | 'POST_WORKOUT';

export type LeaveRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type EntrySourceChannel = 'MEMBER_WHATSAPP' | 'TRAINER_WEBSITE';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'APPROVED_LEAVE' | 'SCHEDULED_REST_DAY';

export type ScheduleAdjustmentStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'MODIFIED_APPROVED'
  | 'REJECTED';
export type ScheduleAdjustmentDecision = 'APPROVED' | 'MODIFIED_APPROVED' | 'REJECTED';

export type WorkoutSessionStatus = 'IN_PROGRESS' | 'COMPLETED' | 'PARTIAL' | 'SKIPPED';
export type SetLogStatus = 'COMPLETED' | 'SKIPPED' | 'NOT_COMPLETED';

export type SuggestionType =
  | 'INCREASE_WEIGHT'
  | 'INCREASE_REPS'
  | 'ADJUST_SETS'
  | 'ADJUST_DIFFICULTY';
export type StrengthSuggestionStatus = 'PENDING' | 'APPROVED' | 'MODIFIED_APPROVED' | 'REJECTED';
export type StrengthSuggestionDecision = 'APPROVED' | 'MODIFIED_APPROVED' | 'REJECTED';

export type CalorieCalculationStatus = 'ESTIMATED' | 'INSUFFICIENT_DATA';
export type WeightEntrySource = 'MEMBER_WHATSAPP' | 'TRAINER_VERIFIED';

export type PhotoType = 'FRONT' | 'SIDE' | 'BACK' | 'UNCLASSIFIED';
export type PhotoSource = 'MEMBER_WHATSAPP' | 'TRAINER_UPLOAD';
export type PhotoReviewStatus = 'PENDING_REVIEW' | 'APPROVED' | 'NEEDS_RETAKE';

export type MonthlyAnalysisStatus = 'DRAFT' | 'APPROVED';
export type MonthlyReportStatus = 'DRAFT' | 'APPROVED' | 'SENT';

export type WhatsappDirection = 'INBOUND' | 'OUTBOUND';
export type WhatsappDeliveryStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
export type WhatsappInboundStatus =
  | 'RECEIVED'
  | 'PROCESSING'
  | 'PROCESSED'
  | 'NEEDS_CLARIFICATION'
  | 'UNRECOGNISED'
  | 'FAILED';

export type CountdownAnchor = 'SUBSCRIPTION_END_DATE' | 'DISCONTINUED_AT';
export type RetentionApprovalStatus =
  | 'PROPOSED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'SUPERSEDED';

export type DeletionJobStatus = 'PENDING' | 'PROCESSING' | 'CANCELLED' | 'COMPLETED' | 'FAILED';
export type DeletionErrorStep =
  | 'PRECHECK'
  | 'MANIFEST'
  | 'STORAGE'
  | 'DATABASE'
  | 'RECONCILIATION_LEDGER';

export type HoldCategory =
  | 'LEGAL_DISPUTE'
  | 'STATUTORY_ACCOUNTING'
  | 'REGULATORY_REQUEST'
  | 'OTHER_EXCEPTION';

export type DocumentationStatus =
  | 'CONFIRMED'
  | 'PROPOSED'
  | 'PENDING APPROVAL'
  | 'EXCEPTION'
  | 'OUT OF SCOPE';
