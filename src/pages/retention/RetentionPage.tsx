import React, { useCallback, useEffect, useState } from 'react';
import { Archive, AlertTriangle, RefreshCw, RotateCcw, ShieldAlert } from 'lucide-react';
import { retentionApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { canAccessRetentionAdmin } from '@/utils/permissions';
import { DISCLAIMERS, HOLD_CATEGORY_OPTIONS } from '@/config/constants';
import { cn, formatDate, formatDateTime, getCurrentIsoDate, getErrorMessage, humanizeEnum } from '@/utils/format';
import type {
  ArchivedMember,
  DeletionJob,
  LegalRetentionHold,
  RetentionPolicy,
} from '@/types/models';
import type { CountdownAnchor, HoldCategory, RetentionApprovalStatus } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { CheckboxField, Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';

type Tab = 'archived' | 'jobs' | 'holds' | 'policy';

export const RetentionPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isOwnerUser = canAccessRetentionAdmin(user);

  const [tab, setTab] = useState<Tab>('archived');
  const [archived, setArchived] = useState<ArchivedMember[]>([]);
  const [jobs, setJobs] = useState<DeletionJob[]>([]);
  const [holds, setHolds] = useState<LegalRetentionHold[]>([]);
  const [policy, setPolicy] = useState<RetentionPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reactivate modal
  const [reactivateTarget, setReactivateTarget] = useState<ArchivedMember | null>(null);
  const [reStart, setReStart] = useState(getCurrentIsoDate());
  const [reEnd, setReEnd] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [reConsent, setReConsent] = useState(false);
  const [reNotes, setReNotes] = useState('');

  // Legal hold modal
  const [holdTarget, setHoldTarget] = useState<ArchivedMember | null>(null);
  const [holdCategory, setHoldCategory] = useState<HoldCategory>('LEGAL_DISPUTE');
  const [holdReason, setHoldReason] = useState('');
  const [holdRef, setHoldRef] = useState('');
  const [holdReviewDate, setHoldReviewDate] = useState('');

  // Policy editable state
  const [policyDays, setPolicyDays] = useState(90);
  const [policyAnchor, setPolicyAnchor] = useState<CountdownAnchor>('DISCONTINUED_AT');
  const [policyNotice, setPolicyNotice] = useState(false);
  const [policyNoticeDays, setPolicyNoticeDays] = useState('');
  const [policyApproval, setPolicyApproval] = useState<RetentionApprovalStatus>('PENDING_APPROVAL');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        setArchived([...demoStore.archivedMembers]);
        if (isOwnerUser) {
          setJobs([...demoStore.deletionJobs]);
          setHolds([...demoStore.legalHolds]);
          const cur = demoStore.retentionPolicies[0] ?? null;
          setPolicy(cur);
        }
      } else {
        if (tab === 'archived') {
          const res = await retentionApi.listArchivedMembers({ limit: 50 });
          setArchived(res.data);
        } else if (tab === 'jobs' && isOwnerUser) {
          const res = await retentionApi.listDeletionJobs({ limit: 50 });
          setJobs(res.data);
        } else if (tab === 'holds' && isOwnerUser) {
          const list = await retentionApi.listLegalHolds();
          setHolds(list);
        } else if (tab === 'policy' && isOwnerUser) {
          const list = await retentionApi.listPolicies();
          setPolicy(list.find((p) => p.isCurrent) ?? list[0] ?? null);
        }
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, isOwnerUser]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!policy) return;
    setPolicyDays(policy.retentionDurationDays);
    setPolicyAnchor(policy.countdownAnchor);
    setPolicyNotice(policy.advanceNoticeEnabled);
    setPolicyNoticeDays(policy.advanceNoticeDaysBefore ? String(policy.advanceNoticeDaysBefore) : '');
    setPolicyApproval(policy.approvalStatus);
  }, [policy]);

  const handleReactivate = async () => {
    if (!reactivateTarget) return;
    if (!reConsent) {
      toast.warning('WhatsApp consent reconfirmation is mandatory.');
      return;
    }
    if (reEnd < reStart) {
      toast.warning('New end date cannot precede start date.');
      return;
    }
    setSubmitting(true);
    try {
      if (env.demoMode) {
        demoStore.archivedMembers = demoStore.archivedMembers.filter(
          (m) => m.memberId !== reactivateTarget.memberId,
        );
        const existing = demoStore.members.find((m) => m.id === reactivateTarget.memberId);
        if (existing) {
          existing.membershipStatus = 'ACTIVE';
          existing.deletionStatus = 'NOT_SCHEDULED';
          existing.subscriptionStartDate = reStart;
          existing.subscriptionEndDate = reEnd;
        }
        demoStore.deletionJobs.forEach((j) => {
          if (j.memberId === reactivateTarget.memberId && j.status === 'PENDING') {
            j.status = 'CANCELLED';
          }
        });
      } else {
        await retentionApi.reactivateMember(reactivateTarget.memberId, {
          newSubscriptionStartDate: reStart,
          newSubscriptionEndDate: reEnd,
          whatsappConsentReconfirmed: reConsent,
          notes: reNotes.trim() || undefined,
        });
      }
      toast.success('Member reactivated', 'Scheduled deletion cancelled and prior history preserved.');
      setReactivateTarget(null);
      setReConsent(false);
      setReNotes('');
      load();
    } catch (err) {
      toast.error('Reactivation failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyHold = async () => {
    if (!holdTarget || !holdReason.trim()) {
      toast.warning('Hold reason is mandatory.');
      return;
    }
    setSubmitting(true);
    try {
      if (env.demoMode) {
        holdTarget.hasLegalHold = true;
        holdTarget.deletionStatus = 'HOLD_APPLIED';
        demoStore.legalHolds.unshift({
          id: makeDemoId('lh'),
          memberId: holdTarget.memberId,
          memberCode: holdTarget.memberCode,
          memberName: holdTarget.fullName,
          holdCategory,
          reason: holdReason.trim(),
          legalReference: holdRef.trim() || null,
          reviewDate: holdReviewDate || null,
          isActive: true,
          placedAt: new Date().toISOString(),
        });
      } else {
        await retentionApi.applyLegalHold(holdTarget.memberId, {
          holdCategory,
          reason: holdReason.trim(),
          legalReference: holdRef.trim() || undefined,
          reviewDate: holdReviewDate || undefined,
        });
      }
      toast.success('Legal retention hold applied', 'Automatic deletion paused until explicitly lifted.');
      setHoldTarget(null);
      setHoldReason('');
      setHoldRef('');
      load();
    } catch (err) {
      toast.error('Hold failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReleaseHold = async (hold: LegalRetentionHold) => {
    try {
      if (env.demoMode) {
        hold.isActive = false;
        hold.releasedAt = new Date().toISOString();
        const mem = demoStore.archivedMembers.find((m) => m.memberId === hold.memberId);
        if (mem) {
          mem.hasLegalHold = false;
          mem.deletionStatus = 'PENDING';
        }
      } else {
        await retentionApi.releaseLegalHold(hold.id, { releaseNotes: 'Released by Owner' });
      }
      toast.success('Legal hold released');
      load();
    } catch (err) {
      toast.error('Release failed', getErrorMessage(err));
    }
  };

  const handleRetryJob = async (job: DeletionJob) => {
    try {
      if (env.demoMode) {
        job.status = 'PENDING';
        job.retryCount += 1;
        setJobs([...demoStore.deletionJobs]);
      } else {
        await retentionApi.retryDeletionJob(job.jobId);
        load();
      }
      toast.success('Deletion job re-queued', 'Will execute safely inside the backend BullMQ worker.');
    } catch (err) {
      toast.error('Retry failed', getErrorMessage(err));
    }
  };

  const handleSavePolicy = async () => {
    if (!policy) return;
    setSubmitting(true);
    try {
      const payload = {
        policyName: policy.policyName,
        retentionDurationDays: Math.max(0, Number(policyDays)),
        countdownAnchor: policyAnchor,
        advanceNoticeEnabled: policyNotice,
        advanceNoticeDaysBefore: policyNotice && policyNoticeDays ? Number(policyNoticeDays) : null,
        advanceNoticeMaxSends: policy.advanceNoticeMaxSends,
        extensionAllowed: policy.extensionAllowed,
        approvalStatus: policyApproval,
        effectiveDate: policy.effectiveDate || getCurrentIsoDate(),
      };
      if (env.demoMode) {
        Object.assign(policy, payload);
        setPolicy({ ...policy });
      } else {
        const updated = await retentionApi.updateCurrentPolicy(payload);
        setPolicy(updated);
      }
      toast.success('Retention policy updated');
    } catch (err) {
      toast.error('Policy save failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const archivedCols: TableColumn<ArchivedMember>[] = [
    {
      key: 'member',
      header: 'Archived Member',
      render: (m) => (
        <div>
          <p className="font-medium text-white">{m.fullName}</p>
          <p className="text-xs text-zinc-500">{m.memberCode} · {m.whatsappNumberE164}</p>
        </div>
      ),
    },
    { key: 'archivedAt', header: 'Archived On', render: (m) => <span className="text-xs text-zinc-300">{formatDate(m.archivedAt)}</span> },
    { key: 'scheduled', header: 'Scheduled Deletion', render: (m) => <span className="text-xs text-zinc-300">{formatDate(m.deletionScheduledAt)}</span> },
    {
      key: 'remaining',
      header: 'Remaining',
      render: (m) => (
        <span className="text-xs text-white tabular-nums">
          {m.remainingDays !== null && m.remainingDays !== undefined ? `${m.remainingDays} days` : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Deletion Status',
      render: (m) => <Badge status={m.deletionStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (m) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setReactivateTarget(m)}
          >
            Reactivate
          </Button>
          {isOwnerUser && !m.hasLegalHold && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ShieldAlert className="w-3.5 h-3.5" />}
              onClick={() => setHoldTarget(m)}
            >
              Hold
            </Button>
          )}
        </div>
      ),
    },
  ];

  const jobCols: TableColumn<DeletionJob>[] = [
    { key: 'jobId', header: 'Job / Member UUID', render: (j) => <div><p className="font-mono text-xs text-white">{j.jobId}</p><p className="font-mono text-[10px] text-zinc-500">{j.memberId}</p></div> },
    { key: 'sched', header: 'Scheduled For', render: (j) => <span className="text-xs text-zinc-300">{formatDateTime(j.scheduledFor)}</span> },
    { key: 'status', header: 'Status', render: (j) => <Badge status={j.status} /> },
    { key: 'retries', header: 'Retries', render: (j) => <span className="text-xs tabular-nums">{j.retryCount}</span> },
    { key: 'err', header: 'Failure Detail', render: (j) => j.lastErrorDetail ? <span className="text-xs text-zinc-300">{j.lastErrorStep}: {j.lastErrorDetail}</span> : <span className="text-xs text-zinc-600">—</span> },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (j) =>
        j.status === 'FAILED' ? (
          <Button variant="outline" size="sm" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => handleRetryJob(j)}>
            Retry
          </Button>
        ) : null,
    },
  ];

  const tabs: { key: Tab; label: string; ownerOnly?: boolean }[] = [
    { key: 'archived', label: 'Archived Members' },
    { key: 'jobs', label: 'Deletion Jobs', ownerOnly: true },
    { key: 'holds', label: 'Legal Retention Holds', ownerOnly: true },
    { key: 'policy', label: 'Retention Policy', ownerOnly: true },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Retention & Archive"
        subtitle="Manage discontinued members, reactivation before deletion, legal retention exceptions, BullMQ deletion job monitoring, and retention policy approval."
        breadcrumbs={[{ label: 'Administration' }, { label: 'Retention & Archive' }]}
        badge={<Badge tone="dashed">PC-025 Pending Approval</Badge>}
      />

      <div className="space-y-2.5">
        <NoticeBanner variant="warning" title="Retention Duration Is Pending Owner Approval">
          {DISCLAIMERS.retentionProposed}
        </NoticeBanner>
        <NoticeBanner variant="disclaimer">{DISCLAIMERS.externalWhatsApp}</NoticeBanner>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-white/8">
        {tabs
          .filter((t) => !t.ownerOnly || isOwnerUser)
          .map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'px-4 py-2.5 text-xs font-medium rounded-t-xl border-b-2 transition-colors whitespace-nowrap cursor-pointer',
                tab === t.key
                  ? 'border-white text-white bg-white/[0.04]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-200',
              )}
            >
              {t.label}
            </button>
          ))}
      </div>

      {loading && <LoadingState label="Loading retention records…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && tab === 'archived' && (
        <>
          {!isOwnerUser && (
            <NoticeBanner variant="info" title="Trainer Archive Scope (PC-030 Pending)">
              Access to archived members is controlled by the backend setting <code>archived_member_access_scope</code> (fail-closed default: <strong>OWNER_ONLY</strong>).
            </NoticeBanner>
          )}
          {archived.length === 0 ? (
            <EmptyState icon={<Archive className="w-4 h-4" />} title="No archived members" />
          ) : (
            <DataTable columns={archivedCols} data={archived} rowKey={(m) => m.memberId} />
          )}
        </>
      )}

      {!loading && !error && tab === 'jobs' && isOwnerUser && (
        <div className="space-y-4">
          <NoticeBanner variant="info" title="Backend-Only Deletion Execution">
            Permanent database and private cloud storage deletion runs strictly inside the authenticated Redis + BullMQ worker. Failed deletions are never marked COMPLETED.
          </NoticeBanner>
          {jobs.length === 0 ? (
            <EmptyState icon={<AlertTriangle className="w-4 h-4" />} title="No deletion jobs found" />
          ) : (
            <DataTable columns={jobCols} data={jobs} rowKey={(j) => j.jobId} />
          )}
        </div>
      )}

      {!loading && !error && tab === 'holds' && isOwnerUser && (
        <div className="space-y-4">
          {holds.length === 0 ? (
            <EmptyState title="No active or historical legal holds" />
          ) : (
            holds.map((h) => (
              <GlassCard key={h.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-medium text-white">{h.memberName ?? h.memberId}</h3>
                    <Badge tone="warning">EXCEPTION · {humanizeEnum(h.holdCategory)}</Badge>
                    <Badge status={h.isActive ? 'HOLD_APPLIED' : 'CANCELLED'}>
                      {h.isActive ? 'Active Hold' : 'Released'}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-300">{h.reason}</p>
                  <p className="text-[11px] text-zinc-500">
                    Ref: {h.legalReference ?? '—'} · Placed {formatDate(h.placedAt)}
                    {h.reviewDate ? ` · Review ${formatDate(h.reviewDate)}` : ''}
                  </p>
                </div>
                {h.isActive && (
                  <Button variant="outline" size="sm" onClick={() => handleReleaseHold(h)}>
                    Release Hold
                  </Button>
                )}
              </GlassCard>
            ))
          )}
        </div>
      )}

      {!loading && !error && tab === 'policy' && isOwnerUser && policy && (
        <GlassCard className="space-y-5 max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-medium text-white">{policy.policyName}</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Automated deletion only executes when status is <strong>APPROVED</strong>.
              </p>
            </div>
            <Badge status={policy.approvalStatus} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Proposed Retention Days (PC-025)" required>
              <input type="number" min={0} value={policyDays} onChange={(e) => setPolicyDays(Number(e.target.value))} className={inputClass} />
            </Field>
            <Field label="Countdown Anchor (PC-026)" required>
              <select value={policyAnchor} onChange={(e) => setPolicyAnchor(e.target.value as CountdownAnchor)} className={selectClass}>
                <option value="DISCONTINUED_AT">Discontinued Date</option>
                <option value="SUBSCRIPTION_END_DATE">Subscription End Date</option>
              </select>
            </Field>
            <Field label="Approval Status">
              <select value={policyApproval} onChange={(e) => setPolicyApproval(e.target.value as RetentionApprovalStatus)} className={selectClass}>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="PROPOSED">Proposed</option>
                <option value="APPROVED">Approved</option>
              </select>
            </Field>
            <Field label="Advance Notice Lead Days (PC-028)">
              <input type="number" min={1} disabled={!policyNotice} value={policyNoticeDays} onChange={(e) => setPolicyNoticeDays(e.target.value)} placeholder="e.g. 7" className={inputClass} />
            </Field>
          </div>

          <CheckboxField
            checked={policyNotice}
            onChange={setPolicyNotice}
            label="Enable advance WhatsApp deletion notice (PC-027)"
            description="Requires Meta-approved template prior to enabling."
          />

          <NoticeBanner variant="disclaimer">{DISCLAIMERS.backupReconciliation}</NoticeBanner>

          <div className="flex justify-end">
            <Button variant="primary" isLoading={submitting} onClick={handleSavePolicy}>
              Save Retention Policy
            </Button>
          </div>
        </GlassCard>
      )}

      {/* Reactivate Modal */}
      <Modal
        isOpen={Boolean(reactivateTarget)}
        onClose={() => setReactivateTarget(null)}
        title="Reactivate Archived Member"
        subtitle={reactivateTarget ? `${reactivateTarget.fullName} — cancels pending deletion & restores history` : ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReactivateTarget(null)}>Cancel</Button>
            <Button variant="primary" isLoading={submitting} onClick={handleReactivate}>
              Reactivate Member
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="New Start Date" required>
              <input type="date" value={reStart} onChange={(e) => setReStart(e.target.value)} className={inputClass} />
            </Field>
            <Field label="New End Date" required>
              <input type="date" value={reEnd} onChange={(e) => setReEnd(e.target.value)} className={inputClass} />
            </Field>
          </div>
          <CheckboxField
            checked={reConsent}
            onChange={setReConsent}
            label="WhatsApp consent reconfirmed"
            description="Mandatory before restoring outbound WhatsApp scheduling."
          />
          <Field label="Reactivation Notes">
            <textarea value={reNotes} onChange={(e) => setReNotes(e.target.value)} className={textareaClass} />
          </Field>
        </div>
      </Modal>

      {/* Legal Hold Modal */}
      <Modal
        isOpen={Boolean(holdTarget)}
        onClose={() => setHoldTarget(null)}
        title="Apply Legal Retention Hold"
        subtitle={holdTarget ? `EXCEPTION (PC-031) — pauses automatic deletion for ${holdTarget.fullName}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setHoldTarget(null)}>Cancel</Button>
            <Button variant="danger" isLoading={submitting} onClick={handleApplyHold}>
              Apply Legal Hold
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Hold Category" required>
            <select value={holdCategory} onChange={(e) => setHoldCategory(e.target.value as HoldCategory)} className={selectClass}>
              {HOLD_CATEGORY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Reason" required>
            <textarea value={holdReason} onChange={(e) => setHoldReason(e.target.value)} placeholder="Describe legal obligation or dispute…" className={textareaClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Legal Reference">
              <input value={holdRef} onChange={(e) => setHoldRef(e.target.value)} placeholder="REF-2027-001" className={inputClass} />
            </Field>
            <Field label="Review Date">
              <input type="date" value={holdReviewDate} onChange={(e) => setHoldReviewDate(e.target.value)} className={inputClass} />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
};
