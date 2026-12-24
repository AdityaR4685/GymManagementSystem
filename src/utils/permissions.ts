import type { AuthUser } from '@/types/models';

export function isOwner(user: AuthUser | null): boolean {
  return user?.role === 'OWNER';
}

export function isTrainer(user: AuthUser | null): boolean {
  return user?.role === 'TRAINER';
}

export function canManageExercises(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.role === 'OWNER') return true;
  return Boolean(user.permissions?.canManageExercises);
}

export function canManageTemplates(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.role === 'OWNER') return true;
  return Boolean(user.permissions?.canManageTemplates);
}

export function canApproveReports(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.role === 'OWNER') return true;
  return Boolean(user.permissions?.canApproveReports);
}

/**
 * Archived member access is governed by PC-030 (Pending Approval).
 * Fail-closed default in backend is OWNER_ONLY.
 * The frontend lets Owner always view; Trainers are shown a scoped view
 * only when backend permits (403 handled cleanly).
 */
export function canAccessRetentionAdmin(user: AuthUser | null): boolean {
  return isOwner(user);
}
