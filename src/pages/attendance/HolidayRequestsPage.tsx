import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Check, X } from 'lucide-react';
import { attendanceApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { formatDate, getErrorMessage, humanizeEnum } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { LeaveRequest } from '@/types/models';
import type { LeaveRequestStatus } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Modal } from '@/components/modals/Modal';
import { Field, textareaClass } from '@/components/forms/Field';

export const HolidayRequestsPage: React.FC = () => {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState<LeaveRequestStatus | ''>('PENDING');
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewItem, setReviewItem] = useState<LeaveRequest | null>(null);
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        setRequests(
          demoStore.leaveRequests.filter((r) => !statusFilter || r.status === statusFilter),
        );
      } else {
        const res = await attendanceApi.listLeaveRequests({
          status: statusFilter || undefined,
          limit: 50,
        });
        setRequests(res.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openReview = (item: LeaveRequest, d: 'APPROVED' | 'REJECTED') => {
    setReviewItem(item);
    setDecision(d);
    setRemarks('');
  };

  const handleConfirmReview = async () => {
    if (!reviewItem) return;
    setSubmitting(true);
    try {
      if (env.demoMode) {
        reviewItem.status = decision;
        reviewItem.trainerRemarks = remarks.trim() || null;
        reviewItem.reviewedAt = new Date().toISOString();
        if (decision === 'APPROVED') {
          demoStore.scheduleAdjustments.unshift({
            id: makeDemoId('sa'),
            memberId: reviewItem.memberId,
            memberName: reviewItem.memberName,
            leaveRequestId: reviewItem.id,
            missedWorkoutSummary: [`Session during ${reviewItem.startDate}–${reviewItem.endDate}`],
            proposedSchedule: [
              {
                memberWorkoutDayId: makeDemoId('d'),
                dayTitle: 'Shifted Workout Day',
                originalDate: reviewItem.startDate,
                scheduledDate: reviewItem.endDate,
              },
            ],
            status: 'PENDING_APPROVAL',
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        await attendanceApi.reviewLeaveRequest(reviewItem.id, {
          decision,
          trainerRemarks: remarks.trim() || undefined,
        });
      }
      toast.success(
        `Holiday request ${decision.toLowerCase()}`,
        decision === 'APPROVED'
          ? 'Attendance updated to Approved Leave and schedule adjustment queued.'
          : 'Member notification recorded.',
      );
      setReviewItem(null);
      load();
    } catch (err) {
      toast.error('Review failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Holiday Requests"
        subtitle="Member leave requests submitted via WhatsApp. Approval marks Approved Leave in attendance and triggers a suggested schedule adjustment."
        breadcrumbs={[{ label: 'Daily Operations' }, { label: 'Holiday Requests' }]}
      />

      <div className="flex flex-wrap gap-2">
        {(['PENDING', 'APPROVED', 'REJECTED', ''] as const).map((s) => (
          <Button
            key={s || 'ALL'}
            size="sm"
            variant={statusFilter === s ? 'primary' : 'outline'}
            onClick={() => setStatusFilter(s)}
          >
            {s ? humanizeEnum(s) : 'All Requests'}
          </Button>
        ))}
      </div>

      {loading && <LoadingState label="Loading holiday requests…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && requests.length === 0 && (
        <EmptyState
          icon={<CalendarClock className="w-4 h-4" />}
          title="No holiday requests in this queue"
          description="Inbound WhatsApp holiday requests appear here automatically for trainer review."
        />
      )}

      {!loading && !error && requests.length > 0 && (
        <div className="space-y-3">
          {requests.map((req) => (
            <GlassCard key={req.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-medium text-white">{req.memberName}</h3>
                  {req.memberCode && <span className="text-xs text-zinc-500">{req.memberCode}</span>}
                  <Badge status={req.status} />
                  <Badge tone="dashed">
                    {req.source === 'MEMBER_WHATSAPP' ? 'Member-WhatsApp' : 'Trainer-Website'}
                  </Badge>
                </div>
                <p className="text-sm text-zinc-300">
                  {formatDate(req.startDate)} → {formatDate(req.endDate)}
                </p>
                {req.reason && <p className="text-xs text-zinc-400">Reason: {req.reason}</p>}
                {req.trainerRemarks && (
                  <p className="text-xs text-zinc-500 italic">Trainer remarks: {req.trainerRemarks}</p>
                )}
              </div>

              {req.status === 'PENDING' && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<X className="w-3.5 h-3.5" />}
                    onClick={() => openReview(req, 'REJECTED')}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Check className="w-3.5 h-3.5" />}
                    onClick={() => openReview(req, 'APPROVED')}
                  >
                    Approve
                  </Button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        title={`${decision === 'APPROVED' ? 'Approve' : 'Reject'} Holiday Request`}
        subtitle={
          reviewItem
            ? `${reviewItem.memberName} · ${formatDate(reviewItem.startDate)} to ${formatDate(reviewItem.endDate)}`
            : ''
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReviewItem(null)}>Cancel</Button>
            <Button
              variant={decision === 'APPROVED' ? 'primary' : 'danger'}
              isLoading={submitting}
              onClick={handleConfirmReview}
            >
              Confirm {decision === 'APPROVED' ? 'Approval' : 'Rejection'}
            </Button>
          </>
        }
      >
        <Field label="Trainer Remarks (Optional)">
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder={
              decision === 'APPROVED'
                ? 'Enjoy your break; schedule adjustment will be prepared for review.'
                : 'Explain reason for declining…'
            }
            className={textareaClass}
          />
        </Field>
      </Modal>
    </div>
  );
};
