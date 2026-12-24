import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Check, TrendingUp, X } from 'lucide-react';
import { membersApi, progressApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { formatDate, getErrorMessage, humanizeEnum } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type {
  MemberSummary,
  StrengthHistoryPoint,
  StrengthProgressionSuggestion,
} from '@/types/models';
import type { StrengthSuggestionStatus } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { CheckboxField, Field, inputClass, selectClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';

export const StrengthProgressionPage: React.FC = () => {
  const toast = useToast();
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [history, setHistory] = useState<StrengthHistoryPoint[]>([]);
  const [selectedExercise, setSelectedExercise] = useState('');

  const [statusFilter, setStatusFilter] = useState<StrengthSuggestionStatus | ''>('PENDING');
  const [suggestions, setSuggestions] = useState<StrengthProgressionSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewItem, setReviewItem] = useState<StrengthProgressionSuggestion | null>(null);
  const [modSets, setModSets] = useState(3);
  const [modReps, setModReps] = useState('');
  const [modWeight, setModWeight] = useState(0);
  const [notifyWa, setNotifyWa] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const active = demoStore.members.filter((m) => m.membershipStatus === 'ACTIVE');
        setMembers(active);
        setSelectedMemberId((prev) => prev || active[0]?.id || '');
        setSuggestions(
          demoStore.strengthSuggestions.filter((s) => !statusFilter || s.status === statusFilter),
        );
      } else {
        const [memRes, sugList] = await Promise.all([
          membersApi.list({ membershipStatus: 'ACTIVE', limit: 100 }),
          progressApi.listStrengthSuggestions({ status: statusFilter || undefined }),
        ]);
        setMembers(memRes.data);
        setSelectedMemberId((prev) => prev || memRes.data[0]?.id || '');
        setSuggestions(sugList);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (!selectedMemberId) return;
    if (env.demoMode) {
      setHistory(demoStore.strengthHistory);
    } else {
      progressApi
        .getStrengthHistory(selectedMemberId)
        .then(setHistory)
        .catch(() => setHistory([]));
    }
  }, [selectedMemberId]);

  const exercises = Array.from(new Set(history.map((h) => h.exerciseName)));
  const activeExercise = selectedExercise || exercises[0] || '';
  const chartData = history
    .filter((h) => !activeExercise || h.exerciseName === activeExercise)
    .map((h) => ({ date: formatDate(h.recordedDate), weight: h.maxWeightKg, reps: h.bestReps }));

  const openModify = (s: StrengthProgressionSuggestion) => {
    setReviewItem(s);
    setModSets(s.suggestedPrescription.sets);
    setModReps(s.suggestedPrescription.targetReps);
    setModWeight(s.suggestedPrescription.recommendedWeightKg);
    setNotifyWa(true);
  };

  const handleDecision = async (
    s: StrengthProgressionSuggestion,
    decision: 'APPROVED' | 'MODIFIED_APPROVED' | 'REJECTED',
    customPrescription?: { sets: number; targetReps: string; recommendedWeightKg: number },
  ) => {
    setSubmitting(true);
    const prescription = customPrescription ?? s.suggestedPrescription;
    try {
      if (env.demoMode) {
        s.status = decision;
        s.approvedPrescription = prescription;
        s.reviewedAt = new Date().toISOString();
      } else {
        await progressApi.reviewStrengthSuggestion(s.id, {
          decision,
          approvedPrescription: prescription,
          notifyMemberViaWhatsapp: notifyWa,
        });
      }
      toast.success(
        `Progression ${humanizeEnum(decision)}`,
        decision === 'REJECTED'
          ? 'Current prescription remains unchanged.'
          : 'Member workout plan updated safely.',
      );
      setReviewItem(null);
      loadBase();
    } catch (err) {
      toast.error('Review failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Strength Progression"
        subtitle="Longitudinal lift progression and mandatory trainer review queue. Weights and reps never auto-increase without approval."
        breadcrumbs={[{ label: 'Progress & Analytics' }, { label: 'Strength Progression' }]}
      />

      {/* Chart Section */}
      <GlassCard variant="subtle" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">Exercise Strength Curve</h2>
            <p className="text-xs text-zinc-500">Top working weight recorded across completed sessions.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className={`${selectClass} w-48 h-9 text-xs`}
              aria-label="Select member"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
            {exercises.length > 0 && (
              <select
                value={activeExercise}
                onChange={(e) => setSelectedExercise(e.target.value)}
                className={`${selectClass} w-48 h-9 text-xs`}
                aria-label="Select exercise"
              >
                {exercises.map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {chartData.length === 0 ? (
          <EmptyState title="No strength history yet for this member" />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#a1a1aa', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                <YAxis tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} unit=" kg" />
                <Tooltip contentStyle={{ color: '#fff', fontSize: '12px' }} />
                <Line type="monotone" dataKey="weight" name="Max Weight (kg)" stroke="#ffffff" strokeWidth={2} dot={{ r: 4, fill: '#000', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </GlassCard>

      {/* Suggestions Queue */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-white">Progression Approval Queue</h2>
          <div className="flex flex-wrap gap-2">
            {(['PENDING', 'APPROVED', 'MODIFIED_APPROVED', 'REJECTED', ''] as const).map((s) => (
              <Button
                key={s || 'ALL'}
                size="sm"
                variant={statusFilter === s ? 'primary' : 'outline'}
                onClick={() => setStatusFilter(s)}
              >
                {s ? humanizeEnum(s) : 'All'}
              </Button>
            ))}
          </div>
        </div>

        {loading && <LoadingState label="Loading progression suggestions…" />}
        {!loading && error && <ErrorState message={error} onRetry={loadBase} />}
        {!loading && !error && suggestions.length === 0 && (
          <EmptyState icon={<TrendingUp className="w-4 h-4" />} title="No progression suggestions in this view" />
        )}

        {!loading && !error && suggestions.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {suggestions.map((s) => (
              <GlassCard key={s.id} className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-zinc-500">{s.memberName ?? s.memberId}</p>
                    <h3 className="text-base font-medium text-white mt-0.5">{s.exerciseName}</h3>
                  </div>
                  <Badge status={s.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/8">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Current</p>
                    <p className="text-zinc-200 font-medium">
                      {s.currentPrescription.sets} × {s.currentPrescription.targetReps} @ {s.currentPrescription.recommendedWeightKg} kg
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.05] border border-white/15">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">Suggested</p>
                    <p className="text-white font-medium">
                      {s.suggestedPrescription.sets} × {s.suggestedPrescription.targetReps} @ {s.suggestedPrescription.recommendedWeightKg} kg
                    </p>
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">{s.rationale}</p>

                {s.status === 'PENDING' && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-white/8">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<X className="w-3.5 h-3.5" />}
                      disabled={submitting}
                      onClick={() => handleDecision(s, 'REJECTED')}
                    >
                      Reject
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={submitting}
                      onClick={() => openModify(s)}
                    >
                      Modify &amp; Approve
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Check className="w-3.5 h-3.5" />}
                      isLoading={submitting}
                      onClick={() => handleDecision(s, 'APPROVED')}
                    >
                      Approve
                    </Button>
                  </div>
                )}
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        title="Modify & Approve Progression"
        subtitle={reviewItem ? `${reviewItem.memberName} · ${reviewItem.exerciseName}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReviewItem(null)}>Cancel</Button>
            <Button
              variant="primary"
              isLoading={submitting}
              onClick={() =>
                reviewItem &&
                handleDecision(reviewItem, 'MODIFIED_APPROVED', {
                  sets: modSets,
                  targetReps: modReps,
                  recommendedWeightKg: modWeight,
                })
              }
            >
              Confirm Approval
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Sets">
              <input type="number" min={1} value={modSets} onChange={(e) => setModSets(Number(e.target.value))} className={inputClass} />
            </Field>
            <Field label="Target Reps">
              <input value={modReps} onChange={(e) => setModReps(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Weight (kg)">
              <input type="number" min={0} step="0.5" value={modWeight} onChange={(e) => setModWeight(Number(e.target.value))} className={inputClass} />
            </Field>
          </div>
          <CheckboxField
            checked={notifyWa}
            onChange={setNotifyWa}
            label="Notify member via WhatsApp"
          />
        </div>
      </Modal>
    </div>
  );
};
