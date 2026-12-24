import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Check, History, X } from 'lucide-react';
import { attendanceApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { formatDate, getErrorMessage, humanizeEnum } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { ScheduleAdjustment, ScheduleAdjustmentItem } from '@/types/models';
import type { ScheduleAdjustmentStatus } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { CheckboxField, inputClass } from '@/components/forms/Field';

export const ScheduleAdjustmentsPage: React.FC = () => {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState<ScheduleAdjustmentStatus | ''>('PENDING_APPROVAL');
  const [items, setItems] = useState<ScheduleAdjustment[]>([]);
  const [editedDates, setEditedDates] = useState<Record<string, ScheduleAdjustmentItem[]>>({});
  const [sendWhatsapp, setSendWhatsapp] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = env.demoMode
        ? demoStore.scheduleAdjustments.filter((s) => !statusFilter || s.status === statusFilter)
        : await attendanceApi.listScheduleAdjustments({
            status: statusFilter || undefined,
          });
      setItems(list);
      const map: Record<string, ScheduleAdjustmentItem[]> = {};
      const wa: Record<string, boolean> = {};
      list.forEach((item) => {
        map[item.id] = (item.approvedSchedule ?? item.proposedSchedule ?? []).map((p) => ({ ...p }));
        wa[item.id] = true;
      });
      setEditedDates(map);
      setSendWhatsapp(wa);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDateChange = (adjId: string, idx: number, scheduledDate: string) => {
    setEditedDates((prev) => ({
      ...prev,
      [adjId]: (prev[adjId] ?? []).map((row, i) => (i === idx ? { ...row, scheduledDate } : row)),
    }));
  };

  const handleDecision = async (
    item: ScheduleAdjustment,
    decision: 'APPROVED' | 'MODIFIED_APPROVED' | 'REJECTED',
  ) => {
    setSubmittingId(item.id);
    const approvedSchedule = editedDates[item.id] ?? item.proposedSchedule;
    try {
      if (env.demoMode) {
        item.status = decision;
        item.approvedSchedule = approvedSchedule;
        item.reviewedAt = new Date().toISOString();
      } else {
        await attendanceApi.approveScheduleAdjustment(item.id, {
          decision,
          approvedSchedule,
          sendWhatsappUpdate: Boolean(sendWhatsapp[item.id]),
        });
      }
      toast.success(
        `Adjustment ${humanizeEnum(decision)}`,
        decision === 'REJECTED'
          ? 'Member schedule left unchanged.'
          : sendWhatsapp[item.id]
            ? 'Updated schedule saved and WhatsApp notification queued.'
            : 'Updated schedule saved.',
      );
      load();
    } catch (err) {
      toast.error('Action failed', getErrorMessage(err));
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule Adjustments"
        subtitle="System-suggested post-holiday workout shifts. Adjustments never apply automatically — explicit trainer approval is mandatory."
        breadcrumbs={[{ label: 'Daily Operations' }, { label: 'Schedule Adjustments' }]}
      />

      <div className="flex flex-wrap gap-2">
        {(['PENDING_APPROVAL', 'APPROVED', 'MODIFIED_APPROVED', 'REJECTED', ''] as const).map((s) => (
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

      {loading && <LoadingState label="Loading schedule adjustments…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          icon={<History className="w-4 h-4" />}
          title="No schedule adjustments in this queue"
          description="Approving a holiday request automatically suggests adjusted workout dates here."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-4">
          {items.map((item) => {
            const schedule = editedDates[item.id] ?? [];
            const isPending = item.status === 'PENDING_APPROVAL';
            return (
              <GlassCard key={item.id} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-medium text-white">
                        {item.memberName ?? item.memberId}
                      </h3>
                      <Badge status={item.status} />
                    </div>
                    {Array.isArray(item.missedWorkoutSummary) &&
                      item.missedWorkoutSummary.length > 0 && (
                        <p className="text-xs text-zinc-400 mt-1">
                          Missed: {item.missedWorkoutSummary.join(', ')}
                        </p>
                      )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {schedule.map((row, idx) => (
                    <div
                      key={row.memberWorkoutDayId}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center p-3 rounded-xl bg-white/[0.02] border border-white/8 text-xs"
                    >
                      <div className="flex items-center gap-2 text-white font-medium">
                        <CalendarDays className="w-3.5 h-3.5 text-zinc-500" />
                        <span>{row.dayTitle ?? 'Workout Day'}</span>
                      </div>
                      <span className="text-zinc-500">
                        Original: {formatDate(row.originalDate)}
                      </span>
                      <input
                        type="date"
                        disabled={!isPending}
                        value={row.scheduledDate}
                        onChange={(e) => handleDateChange(item.id, idx, e.target.value)}
                        className={`${inputClass} h-8 text-xs`}
                      />
                    </div>
                  ))}
                </div>

                {isPending && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/8">
                    <div className="max-w-xs">
                      <CheckboxField
                        checked={Boolean(sendWhatsapp[item.id])}
                        onChange={(v) =>
                          setSendWhatsapp((prev) => ({ ...prev, [item.id]: v }))
                        }
                        label="Send revised schedule via WhatsApp"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={submittingId === item.id}
                        leftIcon={<X className="w-3.5 h-3.5" />}
                        onClick={() => handleDecision(item, 'REJECTED')}
                      >
                        Reject
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={submittingId === item.id}
                        onClick={() => handleDecision(item, 'MODIFIED_APPROVED')}
                      >
                        Modify &amp; Approve
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={submittingId === item.id}
                        leftIcon={<Check className="w-3.5 h-3.5" />}
                        onClick={() => handleDecision(item, 'APPROVED')}
                      >
                        Approve Suggested
                      </Button>
                    </div>
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
