import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Flame } from 'lucide-react';
import { progressApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { DISCLAIMERS } from '@/config/constants';
import { formatDate, getErrorMessage, humanizeEnum } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { WorkoutSession, WorkoutSetLog } from '@/types/models';
import type { EntrySourceChannel, SetLogStatus } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Modal } from '@/components/modals/Modal';
import { Field, inputClass, selectClass } from '@/components/forms/Field';

export const WorkoutLogsPage: React.FC = () => {
  const toast = useToast();
  const [sourceFilter, setSourceFilter] = useState<EntrySourceChannel | ''>('');
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<WorkoutSession | null>(null);
  const [editingSet, setEditingSet] = useState<WorkoutSetLog | null>(null);
  const [setStatus, setSetStatus] = useState<SetLogStatus>('COMPLETED');
  const [actualReps, setActualReps] = useState('');
  const [actualWeight, setActualWeight] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        setSessions(
          demoStore.workoutSessions.filter((s) => !sourceFilter || s.source === sourceFilter),
        );
      } else {
        const res = await progressApi.listSessions({
          source: sourceFilter || undefined,
          limit: 50,
        });
        setSessions(res.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [sourceFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openSession = async (session: WorkoutSession) => {
    if (env.demoMode || session.sets) {
      setSelected(session);
      return;
    }
    try {
      const full = await progressApi.getSession(session.id);
      setSelected(full);
    } catch (err) {
      toast.error('Failed to load session details', getErrorMessage(err));
    }
  };

  const openSetEdit = (set: WorkoutSetLog) => {
    setEditingSet(set);
    setSetStatus(set.status);
    setActualReps(set.actualReps !== null && set.actualReps !== undefined ? String(set.actualReps) : '');
    setActualWeight(set.actualWeightKg !== null && set.actualWeightKg !== undefined ? String(set.actualWeightKg) : '');
  };

  const handleSaveSet = async () => {
    if (!selected || !editingSet) return;
    const reps = actualReps === '' ? null : Number(actualReps);
    const weight = actualWeight === '' ? null : Number(actualWeight);
    if ((reps !== null && reps < 0) || (weight !== null && weight < 0)) {
      toast.warning('Reps and weight must be non-negative.');
      return;
    }
    setSaving(true);
    try {
      if (env.demoMode) {
        editingSet.status = setStatus;
        editingSet.actualReps = reps;
        editingSet.actualWeightKg = weight;
        const completed = (selected.sets ?? []).filter((x) => x.status === 'COMPLETED').length;
        const total = (selected.sets ?? []).length;
        selected.totalCompletedSets = completed;
        selected.completionPercentage = total ? Number(((completed / total) * 100).toFixed(2)) : 0;
        setSelected({ ...selected, sets: [...(selected.sets ?? [])] });
      } else {
        await progressApi.updateSetLog(selected.id, editingSet.id, {
          status: setStatus,
          actualReps: reps,
          actualWeightKg: weight,
        });
        const refreshed = await progressApi.getSession(selected.id);
        setSelected(refreshed);
      }
      toast.success('Set log updated', 'Completion percentage and calorie estimate recalculated.');
      setEditingSet(null);
      load();
    } catch (err) {
      toast.error('Update failed', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns: TableColumn<WorkoutSession>[] = [
    {
      key: 'member',
      header: 'Member',
      render: (s) => (
        <div>
          <p className="font-medium text-white">{s.memberName ?? s.memberId}</p>
          <p className="text-xs text-zinc-500">{s.dayTitle ?? 'Workout Session'}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (s) => <span className="text-xs text-zinc-300">{formatDate(s.sessionDate)}</span>,
    },
    {
      key: 'completion',
      header: 'Set Completion',
      render: (s) => (
        <div className="space-y-1">
          <span className="text-xs text-white font-medium tabular-nums">
            {s.totalCompletedSets}/{s.totalAssignedSets} sets ({Number(s.completionPercentage).toFixed(0)}%)
          </span>
          <div className="w-24 h-1 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-white rounded-full"
              style={{ width: `${Math.min(100, s.completionPercentage)}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'calories',
      header: 'Est. Calories',
      render: (s) =>
        s.calorieEstimate?.calculationStatus === 'ESTIMATED' &&
        s.calorieEstimate.estimatedCalories !== null ? (
          <div className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-xs text-zinc-200 tabular-nums">
              ~{Math.round(s.calorieEstimate.estimatedCalories)} kcal
            </span>
            <Badge tone="dashed">Est.</Badge>
          </div>
        ) : (
          <span className="text-xs text-zinc-500">Insufficient data</span>
        ),
    },
    {
      key: 'source',
      header: 'Source',
      render: (s) => (
        <Badge tone="outline">
          {s.source === 'MEMBER_WHATSAPP' ? 'Member-WhatsApp' : 'Trainer-Website'}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <Badge status={s.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workout Logs"
        subtitle="Inspect completed sets, actual reps & weights submitted via WhatsApp, and trainer floor corrections. Delivering a message never auto-completes sets."
        breadcrumbs={[{ label: 'Daily Operations' }, { label: 'Workout Logs' }]}
      />

      <NoticeBanner variant="disclaimer" title="Calorie Estimate Disclaimer (PC-022 Pending)">
        {DISCLAIMERS.calories}
      </NoticeBanner>

      <div className="flex flex-wrap gap-2">
        {(['', 'MEMBER_WHATSAPP', 'TRAINER_WEBSITE'] as const).map((src) => (
          <Button
            key={src || 'ALL'}
            size="sm"
            variant={sourceFilter === src ? 'primary' : 'outline'}
            onClick={() => setSourceFilter(src)}
          >
            {src === '' ? 'All Sources' : src === 'MEMBER_WHATSAPP' ? 'Member-WhatsApp' : 'Trainer-Website'}
          </Button>
        ))}
      </div>

      {loading && <LoadingState label="Loading workout sessions…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && sessions.length === 0 && (
        <EmptyState icon={<Activity className="w-4 h-4" />} title="No workout sessions recorded" />
      )}
      {!loading && !error && sessions.length > 0 && (
        <DataTable
          columns={columns}
          data={sessions}
          rowKey={(s) => s.id}
          onRowClick={openSession}
        />
      )}

      {/* Session Detail Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.memberName ?? 'Member'} — ${formatDate(selected.sessionDate)}` : ''}
        subtitle={selected?.dayTitle}
        size="xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <GlassCard padded={false} className="p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Completion</p>
                <p className="font-display text-2xl text-white mt-0.5">
                  {Number(selected.completionPercentage).toFixed(0)}%
                </p>
              </GlassCard>
              <GlassCard padded={false} className="p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Duration</p>
                <p className="font-display text-2xl text-white mt-0.5">
                  {selected.durationMinutes ? `${selected.durationMinutes}m` : '—'}
                </p>
              </GlassCard>
              <GlassCard padded={false} className="p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Est. Calories</p>
                <p className="font-display text-2xl text-white mt-0.5">
                  {selected.calorieEstimate?.estimatedCalories != null
                    ? `~${Math.round(selected.calorieEstimate.estimatedCalories)}`
                    : 'N/A'}
                </p>
              </GlassCard>
              <GlassCard padded={false} className="p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Source</p>
                <p className="text-xs text-zinc-200 mt-1.5">{humanizeEnum(selected.source)}</p>
              </GlassCard>
            </div>

            {selected.difficultyFeedback && (
              <p className="text-xs text-zinc-400">
                Feedback: <span className="text-zinc-200">{selected.difficultyFeedback}</span>
              </p>
            )}

            {(selected.sets ?? []).length === 0 ? (
              <EmptyState title="No individual set logs returned for this session" />
            ) : (
              <div className="rounded-xl border border-white/8 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[540px]">
                  <thead className="bg-white/[0.02] border-b border-white/8 text-zinc-500 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-3.5 py-2.5">Exercise</th>
                      <th className="px-3.5 py-2.5">Set</th>
                      <th className="px-3.5 py-2.5">Actual Reps</th>
                      <th className="px-3.5 py-2.5">Actual Weight</th>
                      <th className="px-3.5 py-2.5">Status</th>
                      <th className="px-3.5 py-2.5 text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {(selected.sets ?? []).map((set) => (
                      <tr key={set.id}>
                        <td className="px-3.5 py-2.5 text-white font-medium">{set.exerciseName ?? 'Exercise'}</td>
                        <td className="px-3.5 py-2.5 text-zinc-400">#{set.setNumber}</td>
                        <td className="px-3.5 py-2.5 text-zinc-200 tabular-nums">{set.actualReps ?? '—'}</td>
                        <td className="px-3.5 py-2.5 text-zinc-200 tabular-nums">
                          {set.actualWeightKg != null ? `${set.actualWeightKg} kg` : '—'}
                        </td>
                        <td className="px-3.5 py-2.5"><Badge status={set.status} /></td>
                        <td className="px-3.5 py-2.5 text-right">
                          <Button variant="ghost" size="sm" onClick={() => openSetEdit(set)}>
                            Correct
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Set Modal */}
      <Modal
        isOpen={Boolean(editingSet)}
        onClose={() => setEditingSet(null)}
        title="Correct Exercise Set"
        subtitle={editingSet ? `${editingSet.exerciseName ?? 'Exercise'} · Set #${editingSet.setNumber}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingSet(null)}>Cancel</Button>
            <Button variant="primary" isLoading={saving} onClick={handleSaveSet}>Save Correction</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Status">
            <select value={setStatus} onChange={(e) => setSetStatus(e.target.value as SetLogStatus)} className={selectClass}>
              <option value="COMPLETED">Completed</option>
              <option value="SKIPPED">Skipped</option>
              <option value="NOT_COMPLETED">Not Completed</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Actual Reps">
              <input type="number" min={0} value={actualReps} onChange={(e) => setActualReps(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Actual Weight (kg)">
              <input type="number" min={0} step="0.5" value={actualWeight} onChange={(e) => setActualWeight(e.target.value)} className={inputClass} />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
};
