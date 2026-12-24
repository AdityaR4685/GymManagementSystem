import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck2, Save } from 'lucide-react';
import { attendanceApi, membersApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { ATTENDANCE_STATUS_OPTIONS } from '@/config/constants';
import { getCurrentIsoDate, getErrorMessage } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { AttendanceRecord } from '@/types/models';
import type { AttendanceStatus } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/shared/Button';
import { Badge } from '@/components/shared/Badge';
import { GlassCard } from '@/components/cards/GlassCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { inputClass, selectClass } from '@/components/forms/Field';
import { NoticeBanner } from '@/components/shared/NoticeBanner';

export const AttendancePage: React.FC = () => {
  const toast = useToast();
  const [date, setDate] = useState(getCurrentIsoDate());
  const [rows, setRows] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const activeMembers = demoStore.members.filter((m) => m.membershipStatus === 'ACTIVE');
        const merged: AttendanceRecord[] = activeMembers.map((m) => {
          const existing = demoStore.attendance.find(
            (a) => a.memberId === m.id && a.attendanceDate === date,
          );
          return (
            existing ?? {
              memberId: m.id,
              memberCode: m.memberCode,
              memberName: m.fullName,
              attendanceDate: date,
              status: 'UNMARKED',
              notes: '',
            }
          );
        });
        setRows(merged);
      } else {
        const [attList, memberRes] = await Promise.all([
          attendanceApi.list({ date }),
          membersApi.list({ membershipStatus: 'ACTIVE', limit: 100 }),
        ]);
        const byMember = new Map(attList.map((r) => [r.memberId, r]));
        const merged: AttendanceRecord[] = memberRes.data.map((m) => {
          const existing = byMember.get(m.id);
          return (
            existing ?? {
              memberId: m.id,
              memberCode: m.memberCode,
              memberName: m.fullName,
              attendanceDate: date,
              status: 'UNMARKED',
              notes: '',
            }
          );
        });
        setRows(merged);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const updateRow = (memberId: string, patch: Partial<AttendanceRecord>) => {
    setRows((prev) => prev.map((r) => (r.memberId === memberId ? { ...r, ...patch } : r)));
  };

  const handleSave = async () => {
    const entries = rows
      .filter((r) => r.status !== 'UNMARKED')
      .map((r) => ({
        memberId: r.memberId,
        status: r.status as AttendanceStatus,
        notes: r.notes?.trim() || null,
      }));
    if (entries.length === 0) {
      toast.warning('Mark at least one member before saving.');
      return;
    }
    setSaving(true);
    try {
      if (env.demoMode) {
        entries.forEach((entry) => {
          const idx = demoStore.attendance.findIndex(
            (a) => a.memberId === entry.memberId && a.attendanceDate === date,
          );
          const sourceRow = rows.find((r) => r.memberId === entry.memberId);
          const next: AttendanceRecord = {
            memberId: entry.memberId,
            memberCode: sourceRow?.memberCode,
            memberName: sourceRow?.memberName,
            attendanceDate: date,
            status: entry.status,
            notes: entry.notes,
          };
          if (idx >= 0) demoStore.attendance[idx] = next;
          else demoStore.attendance.push(next);
        });
        toast.success('Attendance saved', `${entries.length} records updated for ${date}.`);
      } else {
        const res = await attendanceApi.saveBulk({ attendanceDate: date, entries });
        toast.success('Attendance saved', `${res.recordedCount} records saved for ${date}.`);
      }
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const counts = rows.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        subtitle="Daily attendance register for active members only. Scheduled rest days are never classified as absences."
        breadcrumbs={[{ label: 'Daily Operations' }, { label: 'Attendance' }]}
        actions={
          <>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 rounded-xl bg-[#0e0e11] border border-white/12 px-3 text-xs text-white focus:outline-none focus:border-white/40"
              aria-label="Attendance date"
            />
            <Button
              variant="primary"
              size="sm"
              isLoading={saving}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              onClick={handleSave}
            >
              Save Register
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <GlassCard padded={false} className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Present</p>
          <p className="font-display text-3xl text-white mt-1">{counts.PRESENT ?? 0}</p>
        </GlassCard>
        <GlassCard padded={false} className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Absent</p>
          <p className="font-display text-3xl text-white mt-1">{counts.ABSENT ?? 0}</p>
        </GlassCard>
        <GlassCard padded={false} className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Approved Leave</p>
          <p className="font-display text-3xl text-white mt-1">{counts.APPROVED_LEAVE ?? 0}</p>
        </GlassCard>
        <GlassCard padded={false} className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Rest Day</p>
          <p className="font-display text-3xl text-white mt-1">{counts.SCHEDULED_REST_DAY ?? 0}</p>
        </GlassCard>
      </div>

      <NoticeBanner variant="info">
        Archived and discontinued members are automatically excluded from daily attendance registers.
      </NoticeBanner>

      {loading && <LoadingState label="Loading attendance register…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && rows.length === 0 && (
        <EmptyState icon={<CalendarCheck2 className="w-4 h-4" />} title="No active members to mark" />
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="rounded-2xl border border-white/8 bg-[#0b0b0d] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02] text-[11px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="px-4 py-3 font-medium w-56">Status</th>
                <th className="px-4 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.map((r) => (
                <tr key={r.memberId} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div>
                        <p className="text-sm font-medium text-white">{r.memberName ?? r.memberId}</p>
                        <p className="text-xs text-zinc-500">{r.memberCode}</p>
                      </div>
                      {r.leaveRequestId && <Badge tone="outline">Holiday Linked</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) =>
                        updateRow(r.memberId, {
                          status: e.target.value as AttendanceStatus | 'UNMARKED',
                        })
                      }
                      className={`${selectClass} h-9 text-xs`}
                    >
                      <option value="UNMARKED">— Unmarked —</option>
                      {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      value={r.notes ?? ''}
                      onChange={(e) => updateRow(r.memberId, { notes: e.target.value })}
                      placeholder="Optional note…"
                      className={`${inputClass} h-9 text-xs`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
