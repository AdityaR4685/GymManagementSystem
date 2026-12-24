import type {
  ArchivedMemberAccessScope,
  AttendanceStatus,
  CalorieCalculationStatus,
  ConsentType,
  CountdownAnchor,
  DeletionErrorStep,
  DeletionJobStatus,
  DeletionStatus,
  EntrySourceChannel,
  FitnessGoal,
  FitnessLevel,
  FoodPreference,
  HoldCategory,
  LeaveRequestStatus,
  MealSlot,
  MediaType,
  MembershipStatus,
  MonthlyAnalysisStatus,
  MonthlyReportStatus,
  PhotoReviewStatus,
  PhotoSource,
  PhotoType,
  PlanStatus,
  RetentionApprovalStatus,
  ScheduleAdjustmentStatus,
  SetLogStatus,
  StrengthSuggestionStatus,
  SuggestionType,
  TrainerMemberScope,
  UserRole,
  WeightEntrySource,
  WhatsappDirection,
  WorkoutAssignmentType,
  WorkoutSessionStatus,
  WorkoutTemplateType,
} from './enums';

export interface TrainerPermissions {
  canManageExercises: boolean;
  canManageTemplates: boolean;
  canApproveReports: boolean;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phoneE164?: string | null;
  role: UserRole;
  isActive?: boolean;
  permissions?: Partial<TrainerPermissions>;
  specialisation?: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface Trainer {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phoneE164?: string | null;
  specialisation?: string | null;
  isActive: boolean;
  canManageExercises: boolean;
  canManageTemplates: boolean;
  canApproveReports: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface CreateTrainerPayload {
  fullName: string;
  email: string;
  phoneE164?: string;
  password: string;
  specialisation?: string;
  canManageExercises: boolean;
  canManageTemplates: boolean;
  canApproveReports: boolean;
}

export interface UpdateTrainerPayload {
  fullName?: string;
  specialisation?: string;
  canManageExercises?: boolean;
  canManageTemplates?: boolean;
  canApproveReports?: boolean;
}

export interface MemberHealthInfo {
  hasDiabetes: boolean;
  hasBloodPressureIssue: boolean;
  allergies?: string | null;
  dietaryRestrictions?: string | null;
  otherHealthConditions?: string | null;
  healthRestrictions?: string | null;
  memberProvidedReadings?: string | null;
  trainerObservations?: string | null;
  disclaimer?: string;
}

export interface MemberConsentFlags {
  whatsappOptIn: boolean;
  progressPhotos: boolean;
  healthData: boolean;
  preferredSendTime?: string | null;
}

export interface GoalHistoryEntry {
  id: string;
  fitnessGoal: FitnessGoal;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isCurrent: boolean;
  changeReason?: string | null;
  changedByName?: string | null;
}

export interface MemberSummary {
  id: string;
  memberCode: string;
  fullName: string;
  whatsappNumberE164: string;
  activeFitnessGoal: FitnessGoal;
  fitnessLevel: FitnessLevel;
  foodPreference: FoodPreference;
  membershipStatus: MembershipStatus;
  subscriptionStartDate?: string | null;
  subscriptionEndDate?: string | null;
  joiningDate?: string | null;
  assignedTrainerId?: string | null;
  assignedTrainerName?: string | null;
  deletionStatus?: DeletionStatus;
}

export interface MemberProfile extends MemberSummary {
  dateOfBirth?: string | null;
  ageYears?: number | null;
  heightCm?: number | null;
  initialWeightKg?: number | null;
  currentWeightKg?: number | null;
  health?: MemberHealthInfo | null;
  consents?: MemberConsentFlags;
  goalHistory?: GoalHistoryEntry[];
  discontinuedAt?: string | null;
  archivedAt?: string | null;
  deletionScheduledAt?: string | null;
  retentionPeriodDays?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMemberPayload {
  fullName: string;
  whatsappNumberE164: string;
  joiningDate: string;
  subscriptionStartDate: string;
  subscriptionEndDate: string;
  dateOfBirth?: string;
  ageYears?: number;
  heightCm?: number;
  initialWeightKg: number;
  activeFitnessGoal: FitnessGoal;
  fitnessLevel: FitnessLevel;
  foodPreference: FoodPreference;
  assignedTrainerId?: string;
  health: {
    hasDiabetes: boolean;
    hasBloodPressureIssue: boolean;
    allergies?: string | null;
    dietaryRestrictions?: string | null;
    otherHealthConditions?: string | null;
    healthRestrictions?: string | null;
    memberProvidedReadings?: string | null;
    trainerObservations?: string | null;
  };
  consents: {
    whatsappOptIn: boolean;
    progressPhotos: boolean;
    healthData: boolean;
  };
}

export interface UpdateConsentPayload {
  consentType: ConsentType;
  isGranted: boolean;
  preferredSendTime?: string;
}

export interface ExerciseCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface ExerciseMedia {
  id: string;
  exerciseId?: string;
  mediaType: MediaType;
  signedUrl?: string;
  previewUrl?: string;
  externalDemoUrl?: string | null;
  isPrimary?: boolean;
  mimeType?: string;
  fileSizeBytes?: number;
}

export interface Exercise {
  id: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  targetMuscle: string;
  difficultyLevel: FitnessLevel;
  instructions: string;
  safetyGuidance?: string | null;
  defaultMetValue?: number | null;
  isActive: boolean;
  media: ExerciseMedia[];
}

export interface WorkoutPlanExerciseItem {
  id?: string;
  exerciseId: string;
  exerciseName?: string;
  targetMuscle?: string;
  sortOrder: number;
  sets: number;
  targetReps: string;
  recommendedWeightKg?: number | null;
  durationSeconds?: number | null;
  restSeconds: number;
  customNotes?: string | null;
  customInstructions?: string | null;
}

export interface WorkoutPlanDay {
  id?: string;
  dayNumber: number;
  dayTitle: string;
  isRestDay: boolean;
  scheduledDate?: string | null;
  notes?: string | null;
  exercises: WorkoutPlanExerciseItem[];
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  templateType: WorkoutTemplateType;
  fitnessGoal: FitnessGoal | null;
  fitnessLevel: FitnessLevel;
  totalDays: number;
  description?: string | null;
  isActive: boolean;
  days?: WorkoutPlanDay[];
  updatedAt?: string;
}

export interface MemberWorkoutAssignment {
  id: string;
  memberId: string;
  sourceTemplateId?: string | null;
  sourceTemplateName?: string | null;
  planName: string;
  assignmentType: WorkoutAssignmentType;
  fitnessGoal?: FitnessGoal | null;
  versionNumber: number;
  status: PlanStatus;
  startedAt: string;
  endedAt?: string | null;
  days: WorkoutPlanDay[];
}

export interface DietMeal {
  id?: string;
  mealSlot: MealSlot;
  isOptional: boolean;
  foodItems: string;
  nutritionInfo?: {
    kcal?: number;
    proteinG?: number;
    carbsG?: number;
    fatG?: number;
  } | null;
  notes?: string | null;
  sortOrder?: number;
}

export interface DietTemplate {
  id: string;
  name: string;
  fitnessGoal: FitnessGoal;
  foodPreference: FoodPreference;
  description?: string | null;
  isActive: boolean;
  meals: DietMeal[];
}

export interface MemberDietAssignment {
  id: string;
  memberId: string;
  sourceTemplateId?: string | null;
  planName: string;
  fitnessGoal?: FitnessGoal;
  foodPreference: FoodPreference;
  versionNumber: number;
  status: PlanStatus;
  startedAt: string;
  endedAt?: string | null;
  allergyOverrideNote?: string | null;
  meals: DietMeal[];
  warnings?: string[];
}

export interface AttendanceRecord {
  id?: string;
  memberId: string;
  memberCode?: string;
  memberName?: string;
  attendanceDate: string;
  status: AttendanceStatus | 'UNMARKED';
  leaveRequestId?: string | null;
  notes?: string | null;
}

export interface LeaveRequest {
  id: string;
  memberId: string;
  memberCode?: string;
  memberName: string;
  startDate: string;
  endDate: string;
  reason?: string | null;
  status: LeaveRequestStatus;
  source: EntrySourceChannel;
  trainerRemarks?: string | null;
  reviewedAt?: string | null;
  createdAt?: string;
}

export interface ScheduleAdjustmentItem {
  memberWorkoutDayId: string;
  dayTitle?: string;
  originalDate?: string;
  scheduledDate: string;
}

export interface ScheduleAdjustment {
  id: string;
  memberId: string;
  memberName?: string;
  leaveRequestId?: string | null;
  assignmentId?: string | null;
  missedWorkoutSummary?: string[] | Record<string, unknown>;
  proposedSchedule: ScheduleAdjustmentItem[];
  approvedSchedule?: ScheduleAdjustmentItem[] | null;
  status: ScheduleAdjustmentStatus;
  reviewedAt?: string | null;
  createdAt?: string;
}

export interface WorkoutSetLog {
  id: string;
  memberWorkoutExerciseId?: string;
  exerciseId?: string;
  exerciseName?: string;
  setNumber: number;
  targetReps?: string;
  recommendedWeightKg?: number | null;
  status: SetLogStatus;
  actualReps?: number | null;
  actualWeightKg?: number | null;
  durationSeconds?: number | null;
  source: EntrySourceChannel;
  loggedAt?: string;
}

export interface CalorieEstimateSummary {
  estimatedCalories: number | null;
  isEstimate: true;
  calculationStatus: CalorieCalculationStatus;
  formulaVersion?: string;
  notes?: string | null;
}

export interface WorkoutSession {
  id: string;
  memberId: string;
  memberName?: string;
  assignmentId?: string;
  memberWorkoutDayId?: string;
  dayTitle?: string;
  sessionDate: string;
  status: WorkoutSessionStatus;
  totalAssignedSets: number;
  totalCompletedSets: number;
  totalIncompleteSets?: number;
  completionPercentage: number;
  durationMinutes?: number | null;
  difficultyFeedback?: string | null;
  source: EntrySourceChannel;
  calorieEstimate?: CalorieEstimateSummary | null;
  sets?: WorkoutSetLog[];
}

export interface StrengthHistoryPoint {
  recordedDate: string;
  exerciseId?: string;
  exerciseName: string;
  maxWeightKg: number;
  bestReps: number;
  totalSetsCompleted?: number;
  totalVolumeKg?: number;
}

export interface StrengthPrescription {
  sets: number;
  targetReps: string;
  recommendedWeightKg: number;
}

export interface StrengthProgressionSuggestion {
  id: string;
  memberId: string;
  memberName?: string;
  exerciseId: string;
  exerciseName: string;
  suggestionType: SuggestionType;
  currentPrescription: StrengthPrescription;
  suggestedPrescription: StrengthPrescription;
  approvedPrescription?: StrengthPrescription | null;
  rationale: string;
  status: StrengthSuggestionStatus;
  reviewedAt?: string | null;
  createdAt?: string;
}

export interface WeightLog {
  id: string;
  memberId: string;
  weightKg: number;
  entrySource: WeightEntrySource;
  recordedAt: string;
  notes?: string | null;
}

export interface BodyMeasurement {
  id: string;
  memberId: string;
  measuredDate: string;
  measurementMonth: string;
  weightKg?: number | null;
  waistCm?: number | null;
  chestCm?: number | null;
  armsCm?: number | null;
  thighsCm?: number | null;
  customMeasurements?: Record<string, number | string>;
  notes?: string | null;
}

export interface ProgressPhoto {
  id: string;
  memberId: string;
  memberName?: string;
  photoMonth: string;
  photoType: PhotoType;
  source: PhotoSource;
  reviewStatus: PhotoReviewStatus;
  signedUrl?: string | null;
  uploadedAt?: string;
  reviewedAt?: string | null;
}

export interface PhotoCompareSlot {
  id: string;
  signedUrl: string;
  reviewStatus: PhotoReviewStatus;
}

export interface PhotoComparisonResponse {
  monthA: {
    month: string;
    front: PhotoCompareSlot | null;
    side: PhotoCompareSlot | null;
    back: PhotoCompareSlot | null;
  };
  monthB: {
    month: string;
    front: PhotoCompareSlot | null;
    side: PhotoCompareSlot | null;
    back: PhotoCompareSlot | null;
  };
}

export interface MonthlyAnalysis {
  id: string;
  memberId: string;
  memberName?: string;
  analysisMonth: string;
  status: MonthlyAnalysisStatus;
  attendanceSummary: Record<string, number | string | null>;
  workoutSummary: Record<string, number | string | null>;
  strengthSummary: Record<string, unknown>;
  bodyProgressSummary: Record<string, number | string | null>;
  calorieSummary: { isEstimate: true; [key: string]: unknown };
  consistencySummary: Record<string, number | string | null>;
  draftObservationText: string;
  editedObservationText?: string | null;
  trainerComments?: string | null;
  nextMonthSuggestions?: string | null;
  reportId?: string | null;
  reportStatus?: MonthlyReportStatus | null;
  downloadUrl?: string | null;
  isApproved?: boolean;
  updatedAt?: string;
}

export interface MonthlyReportResult {
  reportId: string;
  status: MonthlyReportStatus;
  downloadUrl?: string;
}

export interface WhatsappMessage {
  id: string;
  memberId: string | null;
  memberName?: string | null;
  senderOrRecipientE164?: string;
  direction: WhatsappDirection;
  messageType: string;
  templateName?: string | null;
  contentSummary: string;
  status: string;
  errorCode?: string | null;
  errorMessage?: string | null;
  retryCount?: number;
  occurredAt: string;
}

export interface DashboardOverview {
  activeMembersCount: number;
  todayAttendance: {
    present: number;
    absent: number;
    approvedLeave: number;
    restDay: number;
    unmarked: number;
  };
  pendingQueues: {
    leaveRequests: number;
    scheduleAdjustments: number;
    strengthSuggestions: number;
    progressPhotosForReview: number;
    draftMonthlyReports: number;
    failedWhatsappMessages: number;
    whatsappNeedsClarification: number;
    archivedMembersPendingDeletion: number;
    failedDeletionJobs: number;
  };
}

export interface GymSettings {
  gymName: string;
  timezone: string;
  trainerMemberScope: TrainerMemberScope;
  archivedMemberAccessScope?: ArchivedMemberAccessScope;
  defaultRecoveryHours: number;
  whatsappDailySendTime: string;
  whatsappLanguageMode: string;
  whatsappReplyMode: string;
  unknownNumberPolicy: string;
  customMeasurementFields: string[];
  wabaPhoneNumberId?: string | null;
  wabaConfigured?: boolean;
  wabaAccessToken?: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId?: string | null;
  actorName?: string | null;
  actorRole: 'OWNER' | 'TRAINER' | 'SYSTEM';
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ArchivedMember {
  memberId: string;
  memberCode: string;
  fullName: string;
  whatsappNumberE164: string;
  membershipStatus: MembershipStatus;
  subscriptionEndDate?: string | null;
  archivedAt: string;
  deletionScheduledAt?: string | null;
  remainingDays?: number | null;
  deletionStatus: DeletionStatus;
  hasLegalHold: boolean;
}

export interface LegalRetentionHold {
  id: string;
  memberId: string;
  memberCode?: string;
  memberName?: string;
  holdCategory: HoldCategory;
  reason: string;
  legalReference?: string | null;
  reviewDate?: string | null;
  isActive: boolean;
  placedAt: string;
  releasedAt?: string | null;
  releaseNotes?: string | null;
}

export interface ReactivationHistoryEntry {
  id: string;
  previousArchivedAt?: string | null;
  cancelledDeletionScheduledAt?: string | null;
  newSubscriptionStartDate: string;
  newSubscriptionEndDate: string;
  whatsappConsentReconfirmed: boolean;
  notes?: string | null;
  reactivatedAt: string;
}

export interface MemberRetentionDetails {
  memberId: string;
  memberCode?: string;
  fullName?: string;
  membershipStatus: MembershipStatus;
  subscriptionEndDate?: string | null;
  discontinuedAt?: string | null;
  archivedAt?: string | null;
  retentionPeriodDays?: number | null;
  retentionApprovalStatus?: RetentionApprovalStatus;
  deletionScheduledAt?: string | null;
  remainingDays?: number | null;
  deletionStatus: DeletionStatus;
  legalHolds: LegalRetentionHold[];
  reactivationHistory: ReactivationHistoryEntry[];
}

export interface DeletionJob {
  jobId: string;
  memberId: string;
  scheduledFor: string;
  status: DeletionJobStatus;
  retryCount: number;
  lastErrorStep?: DeletionErrorStep | null;
  lastErrorDetail?: string | null;
  completedAt?: string | null;
  createdAt?: string;
}

export interface RetentionPolicy {
  policyId: string;
  policyName: string;
  retentionDurationDays: number;
  countdownAnchor: CountdownAnchor;
  advanceNoticeEnabled: boolean;
  advanceNoticeDaysBefore: number | null;
  advanceNoticeMaxSends: number;
  extensionAllowed: boolean;
  approvalStatus: RetentionApprovalStatus;
  effectiveDate?: string | null;
  isCurrent?: boolean;
  updatedAt?: string;
}
