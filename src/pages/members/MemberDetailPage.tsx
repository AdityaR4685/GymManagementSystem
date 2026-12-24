import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  Camera,
  CheckCircle2,
  ClipboardList,
  FileText,
  HeartPulse,
  RefreshCw,
  Scale,
  Target,
  User,
  Utensils,
} from 'lucide-react';
import { dietsApi, membersApi, workoutsApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { DISCLAIMERS, FITNESS_GOALS, FITNESS_LEVELS, FOOD_PREFERENCES } from '@/config/constants';
import {
  cn,
  formatDate,
  formatKg,
  getCurrentIsoDate,
  getErrorMessage,
  humanizeEnum,
} from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type {
  DietTemplate,
  MemberDietAssignment,
  MemberProfile,
  MemberWorkoutAssignment,
  WorkoutTemplate,
} from '@/types/models';
import type { FitnessGoal, FitnessLevel, FoodPreference } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { ErrorState, LoadingState, EmptyState } from '@/components/feedback/StateViews';
import { CheckboxField, Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';

type TabKey = 'overview' | 'goals' | 'health' | 'workouts' | 'diets';

export const MemberDetailPage: React.FC = () => {
  const { memberId } = useParams<{ memberId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [tab, setTab] = useState<TabKey>('overview');
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [workoutPlans, setWorkoutPlans] = useState<MemberWorkoutAssignment[]>([]);
  const [dietPlans, setDietPlans] = useState<MemberDietAssignment[]>([]);
  const [workoutTemplates, setWorkoutTemplates] = useState<WorkoutTemplate[]>([]);
  const [dietTemplates, setDietTemplates] = useState<DietTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [goalModal, setGoalModal] = useState(false);
  const [goalValue, setGoalValue] = useState<FitnessGoal>('MUSCLE_GAIN');
  const [goalDate, setGoalDate] = useState(getCurrentIsoDate());
  const [goalReason, setGoalReason] = useState('');

  const [assignWorkoutModal, setAssignWorkoutModal] = useState(false);
  const [selectedWorkoutTpl, setSelectedWorkoutTpl] = useState('');
  const [workoutPlanName, setWorkoutPlanName] = useState('');

  const [assignDietModal, setAssignDietModal] = useState(false);
  const [selectedDietTpl, setSelectedDietTpl] = useState('');
  const [dietPlanName, setDietPlanName] = useState('');
  const [allergyNote, setAllergyNote] = useState('');

  const [discontinueModal, setDiscontinueModal] = useState(false);
  const [discontinueReason, setDiscontinueReason] = useState('');

  const [submitting, setSubmitting] = useState(false);

  // Inline editable profile
  const [editLevel, setEditLevel] = useState<FitnessLevel>('BEGINNER');
  const [editFood, setEditFood] = useState<FoodPreference>('VEG');
  const [editHeight, setEditHeight] = useState('');
  const [subEnd, setSubEnd] = useState('');

  // Editable health
  const [healthDiabetes, setHealthDiabetes] = useState(false);
  const [healthBp, setHealthBp] = useState(false);
  const [healthAllergies, setHealthAllergies] = useState('');
  const [healthDietRes, setHealthDietRes] = useState('');
  const [healthRes, setHealthRes] = useState('');
  const [healthObs, setHealthObs] = useState('');

  const load = useCallback(async () => {
    if (!memberId) return;
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const found = demoStore.members.find((m) => m.id === memberId);
        if (!found) {
          setError('Member not found in demo dataset.');
          return;
        }
        setMember(found);
        setWorkoutPlans(demoStore.memberWorkoutAssignments.filter((w) => w.memberId === memberId));
        setDietPlans(demoStore.memberDietAssignments.filter((d) => d.memberId === memberId));
        setWorkoutTemplates(demoStore.workoutTemplates);
        setDietTemplates(demoStore.dietTemplates);
      } else {
        const [profile, wPlans, dPlans, wTpls, dTpls] = await Promise.all([
          membersApi.getById(memberId),
          workoutsApi.listForMember(memberId, true).catch(() => []),
          dietsApi.listForMember(memberId).catch(() => []),
          workoutsApi.listTemplates({ isActive: true }).catch(() => []),
          dietsApi.listTemplates({ isActive: true }).catch(() => []),
        ]);
        setMember(profile);
        setWorkoutPlans(wPlans);
        setDietPlans(dPlans);
        setWorkoutTemplates(wTpls);
        setDietTemplates(dTpls);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!member) return;
    setEditLevel(member.fitnessLevel);
    setEditFood(member.foodPreference);
    setEditHeight(member.heightCm ? String(member.heightCm) : '');
    setSubEnd(member.subscriptionEndDate ?? '');
    setGoalValue(member.activeFitnessGoal);
    setHealthDiabetes(Boolean(member.health?.hasDiabetes));
    setHealthBp(Boolean(member.health?.hasBloodPressureIssue));
    setHealthAllergies(member.health?.allergies ?? '');
    setHealthDietRes(member.health?.dietaryRestrictions ?? '');
    setHealthRes(member.health?.healthRestrictions ?? '');
    setHealthObs(member.health?.trainerObservations ?? '');
  }, [member]);

  const handleSaveProfile = async () => {
    if (!member) return;
    setSubmitting(true);
    try {
      if (env.demoMode) {
        member.fitnessLevel = editLevel;
        member.foodPreference = editFood;
        member.heightCm = editHeight ? Number(editHeight) : null;
        if (subEnd) member.subscriptionEndDate = subEnd;
        setMember({ ...member });
      } else {
        await membersApi.update(member.id, {
          fitnessLevel: editLevel,
          foodPreference: editFood,
          heightCm: editHeight ? Number(editHeight) : undefined,
        });
        if (subEnd && subEnd !== member.subscriptionEndDate && member.subscriptionStartDate) {
          await membersApi.updateSubscription(member.id, {
            subscriptionStartDate: member.subscriptionStartDate,
            subscriptionEndDate: subEnd,
          });
        }
        await load();
      }
      toast.success('Profile updated', 'Historical snapshots have been preserved.');
    } catch (err) {
      toast.error('Update failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeGoal = async () => {
    if (!member) return;
    if (goalValue === member.activeFitnessGoal) {
      toast.warning('Select a different goal', 'The chosen goal matches the active goal.');
      return;
    }
    setSubmitting(true);
    try {
      if (env.demoMode) {
        const hist = member.goalHistory ?? [];
        hist.forEach((h) => {
          if (h.isCurrent) {
            h.isCurrent = false;
            h.effectiveTo = goalDate;
          }
        });
        hist.unshift({
          id: makeDemoId('gh'),
          fitnessGoal: goalValue,
          effectiveFrom: goalDate,
          isCurrent: true,
          changeReason: goalReason || 'Goal transition',
        });
        member.activeFitnessGoal = goalValue;
        member.goalHistory = [...hist];
        setMember({ ...member });
      } else {
        await membersApi.changeGoal(member.id, {
          fitnessGoal: goalValue,
          effectiveDate: goalDate,
          changeReason: goalReason || undefined,
        });
        await load();
      }
      toast.success('Fitness goal changed', 'Previous goal period archived cleanly.');
      setGoalModal(false);
      setGoalReason('');
    } catch (err) {
      toast.error('Goal change failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveHealth = async () => {
    if (!member) return;
    setSubmitting(true);
    try {
      const payload = {
        hasDiabetes: healthDiabetes,
        hasBloodPressureIssue: healthBp,
        allergies: healthAllergies.trim() || null,
        dietaryRestrictions: healthDietRes.trim() || null,
        healthRestrictions: healthRes.trim() || null,
        trainerObservations: healthObs.trim() || null,
      };
      if (env.demoMode) {
        member.health = { ...member.health, ...payload };
        setMember({ ...member });
      } else {
        await membersApi.updateHealth(member.id, payload);
        await load();
      }
      toast.success('Health record saved', 'Restricted to authorised staff.');
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleConsent = async (
    consentType: 'WHATSAPP_MESSAGING' | 'PROGRESS_PHOTOS' | 'HEALTH_DATA',
    checked: boolean,
  ) => {
    if (!member) return;
    try {
      if (env.demoMode) {
        const current = member.consents ?? {
          whatsappOptIn: false,
          progressPhotos: false,
          healthData: false,
        };
        if (consentType === 'WHATSAPP_MESSAGING') current.whatsappOptIn = checked;
        if (consentType === 'PROGRESS_PHOTOS') current.progressPhotos = checked;
        if (consentType === 'HEALTH_DATA') current.healthData = checked;
        member.consents = { ...current };
        setMember({ ...member });
      } else {
        await membersApi.updateConsent(member.id, { consentType, isGranted: checked });
        await load();
      }
      toast.success('Consent updated', `${humanizeEnum(consentType)} set to ${checked ? 'granted' : 'revoked'}.`);
    } catch (err) {
      toast.error('Consent update failed', getErrorMessage(err));
    }
  };

  const handleAssignWorkout = async () => {
    if (!member) return;
    const tpl = workoutTemplates.find((t) => t.id === selectedWorkoutTpl);
    if (!tpl) {
      toast.warning('Select a workout template');
      return;
    }
    setSubmitting(true);
    try {
      if (env.demoMode) {
        demoStore.memberWorkoutAssignments.forEach((a) => {
          if (a.memberId === member.id && a.status === 'ACTIVE') a.status = 'SUPERSEDED';
        });
        const newAssignment: MemberWorkoutAssignment = {
          id: makeDemoId('mwa'),
          memberId: member.id,
          sourceTemplateId: tpl.id,
          sourceTemplateName: tpl.name,
          planName: workoutPlanName.trim() || `${member.fullName} — ${tpl.name}`,
          assignmentType: tpl.templateType,
          fitnessGoal: tpl.fitnessGoal,
          versionNumber:
            demoStore.memberWorkoutAssignments.filter((a) => a.memberId === member.id).length + 1,
          status: 'ACTIVE',
          startedAt: getCurrentIsoDate(),
          days: structuredClone(tpl.days ?? []),
        };
        demoStore.memberWorkoutAssignments.unshift(newAssignment);
        setWorkoutPlans(demoStore.memberWorkoutAssignments.filter((a) => a.memberId === member.id));
      } else {
        await workoutsApi.assignToMember(member.id, {
          sourceTemplateId: tpl.id,
          planName: workoutPlanName.trim() || `${member.fullName} — ${tpl.name}`,
          assignmentType: tpl.templateType,
          startedAt: getCurrentIsoDate(),
        });
        await load();
      }
      toast.success('Workout plan assigned', 'Cloned from master template; prior version preserved.');
      setAssignWorkoutModal(false);
      setWorkoutPlanName('');
    } catch (err) {
      toast.error('Assignment failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteBeginner = async (assignmentId: string) => {
    if (!member) return;
    try {
      if (env.demoMode) {
        const target = demoStore.memberWorkoutAssignments.find((a) => a.id === assignmentId);
        if (target) {
          target.status = 'COMPLETED';
          target.endedAt = getCurrentIsoDate();
        }
        setWorkoutPlans(demoStore.memberWorkoutAssignments.filter((a) => a.memberId === member.id));
      } else {
        await workoutsApi.completeBeginner(assignmentId, { endedAt: getCurrentIsoDate() });
        await load();
      }
      toast.success('15-Day Beginner Programme completed', 'Assign a regular goal-based plan next.');
    } catch (err) {
      toast.error('Action failed', getErrorMessage(err));
    }
  };

  const handleAssignDiet = async () => {
    if (!member) return;
    const tpl = dietTemplates.find((t) => t.id === selectedDietTpl);
    if (!tpl) {
      toast.warning('Select a diet template');
      return;
    }
    const mismatch = tpl.foodPreference !== member.foodPreference;
    if (mismatch && !allergyNote.trim()) {
      toast.warning(
        'Food preference mismatch',
        'Provide an explicit override note before assigning a mismatched diet template.',
      );
      return;
    }
    setSubmitting(true);
    try {
      if (env.demoMode) {
        demoStore.memberDietAssignments.forEach((a) => {
          if (a.memberId === member.id && a.status === 'ACTIVE') a.status = 'SUPERSEDED';
        });
        demoStore.memberDietAssignments.unshift({
          id: makeDemoId('mda'),
          memberId: member.id,
          sourceTemplateId: tpl.id,
          planName: dietPlanName.trim() || `${member.fullName} — ${tpl.name}`,
          fitnessGoal: tpl.fitnessGoal,
          foodPreference: tpl.foodPreference,
          versionNumber:
            demoStore.memberDietAssignments.filter((a) => a.memberId === member.id).length + 1,
          status: 'ACTIVE',
          startedAt: getCurrentIsoDate(),
          allergyOverrideNote: allergyNote.trim() || null,
          meals: structuredClone(tpl.meals),
        });
        setDietPlans(demoStore.memberDietAssignments.filter((a) => a.memberId === member.id));
      } else {
        await dietsApi.assignToMember(member.id, {
          sourceTemplateId: tpl.id,
          planName: dietPlanName.trim() || `${member.fullName} — ${tpl.name}`,
          foodPreference: tpl.foodPreference,
          startedAt: getCurrentIsoDate(),
          allergyOverrideNote: allergyNote.trim() || undefined,
        });
        await load();
      }
      toast.success('Diet plan assigned', 'Cloned without altering the common diet template.');
      setAssignDietModal(false);
      setAllergyNote('');
      setDietPlanName('');
    } catch (err) {
      toast.error('Diet assignment failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDiscontinue = async () => {
    if (!member) return;
    setSubmitting(true);
    try {
      if (env.demoMode) {
        member.membershipStatus = 'ARCHIVED';
        member.deletionStatus = 'PENDING';
        const archivedAt = new Date().toISOString();
        const delDate = new Date(Date.now() + 90 * 86400000).toISOString();
        demoStore.archivedMembers.unshift({
          memberId: member.id,
          memberCode: member.memberCode,
          fullName: member.fullName,
          whatsappNumberE164: member.whatsappNumberE164,
          membershipStatus: 'ARCHIVED',
          subscriptionEndDate: member.subscriptionEndDate,
          archivedAt,
          deletionScheduledAt: delDate,
          remainingDays: 90,
          deletionStatus: 'PENDING',
          hasLegalHold: false,
        });
        demoStore.memberRetentionMap[member.id] = {
          memberId: member.id,
          memberCode: member.memberCode,
          fullName: member.fullName,
          membershipStatus: 'ARCHIVED',
          subscriptionEndDate: member.subscriptionEndDate,
          discontinuedAt: archivedAt,
          archivedAt,
          retentionPeriodDays: 90,
          retentionApprovalStatus: 'PENDING_APPROVAL',
          deletionScheduledAt: delDate,
          remainingDays: 90,
          deletionStatus: 'PENDING',
          legalHolds: [],
          reactivationHistory: [],
        };
      } else {
        await membersApi.discontinue(member.id, {
          discontinuedAt: getCurrentIsoDate(),
          reason: discontinueReason.trim() || undefined,
        });
      }
      toast.success('Member discontinued & archived', 'Moved to restricted archive (PC-025 retention applies).');
      setDiscontinueModal(false);
      navigate('/retention');
    } catch (err) {
      toast.error('Discontinuation failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading member profile…" />;
  if (error || !member) return <ErrorState message={error ?? 'Member not found'} onRetry={load} />;

  const selectedDietObj = dietTemplates.find((d) => d.id === selectedDietTpl);
  const dietMismatch = Boolean(selectedDietObj && selectedDietObj.foodPreference !== member.foodPreference);

  const tabs: { key: TabKey; label: string; icon: React.FC<{ className?: string }> }[] = [
    { key: 'overview', label: 'Profile', icon: User },
    { key: 'goals', label: 'Fitness Goals', icon: Target },
    { key: 'health', label: 'Health & Consents', icon: HeartPulse },
    { key: 'workouts', label: 'Workouts', icon: ClipboardList },
    { key: 'diets', label: 'Diet Plans', icon: Utensils },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={member.fullName}
        subtitle={`${member.memberCode} · WhatsApp ${member.whatsappNumberE164}`}
        breadcrumbs={[
          { label: 'Members', to: '/members' },
          { label: member.memberCode },
        ]}
        badge={
          <div className="flex items-center gap-2">
            <Badge status={member.membershipStatus} />
            <Badge tone="subtle">{humanizeEnum(member.activeFitnessGoal)}</Badge>
          </div>
        }
        actions={
          <>
            <Link to={`/weight-tracking?memberId=${member.id}`}>
              <Button variant="outline" size="sm" leftIcon={<Scale className="w-3.5 h-3.5" />}>
                Weights
              </Button>
            </Link>
            <Link to={`/progress-photos?memberId=${member.id}`}>
              <Button variant="outline" size="sm" leftIcon={<Camera className="w-3.5 h-3.5" />}>
                Photos
              </Button>
            </Link>
            <Link to={`/monthly-analysis?memberId=${member.id}`}>
              <Button variant="outline" size="sm" leftIcon={<FileText className="w-3.5 h-3.5" />}>
                Monthly Analysis
              </Button>
            </Link>
            {member.membershipStatus === 'ACTIVE' && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Archive className="w-3.5 h-3.5" />}
                onClick={() => setDiscontinueModal(true)}
              >
                Discontinue
              </Button>
            )}
          </>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 border-b border-white/8">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-t-xl border-b-2 transition-colors whitespace-nowrap cursor-pointer',
                active
                  ? 'border-white text-white bg-white/[0.04]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-200',
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <GlassCard variant="liquid" className="space-y-4">
            <h3 className="text-xs uppercase tracking-[0.14em] text-zinc-400">Baseline Metrics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] text-zinc-500">Initial Weight</p>
                <p className="font-display text-3xl text-white mt-0.5">{formatKg(member.initialWeightKg)}</p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Current Weight</p>
                <p className="font-display text-3xl text-white mt-0.5">{formatKg(member.currentWeightKg ?? member.initialWeightKg)}</p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Joined</p>
                <p className="text-sm text-zinc-200 mt-0.5">{formatDate(member.joiningDate)}</p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Assigned Trainer</p>
                <p className="text-sm text-zinc-200 mt-0.5">{member.assignedTrainerName ?? 'Unassigned'}</p>
              </div>
            </div>
            {(member.health?.allergies || member.health?.hasDiabetes || member.health?.hasBloodPressureIssue) && (
              <NoticeBanner variant="warning" title="Health & Allergy Alert">
                {[
                  member.health?.allergies ? `Allergies: ${member.health.allergies}` : null,
                  member.health?.hasDiabetes ? 'Diabetes noted' : null,
                  member.health?.hasBloodPressureIssue ? 'Blood pressure noted' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </NoticeBanner>
            )}
          </GlassCard>

          <GlassCard className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-white">Edit Profile &amp; Subscription</h3>
              <Button variant="primary" size="sm" isLoading={submitting} onClick={handleSaveProfile}>
                Save Changes
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Fitness Level">
                <select
                  value={editLevel}
                  onChange={(e) => setEditLevel(e.target.value as FitnessLevel)}
                  className={selectClass}
                >
                  {FITNESS_LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Food Preference">
                <select
                  value={editFood}
                  onChange={(e) => setEditFood(e.target.value as FoodPreference)}
                  className={selectClass}
                >
                  {FOOD_PREFERENCES.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Height (cm)">
                <input
                  type="number"
                  step="0.1"
                  value={editHeight}
                  onChange={(e) => setEditHeight(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Subscription End Date" hint="Use PATCH /members/:id/subscription to renew">
                <input
                  type="date"
                  value={subEnd}
                  onChange={(e) => setSubEnd(e.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Goals Tab */}
      {tab === 'goals' && (
        <GlassCard className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-white">Fitness Goal Timeline</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Changing a goal preserves every previous goal period for monthly history.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setGoalModal(true)} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
              Change Goal
            </Button>
          </div>
          {(member.goalHistory ?? []).length === 0 ? (
            <EmptyState title="No goal history recorded" />
          ) : (
            <div className="space-y-3">
              {(member.goalHistory ?? []).map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl border border-white/8 bg-white/[0.02]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">{humanizeEnum(g.fitnessGoal)}</span>
                      {g.isCurrent ? <Badge status="ACTIVE">Current</Badge> : <Badge tone="muted">Archived</Badge>}
                    </div>
                    {g.changeReason && <p className="text-xs text-zinc-400 mt-1">{g.changeReason}</p>}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {formatDate(g.effectiveFrom)} → {g.effectiveTo ? formatDate(g.effectiveTo) : 'Present'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* Health & Consents Tab */}
      {tab === 'health' && (
        <div className="space-y-6">
          <NoticeBanner variant="disclaimer" title="Non-Medical Guidance Notice">
            {DISCLAIMERS.health}
          </NoticeBanner>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <GlassCard className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-white">Restricted Health Notes</h3>
                <Button variant="primary" size="sm" isLoading={submitting} onClick={handleSaveHealth}>
                  Save Health Info
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <CheckboxField checked={healthDiabetes} onChange={setHealthDiabetes} label="Diabetes" />
                <CheckboxField checked={healthBp} onChange={setHealthBp} label="Blood Pressure Issue" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Allergies">
                  <input value={healthAllergies} onChange={(e) => setHealthAllergies(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Dietary Restrictions">
                  <input value={healthDietRes} onChange={(e) => setHealthDietRes(e.target.value)} className={inputClass} />
                </Field>
              </div>
              <Field label="Training / Health Restrictions">
                <textarea value={healthRes} onChange={(e) => setHealthRes(e.target.value)} className={textareaClass} />
              </Field>
              <Field label="Trainer Observations">
                <textarea value={healthObs} onChange={(e) => setHealthObs(e.target.value)} className={textareaClass} />
              </Field>
            </GlassCard>

            <GlassCard className="space-y-4">
              <h3 className="text-sm font-medium text-white">Explicit Consents</h3>
              <p className="text-xs text-zinc-500">
                Append-only consent ledger controls WhatsApp sends and private photo uploads.
              </p>
              <div className="space-y-3">
                <CheckboxField
                  checked={Boolean(member.consents?.whatsappOptIn)}
                  onChange={(v) => handleToggleConsent('WHATSAPP_MESSAGING', v)}
                  label="WhatsApp Messaging Opt-In"
                  description="Required before automated workouts or PDF report dispatches."
                />
                <CheckboxField
                  checked={Boolean(member.consents?.progressPhotos)}
                  onChange={(v) => handleToggleConsent('PROGRESS_PHOTOS', v)}
                  label="Progress Photographs"
                  description="Consent for private Front/Side/Back storage."
                />
                <CheckboxField
                  checked={Boolean(member.consents?.healthData)}
                  onChange={(v) => handleToggleConsent('HEALTH_DATA', v)}
                  label="Health Information"
                  description="Consent for restricted internal training notes."
                />
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Workouts Tab */}
      {tab === 'workouts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-white">Assigned Workout Plans</h3>
              <p className="text-xs text-zinc-500">
                Assignments deep-clone master templates — common templates are never mutated.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setAssignWorkoutModal(true)}>
              Assign Workout Plan
            </Button>
          </div>

          {workoutPlans.length === 0 ? (
            <EmptyState
              title="No workout plans assigned"
              description="Assign a goal-based template or the 15-Day Beginner Programme."
            />
          ) : (
            workoutPlans.map((plan) => (
              <GlassCard key={plan.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-medium text-white">{plan.planName}</h4>
                      <Badge status={plan.status} />
                      <Badge tone="muted">v{plan.versionNumber}</Badge>
                      <Badge tone="outline">{humanizeEnum(plan.assignmentType)}</Badge>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">
                      Started {formatDate(plan.startedAt)}
                      {plan.endedAt ? ` · Ended ${formatDate(plan.endedAt)}` : ''}
                      {plan.sourceTemplateName ? ` · Source: ${plan.sourceTemplateName}` : ''}
                    </p>
                  </div>
                  {plan.status === 'ACTIVE' && plan.assignmentType === 'BEGINNER_15_DAY' && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      onClick={() => handleCompleteBeginner(plan.id)}
                    >
                      Mark 15-Day Complete
                    </Button>
                  )}
                </div>

                {plan.days.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/8">
                    {plan.days.slice(0, 4).map((d) => (
                      <div key={d.dayNumber} className="p-3 rounded-xl bg-white/[0.02] border border-white/6">
                        <p className="text-xs font-medium text-white mb-1.5">{d.dayTitle}</p>
                        {d.isRestDay ? (
                          <p className="text-[11px] text-zinc-500">Scheduled Rest Day</p>
                        ) : (
                          <ul className="space-y-1 text-[11px] text-zinc-400">
                            {d.exercises.map((ex, i) => (
                              <li key={i}>
                                {ex.exerciseName ?? 'Exercise'} · {ex.sets} × {ex.targetReps}
                                {ex.recommendedWeightKg ? ` @ ${ex.recommendedWeightKg} kg` : ''}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* Diets Tab */}
      {tab === 'diets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-white">Assigned Diet Plans</h3>
              <p className="text-xs text-zinc-500">
                Member food preference: <strong className="text-zinc-200">{member.foodPreference === 'VEG' ? 'Vegetarian' : 'Non-Vegetarian'}</strong>
                {member.health?.allergies ? ` · Allergy alert: ${member.health.allergies}` : ''}
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setAssignDietModal(true)}>
              Assign Diet Plan
            </Button>
          </div>

          {dietPlans.length === 0 ? (
            <EmptyState
              title="No diet plan assigned"
              description="Assign a Vegetarian or Non-Vegetarian template matched to the member’s fitness goal."
            />
          ) : (
            dietPlans.map((plan) => (
              <GlassCard key={plan.id} className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-medium text-white">{plan.planName}</h4>
                  <Badge status={plan.status} />
                  <Badge tone="muted">v{plan.versionNumber}</Badge>
                  <Badge tone="outline">{plan.foodPreference === 'VEG' ? 'Vegetarian' : 'Non-Veg'}</Badge>
                </div>
                {plan.allergyOverrideNote && (
                  <NoticeBanner variant="info" title="Allergy / Override Note">
                    {plan.allergyOverrideNote}
                  </NoticeBanner>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {plan.meals.map((meal, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-white/[0.02] border border-white/6">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-white">{humanizeEnum(meal.mealSlot)}</span>
                        {meal.isOptional && <Badge tone="dashed">Optional</Badge>}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{meal.foodItems}</p>
                    </div>
                  ))}
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* Goal Change Modal */}
      <Modal
        isOpen={goalModal}
        onClose={() => setGoalModal(false)}
        title="Change Fitness Goal"
        subtitle="Archives the active goal period cleanly before starting the new goal."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setGoalModal(false)}>Cancel</Button>
            <Button variant="primary" isLoading={submitting} onClick={handleChangeGoal}>
              Confirm Change
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="New Fitness Goal" required>
            <select value={goalValue} onChange={(e) => setGoalValue(e.target.value as FitnessGoal)} className={selectClass}>
              {FITNESS_GOALS.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Effective Date" required>
            <input type="date" value={goalDate} onChange={(e) => setGoalDate(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Reason / Trainer Notes">
            <textarea value={goalReason} onChange={(e) => setGoalReason(e.target.value)} placeholder="Completed bulking phase…" className={textareaClass} />
          </Field>
        </div>
      </Modal>

      {/* Assign Workout Modal */}
      <Modal
        isOpen={assignWorkoutModal}
        onClose={() => setAssignWorkoutModal(false)}
        title="Assign Workout Template"
        subtitle="Deep-clones the selected template without modifying the master record."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAssignWorkoutModal(false)}>Cancel</Button>
            <Button variant="primary" isLoading={submitting} onClick={handleAssignWorkout}>
              Assign Plan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Select Template" required>
            <select value={selectedWorkoutTpl} onChange={(e) => setSelectedWorkoutTpl(e.target.value)} className={selectClass}>
              <option value="">Choose a workout template…</option>
              {workoutTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({humanizeEnum(t.templateType)} · {t.totalDays} days)
                </option>
              ))}
            </select>
          </Field>
          <Field label="Custom Plan Title" hint="Optional — defaults to member + template name">
            <input value={workoutPlanName} onChange={(e) => setWorkoutPlanName(e.target.value)} placeholder="Rohit Custom Push-Pull" className={inputClass} />
          </Field>
        </div>
      </Modal>

      {/* Assign Diet Modal */}
      <Modal
        isOpen={assignDietModal}
        onClose={() => setAssignDietModal(false)}
        title="Assign Diet Template"
        subtitle={`Member preference: ${member.foodPreference === 'VEG' ? 'Vegetarian' : 'Non-Vegetarian'}.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAssignDietModal(false)}>Cancel</Button>
            <Button variant="primary" isLoading={submitting} onClick={handleAssignDiet}>
              Assign Diet
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {member.health?.allergies && (
            <NoticeBanner variant="warning" title="Allergy Warning">
              Member recorded allergies: <strong>{member.health.allergies}</strong>. Review meals before assigning.
            </NoticeBanner>
          )}
          <Field label="Select Diet Template" required>
            <select value={selectedDietTpl} onChange={(e) => setSelectedDietTpl(e.target.value)} className={selectClass}>
              <option value="">Choose a diet template…</option>
              {dietTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({humanizeEnum(t.fitnessGoal)} · {t.foodPreference === 'VEG' ? 'Veg' : 'Non-Veg'})
                </option>
              ))}
            </select>
          </Field>
          {dietMismatch && (
            <NoticeBanner variant="warning" title="Food Preference Mismatch">
              Selected template does not match the member’s {member.foodPreference} preference. An explicit override note is required.
            </NoticeBanner>
          )}
          <Field label="Plan Name">
            <input value={dietPlanName} onChange={(e) => setDietPlanName(e.target.value)} placeholder="Custom Diet Plan" className={inputClass} />
          </Field>
          <Field label="Allergy / Override Note" required={dietMismatch}>
            <textarea value={allergyNote} onChange={(e) => setAllergyNote(e.target.value)} placeholder="Verified no allergens…" className={textareaClass} />
          </Field>
        </div>
      </Modal>

      {/* Discontinue Modal */}
      <Modal
        isOpen={discontinueModal}
        onClose={() => setDiscontinueModal(false)}
        title="Discontinue & Archive Member"
        subtitle="Moves member to restricted archive, halts daily WhatsApp automation, and schedules retention countdown."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDiscontinueModal(false)}>Cancel</Button>
            <Button variant="danger" isLoading={submitting} onClick={handleDiscontinue}>
              Discontinue &amp; Archive
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <NoticeBanner variant="warning" title="Retention Notice (PC-025 Pending Approval)">
            {DISCLAIMERS.retentionProposed}
          </NoticeBanner>
          <Field label="Reason for Discontinuation">
            <textarea
              value={discontinueReason}
              onChange={(e) => setDiscontinueReason(e.target.value)}
              placeholder="e.g. Member relocated or paused long-term…"
              className={textareaClass}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
};
