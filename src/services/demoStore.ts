import {
  demoArchivedMembers,
  demoAttendance,
  demoAuditLogs,
  demoDashboardOverview,
  demoDeletionJobs,
  demoDietTemplates,
  demoExerciseCategories,
  demoExercises,
  demoLeaveRequests,
  demoLegalHolds,
  demoMeasurements,
  demoMemberDietAssignments,
  demoMemberRetentionMap,
  demoMembers,
  demoMemberWorkoutAssignments,
  demoMonthlyAnalysis,
  demoProgressPhotos,
  demoRetentionPolicies,
  demoScheduleAdjustments,
  demoSettings,
  demoStrengthHistory,
  demoStrengthSuggestions,
  demoTrainers,
  demoWeights,
  demoWhatsappMessages,
  demoWorkoutSessions,
  demoWorkoutTemplates,
} from '@/mocks/demoData';

/**
 * Mutable in-memory store strictly isolated for VITE_DEMO_MODE=true UI previews.
 * Never used when VITE_DEMO_MODE=false.
 */
export const demoStore = {
  trainers: demoTrainers.map((x) => ({ ...x })),
  members: demoMembers.map((x) => ({
    ...x,
    health: x.health ? { ...x.health } : null,
    consents: x.consents ? { ...x.consents } : undefined,
    goalHistory: x.goalHistory ? x.goalHistory.map((g) => ({ ...g })) : [],
  })),
  dashboard: structuredClone(demoDashboardOverview),
  exerciseCategories: demoExerciseCategories.map((x) => ({ ...x })),
  exercises: demoExercises.map((x) => ({ ...x, media: [...x.media] })),
  workoutTemplates: structuredClone(demoWorkoutTemplates),
  memberWorkoutAssignments: structuredClone(demoMemberWorkoutAssignments),
  dietTemplates: structuredClone(demoDietTemplates),
  memberDietAssignments: structuredClone(demoMemberDietAssignments),
  attendance: demoAttendance.map((x) => ({ ...x })),
  leaveRequests: demoLeaveRequests.map((x) => ({ ...x })),
  scheduleAdjustments: structuredClone(demoScheduleAdjustments),
  workoutSessions: structuredClone(demoWorkoutSessions),
  strengthHistory: demoStrengthHistory.map((x) => ({ ...x })),
  strengthSuggestions: structuredClone(demoStrengthSuggestions),
  weights: demoWeights.map((x) => ({ ...x })),
  measurements: structuredClone(demoMeasurements),
  progressPhotos: demoProgressPhotos.map((x) => ({ ...x })),
  monthlyAnalyses: [structuredClone(demoMonthlyAnalysis)],
  whatsappMessages: demoWhatsappMessages.map((x) => ({ ...x })),
  settings: structuredClone(demoSettings),
  auditLogs: demoAuditLogs.map((x) => ({ ...x })),
  archivedMembers: demoArchivedMembers.map((x) => ({ ...x })),
  memberRetentionMap: structuredClone(demoMemberRetentionMap),
  deletionJobs: demoDeletionJobs.map((x) => ({ ...x })),
  retentionPolicies: demoRetentionPolicies.map((x) => ({ ...x })),
  legalHolds: demoLegalHolds.map((x) => ({ ...x })),
};

export function makeDemoId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
