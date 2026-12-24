import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Plus, Sparkles } from 'lucide-react';
import { workoutsApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { canManageTemplates } from '@/utils/permissions';
import { FITNESS_GOALS, FITNESS_LEVELS } from '@/config/constants';
import { getErrorMessage, humanizeEnum } from '@/utils/format';
import type { WorkoutPlanDay, WorkoutTemplate } from '@/types/models';
import type { FitnessGoal, FitnessLevel, WorkoutTemplateType } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { Modal } from '@/components/modals/Modal';
import { Field, inputClass, selectClass } from '@/components/forms/Field';

export const WorkoutTemplatesPage: React.FC<{ mode: WorkoutTemplateType }> = ({ mode }) => {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = canManageTemplates(user);
  const isBeginner = mode === 'BEGINNER_15_DAY';

  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<WorkoutTemplate | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>('MUSCLE_GAIN');
  const [level, setLevel] = useState<FitnessLevel>('BEGINNER');
  const [totalDays, setTotalDays] = useState(isBeginner ? 15 : 4);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        setTemplates(demoStore.workoutTemplates.filter((t) => t.templateType === mode));
      } else {
        const list = await workoutsApi.listTemplates({ templateType: mode });
        setTemplates(list);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    load();
    setSelected(null);
  }, [load]);

  const handleOpenTemplate = async (tpl: WorkoutTemplate) => {
    if (env.demoMode || tpl.days) {
      setSelected(tpl);
      return;
    }
    try {
      const full = await workoutsApi.getTemplate(tpl.id);
      setSelected(full);
    } catch (err) {
      toast.error('Could not load template structure', getErrorMessage(err));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.warning('Template name is required.');
      return;
    }
    const dayCount = isBeginner ? 15 : Math.max(1, Number(totalDays) || 4);
    const days: WorkoutPlanDay[] = Array.from({ length: dayCount }, (_, i) => ({
      dayNumber: i + 1,
      dayTitle: `Day ${i + 1} — ${isBeginner && (i + 1) % 4 === 0 ? 'Rest & Mobility' : 'Training Session'}`,
      isRestDay: isBeginner && (i + 1) % 4 === 0,
      exercises: [],
    }));

    setSubmitting(true);
    try {
      if (env.demoMode) {
        demoStore.workoutTemplates.unshift({
          id: makeDemoId('wt'),
          name: name.trim(),
          templateType: mode,
          fitnessGoal: isBeginner ? null : goal,
          fitnessLevel: isBeginner ? 'BEGINNER' : level,
          totalDays: dayCount,
          isActive: true,
          days,
        });
      } else {
        await workoutsApi.createTemplate({
          name: name.trim(),
          templateType: mode,
          fitnessGoal: isBeginner ? null : goal,
          fitnessLevel: isBeginner ? 'BEGINNER' : level,
          totalDays: dayCount,
          days,
        });
      }
      toast.success('Template created', 'Open template details to attach exercises.');
      setCreateOpen(false);
      setName('');
      load();
    } catch (err) {
      toast.error('Creation failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isBeginner ? '15-Day Beginner Programme' : 'Workout Templates'}
        subtitle={
          isBeginner
            ? 'Structured Day 1–Day 15 onboarding schedule with built-in rest days before transitioning members to a goal-based plan.'
            : 'Reusable goal-based master workout templates. Assigning a template clones it to the member — templates remain immutable.'
        }
        breadcrumbs={[
          { label: 'Fitness Management' },
          { label: isBeginner ? '15-Day Beginner' : 'Workout Templates' },
        ]}
        badge={isBeginner ? <Badge tone="dashed">PC-008 Pending</Badge> : undefined}
        actions={
          canEdit && (
            <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
              {isBeginner ? 'New 15-Day Template' : 'New Template'}
            </Button>
          )
        }
      />

      {isBeginner && (
        <NoticeBanner variant="dependency" title="Pending Clarification (PC-008)">
          Whether the gym uses one shared 15-day beginner plan or goal-specific beginner templates is still awaiting Owner confirmation.
        </NoticeBanner>
      )}

      {loading && <LoadingState label="Loading workout templates…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && templates.length === 0 && (
        <EmptyState
          icon={isBeginner ? <Sparkles className="w-4 h-4" /> : <ClipboardList className="w-4 h-4" />}
          title={isBeginner ? 'No 15-day beginner template yet' : 'No workout templates found'}
          description="Content should be gym-approved (PC-006). Add a template once approved."
        />
      )}

      {!loading && !error && templates.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3 lg:col-span-1">
            {templates.map((tpl) => {
              const active = selected?.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleOpenTemplate(tpl)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-white/[0.08] border-white/30'
                      : 'bg-[#0b0b0d] border-white/8 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-medium text-white leading-snug">{tpl.name}</h3>
                    <Badge tone="muted">{tpl.totalDays}d</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {tpl.fitnessGoal && <Badge tone="subtle">{humanizeEnum(tpl.fitnessGoal)}</Badge>}
                    <Badge tone="outline">{humanizeEnum(tpl.fitnessLevel)}</Badge>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-2">
            {!selected ? (
              <EmptyState
                title="Select a template to inspect its day-wise structure"
                description="Review exercises, sets, reps, rest days, and prescription defaults."
              />
            ) : (
              <GlassCard variant="subtle" className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/8">
                  <div>
                    <h2 className="font-display text-3xl text-white">{selected.name}</h2>
                    {selected.description && (
                      <p className="text-xs text-zinc-400 mt-1">{selected.description}</p>
                    )}
                  </div>
                  <Badge status={selected.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>

                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {(selected.days ?? []).map((day) => (
                    <div
                      key={day.dayNumber}
                      className="rounded-xl border border-white/8 bg-[#0b0b0d] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-medium text-white">{day.dayTitle}</h4>
                        {day.isRestDay ? (
                          <Badge tone="dashed">Rest Day</Badge>
                        ) : (
                          <Badge tone="muted">{day.exercises.length} exercises</Badge>
                        )}
                      </div>
                      {!day.isRestDay && day.exercises.length > 0 && (
                        <div className="divide-y divide-white/[0.05] text-xs">
                          {day.exercises.map((ex, idx) => (
                            <div key={idx} className="py-2 flex items-center justify-between gap-3">
                              <span className="text-zinc-200">{ex.exerciseName ?? 'Exercise'}</span>
                              <span className="text-zinc-400 tabular-nums whitespace-nowrap">
                                {ex.sets} × {ex.targetReps}
                                {ex.recommendedWeightKg ? ` · ${ex.recommendedWeightKg} kg` : ''}
                                {` · ${ex.restSeconds}s rest`}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {!day.isRestDay && day.exercises.length === 0 && (
                        <p className="text-xs text-zinc-600">No exercises attached yet.</p>
                      )}
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title={isBeginner ? 'Create 15-Day Beginner Template' : 'Create Workout Template'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="tpl-form" isLoading={submitting}>
              Create Template
            </Button>
          </>
        }
      >
        <form id="tpl-form" onSubmit={handleCreate} className="space-y-4">
          <Field label="Template Name" required>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={isBeginner ? '15-Day Gym Orientation' : 'Muscle Gain Split'} className={inputClass} />
          </Field>
          {!isBeginner && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Fitness Goal">
                <select value={goal} onChange={(e) => setGoal(e.target.value as FitnessGoal)} className={selectClass}>
                  {FITNESS_GOALS.map((g) => (
                    <option key={g.value} value={g.value}>{g.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Level">
                <select value={level} onChange={(e) => setLevel(e.target.value as FitnessLevel)} className={selectClass}>
                  {FITNESS_LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Total Days">
                <input type="number" min={1} max={14} value={totalDays} onChange={(e) => setTotalDays(Number(e.target.value))} className={inputClass} />
              </Field>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
};
