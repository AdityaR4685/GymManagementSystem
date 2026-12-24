import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Plus, Ruler } from 'lucide-react';
import { membersApi, progressApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { formatCm, formatDate, formatKg, getCurrentIsoDate, getErrorMessage } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { BodyMeasurement, MemberSummary } from '@/types/models';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Button } from '@/components/shared/Button';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';

export const BodyMeasurementsPage: React.FC = () => {
  const toast = useToast();
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [memberId, setMemberId] = useState('');
  const [items, setItems] = useState<BodyMeasurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [measuredDate, setMeasuredDate] = useState(getCurrentIsoDate());
  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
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

  const load = useCallback(async () => {
    if (!memberId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = env.demoMode
        ? demoStore.measurements.filter((m) => m.memberId === memberId)
        : await progressApi.listMeasurements(memberId);
      setItems(list);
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
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      measuredDate,
      weightKg: weightKg ? Number(weightKg) : null,
      waistCm: waistCm ? Number(waistCm) : null,
      chestCm: chestCm ? Number(chestCm) : null,
      armsCm: armsCm ? Number(armsCm) : null,
      thighsCm: thighsCm ? Number(thighsCm) : null,
      notes: notes.trim() || undefined,
    };
    setSubmitting(true);
    try {
      if (env.demoMode) {
        demoStore.measurements.push({
          id: makeDemoId('bm'),
          memberId,
          measurementMonth: `${measuredDate.slice(0, 7)}-01`,
          ...payload,
        });
      } else {
        await progressApi.addMeasurement(memberId, payload);
      }
      toast.success('Body measurements recorded');
      setModalOpen(false);
      setWeightKg('');
      setWaistCm('');
      setChestCm('');
      setArmsCm('');
      setThighsCm('');
      setNotes('');
      load();
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const chartData = items.map((m) => ({
    date: formatDate(m.measuredDate),
    Waist: m.waistCm,
    Chest: m.chestCm,
    Arms: m.armsCm,
    Thighs: m.thighsCm,
  }));

  const columns: TableColumn<BodyMeasurement>[] = [
    { key: 'date', header: 'Date', render: (m) => <span className="text-xs text-white font-medium">{formatDate(m.measuredDate)}</span> },
    { key: 'weight', header: 'Weight', render: (m) => <span className="tabular-nums text-xs">{formatKg(m.weightKg)}</span> },
    { key: 'waist', header: 'Waist', render: (m) => <span className="tabular-nums text-xs">{formatCm(m.waistCm)}</span> },
    { key: 'chest', header: 'Chest', render: (m) => <span className="tabular-nums text-xs">{formatCm(m.chestCm)}</span> },
    { key: 'arms', header: 'Arms', render: (m) => <span className="tabular-nums text-xs">{formatCm(m.armsCm)}</span> },
    { key: 'thighs', header: 'Thighs', render: (m) => <span className="tabular-nums text-xs">{formatCm(m.thighsCm)}</span> },
    {
      key: 'custom',
      header: 'Custom',
      render: (m) => {
        const entries = Object.entries(m.customMeasurements ?? {});
        if (entries.length === 0) return <span className="text-zinc-600 text-xs">—</span>;
        return <span className="text-xs text-zinc-400">{entries.map(([k, v]) => `${k}: ${v}cm`).join(', ')}</span>;
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Body Measurements"
        subtitle="Track monthly Weight, Waist, Chest, Arms, Thighs, and gym-configured custom measurement fields."
        breadcrumbs={[{ label: 'Progress & Analytics' }, { label: 'Body Measurements' }]}
        actions={
          <>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className={`${selectClass} w-52 h-9 text-xs`}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setModalOpen(true)} disabled={!memberId}>
              Add Measurement
            </Button>
          </>
        }
      />

      {loading && <LoadingState label="Loading measurements…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState icon={<Ruler className="w-4 h-4" />} title="No body measurements recorded" />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <GlassCard className="space-y-3">
            <h2 className="text-sm font-medium text-white">Measurement Trends (cm)</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#a1a1aa', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                  <YAxis tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ color: '#fff', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', color: '#a1a1aa' }} />
                  <Line type="monotone" dataKey="Chest" stroke="#ffffff" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Waist" stroke="#a1a1aa" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Thighs" stroke="#71717a" strokeWidth={1.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Arms" stroke="#52525b" strokeWidth={1.5} strokeDasharray="4 3" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <DataTable columns={columns} data={[...items].reverse()} rowKey={(m) => m.id} />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Monthly Measurements"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="bm-form" isLoading={submitting}>Save Measurements</Button>
          </>
        }
      >
        <form id="bm-form" onSubmit={handleSave} className="space-y-4">
          <Field label="Measurement Date" required>
            <input type="date" value={measuredDate} onChange={(e) => setMeasuredDate(e.target.value)} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field label="Weight (kg)">
              <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Waist (cm)">
              <input type="number" step="0.1" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Chest (cm)">
              <input type="number" step="0.1" value={chestCm} onChange={(e) => setChestCm(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Arms (cm)">
              <input type="number" step="0.1" value={armsCm} onChange={(e) => setArmsCm(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Thighs (cm)">
              <input type="number" step="0.1" value={thighsCm} onChange={(e) => setThighsCm(e.target.value)} className={inputClass} />
            </Field>
          </div>
          <Field label="Notes">
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className={textareaClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
};
