import type {
  AttendanceStatus,
  FitnessGoal,
  FoodPreference,
  MealSlot,
  PhotoType,
} from '@/types/enums';

export const FITNESS_GOALS: { value: FitnessGoal; label: string }[] = [
  { value: 'MUSCLE_GAIN', label: 'Muscle Gain' },
  { value: 'FAT_LOSS', label: 'Fat Loss' },
  { value: 'WEIGHT_GAIN', label: 'Weight Gain' },
];

export const FOOD_PREFERENCES: { value: FoodPreference; label: string }[] = [
  { value: 'VEG', label: 'Vegetarian' },
  { value: 'NON_VEG', label: 'Non-Vegetarian' },
];

export const FITNESS_LEVELS = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
] as const;

/**
 * Exact 9 documented exercise categories (01_Requirements.md / 02_Features.md MOD-05)
 */
export const DEFAULT_EXERCISE_CATEGORIES = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Core',
  'Cardio',
  'Full Body',
] as const;

/**
 * Exact mandatory & optional diet meal slots (MOD-09)
 */
export const MEAL_SLOTS: { value: MealSlot; label: string; optional: boolean }[] = [
  { value: 'PRE_WORKOUT', label: 'Pre-Workout Meal', optional: true },
  { value: 'BREAKFAST', label: 'Breakfast', optional: false },
  { value: 'LUNCH', label: 'Lunch', optional: false },
  { value: 'EVENING_SNACKS', label: 'Evening Snacks', optional: false },
  { value: 'POST_WORKOUT', label: 'Post-Workout Meal', optional: true },
  { value: 'DINNER', label: 'Dinner', optional: false },
];

export const ATTENDANCE_STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: 'PRESENT', label: 'Present' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'APPROVED_LEAVE', label: 'Approved Leave' },
  { value: 'SCHEDULED_REST_DAY', label: 'Scheduled Rest Day' },
];

export const PHOTO_TYPE_OPTIONS: { value: PhotoType; label: string }[] = [
  { value: 'FRONT', label: 'Front' },
  { value: 'SIDE', label: 'Side' },
  { value: 'BACK', label: 'Back' },
  { value: 'UNCLASSIFIED', label: 'Unclassified' },
];

export const HOLD_CATEGORY_OPTIONS = [
  { value: 'LEGAL_DISPUTE', label: 'Legal Dispute' },
  { value: 'STATUTORY_ACCOUNTING', label: 'Statutory Accounting' },
  { value: 'REGULATORY_REQUEST', label: 'Regulatory Request' },
  { value: 'OTHER_EXCEPTION', label: 'Other Exception' },
] as const;

export const DISCLAIMERS = {
  health:
    'For training guidance only; not medical advice. This system does not diagnose medical conditions, prescribe treatments, or replace qualified clinical consultation.',
  calories:
    'Estimated value only — not a clinically measured or wearable-verified calorie burn. Actual expenditure varies by body composition, intensity, and rest.',
  retentionProposed:
    'PROPOSED / PENDING APPROVAL (PC-025): Any retention duration (such as 90 days) is a proposed default awaiting Gym Owner confirmation — it is not a finalized policy or mandatory statutory duration.',
  externalWhatsApp:
    'Note: Permanent deletion removes records from PostgreSQL and private cloud storage only. Messages, photos, or PDFs already delivered to a member’s WhatsApp device or retained by Meta cannot be deleted remotely.',
  backupReconciliation:
    'Deleted member data may remain inside encrypted backup snapshots until the finite backup retention window expires (PC-032). Post-restore reconciliation prevents resurrected deleted records.',
  demoMode:
    'DEMO MODE — Viewing isolated sample data for UI preview. No real backend requests are being made.',
} as const;

export const DEFAULT_PAGINATION_LIMIT = 20;
