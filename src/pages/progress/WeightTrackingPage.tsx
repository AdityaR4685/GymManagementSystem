import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Plus, Scale } from 'lucide-react';
import { membersApi, progressApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { formatDate, formatDateTime, formatKg, getErrorMessage } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { MemberSummary, WeightLog } from '@/types/models';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';

export const WeightTrackingPage: React.FC = () => {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const initialMember = searchParams.get('memberId') || '';

  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [memberId, setMemberId] = useState(initialMember);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [weightKg, setWeightKg] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadMembers = useCallback(async () => {
    try {
      const list = env.demoMode
        ? demoStore.members.filter((m) => m.membershipStatus === 'ACTIVE')
        : (await membersApi.list({ membershipStatus: 'ACTIVE', limit: 100 })).data;
      setMembers(list);
      setMemberId((prev) => prev || list[0]?.id || '');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  const loadWeights = useCallback(async () => {
    if (!memberId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = env.demoMode
        ? demoStore.weights.filter((w) => w.memberId === memberId)
        : await progressApi.listWeights(memberId);
      setWeights(
        [...list].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    loadWeights();
  }, [loadWeights]);

  const handleAddVerified = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightKg);
    if (!memberId || !num || num <= 15 || num >= 400) {
      toast.warning('Enter a valid body weight between 15 and 400 kg.');
      return;
    }
    setSubmitting(true);
    try {
      const recordedAt = new Date().toISOString();
      if (env.demoMode) {
        demoStore.weights.push({
          id: makeDemoId('w'),
          memberId,
          weightKg: num,
          entrySource: 'TRAINER_VERIFIED',
          recordedAt,
          notes: notes.trim() || null,
        });
        const mem = demoStore.members.find((m) => m.id === memberId);
        if (mem) mem.currentWeightKg = num;
      } else {
        await progressApi.addVerifiedWeight(memberId, {
          weightKg: num,
          recordedAt,
          notes: notes.trim() || undefined,
        });
      }
      toast.success('Trainer-verified weight recorded');
      setModalOpen(false);
      setWeightKg('');
      setNotes('');
      loadWeights();
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const startWeight = weights[0]?.weightKg;
  const currentWeight = weights[weights.length - 1]?.weightKg;
  const delta =
    startWeight !== undefined && currentWeight !== undefined
      ? currentWeight - startWeight
      : undefined;

  const chartData = weights.map((w) => ({
    date: formatDate(w.recordedAt),
    weight: w.weightKg,
    source: w.entrySource === 'TRAINER_VERIFIED' ? 'Trainer-Verified' : 'Member-WhatsApp',
  }));

  const columns: TableColumn<WeightLog>[] = [
    { key: 'date', header: 'Recorded At', render: (w) => <span className="text-xs text-zinc-300">{formatDateTime(w.recordedAt)}</span> },
    { key: 'weight', header: 'Weight', render: (w) => <span className="font-medium text-white tabular-nums">{formatKg(w.weightKg)}</span> },
    {
      key: 'source',
      header: 'Source Tag',
      render: (w) => (
        <Badge tone={w.entrySource === 'TRAINER_VERIFIED' ? 'solid' : 'dashed'}>
          {w.entrySource === 'TRAINER_VERIFIED' ? 'Trainer-Verified' : 'Member-WhatsApp'}
        </Badge>
      ),
    },
    { key: 'notes', header: 'Notes', render: (w) => <span className="text-xs text-zinc-400">{w.notes || '—'}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weight Tracking"
        subtitle="Chronological body weight logs clearly distinguishing Member-WhatsApp submissions from Trainer-Verified gym weigh-ins."
        breadcrumbs={[{ label: 'Progress & Analytics' }, { label: 'Weight Tracking' }]}
        actions={
          <>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className={`${selectClass} w-52 h-9 text-xs`}
              aria-label="Select member"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setModalOpen(true)}
              disabled={!memberId}
            >
              Log Verified Weight
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard padded={false} className="p-5">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Starting Weight</p>
          <p className="font-display text-4xl text-white mt-2">{formatKg(startWeight)}</p>
        </GlassCard>
        <GlassCard variant="liquid" padded={false} className="p-5">
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">Current Weight</p>
          <p className="font-display text-4xl text-white mt-2">{formatKg(currentWeight)}</p>
        </GlassCard>
        <GlassCard padded={false} className="p-5">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Net Change</p>
          <p className="font-display text-4xl text-white mt-2">
            {delta !== undefined ? `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} kg` : '—'}
          </p>
        </GlassCard>
      </div>

      {loading && <LoadingState label="Loading weight history…" />}
      {!loading && error && <ErrorState message={error} onRetry={loadWeights} />}
      {!loading && !error && weights.length === 0 && (
        <EmptyState icon={<Scale className="w-4 h-4" />} title="No weight entries logged yet" />
      )}

      {!loading && !error && weights.length > 0 && (
        <>
          <GlassCard className="space-y-3">
            <h2 className="text-sm font-medium text-white">Weight Trend</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightFade" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ffffff" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#ffffff" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#a1a1aa', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} unit=" kg" />
                  <Tooltip contentStyle={{ color: '#fff', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="weight" name="Weight (kg)" stroke="#ffffff" strokeWidth={2} fill="url(#weightFade)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <DataTable columns={columns} data={[...weights].reverse()} rowKey={(w) => w.id} />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Trainer-Verified Weight"
        subtitle="Automatically tagged as Trainer-Verified by the backend."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="weight-form" isLoading={submitting}>Save Weigh-In</Button>
          </>
        }
      >
        <form id="weight-form" onSubmit={handleAddVerified} className="space-y-4">
          <Field label="Weight (kg)" required hint="Must be between 15 and 400 kg">
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="78.2" className={inputClass} />
          </Field>
          <Field label="Notes">
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Morning gym scale weigh-in" className={textareaClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
};
