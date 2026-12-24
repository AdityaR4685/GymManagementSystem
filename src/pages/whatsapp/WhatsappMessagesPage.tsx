import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, MessageSquare, RefreshCw, Send } from 'lucide-react';
import { membersApi, whatsappApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { formatDateTime, getCurrentIsoDate, getErrorMessage, humanizeEnum } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { MemberSummary, WhatsappMessage } from '@/types/models';
import type { WhatsappDirection } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Field, inputClass, selectClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';

export const WhatsappMessagesPage: React.FC = () => {
  const toast = useToast();
  const [messages, setMessages] = useState<WhatsappMessage[]>([]);
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [direction, setDirection] = useState<WhatsappDirection | ''>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const [sendOpen, setSendOpen] = useState(false);
  const [sendMemberId, setSendMemberId] = useState('');
  const [sendType, setSendType] = useState('DAILY_WORKOUT');
  const [sendDate, setSendDate] = useState(getCurrentIsoDate());
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const active = demoStore.members.filter((m) => m.membershipStatus === 'ACTIVE');
        setMembers(active);
        setSendMemberId((p) => p || active[0]?.id || '');
        setMessages(
          demoStore.whatsappMessages.filter((m) => {
            if (direction && m.direction !== direction) return false;
            if (statusFilter && m.status !== statusFilter) return false;
            return true;
          }),
        );
      } else {
        const [memRes, msgRes] = await Promise.all([
          membersApi.list({ membershipStatus: 'ACTIVE', limit: 100 }),
          whatsappApi.listMessages({
            direction: direction || undefined,
            status: statusFilter || undefined,
            limit: 50,
          }),
        ]);
        setMembers(memRes.data);
        setSendMemberId((p) => p || memRes.data[0]?.id || '');
        setMessages(msgRes.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [direction, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRetry = async (msg: WhatsappMessage) => {
    setRetryingId(msg.id);
    try {
      if (env.demoMode) {
        msg.status = 'SENT';
        msg.retryCount = (msg.retryCount ?? 0) + 1;
        msg.errorMessage = null;
        setMessages([...messages]);
      } else {
        await whatsappApi.retryMessage(msg.id);
        await load();
      }
      toast.success('Retry dispatched', 'Idempotent outbound message queued cleanly.');
    } catch (err) {
      toast.error('Retry failed', getErrorMessage(err));
    } finally {
      setRetryingId(null);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendMemberId) {
      toast.warning('Select an active opted-in member.');
      return;
    }
    setSending(true);
    try {
      if (env.demoMode) {
        const mem = members.find((m) => m.id === sendMemberId);
        demoStore.whatsappMessages.unshift({
          id: makeDemoId('wa'),
          memberId: sendMemberId,
          memberName: mem?.fullName ?? 'Member',
          senderOrRecipientE164: mem?.whatsappNumberE164,
          direction: 'OUTBOUND',
          messageType: sendType,
          contentSummary: `Manual outbound ${humanizeEnum(sendType)} triggered for ${sendDate}`,
          status: 'SENT',
          occurredAt: new Date().toISOString(),
        });
      } else {
        await whatsappApi.sendMessage({
          memberId: sendMemberId,
          messageType: sendType,
          targetDate: sendDate,
        });
      }
      toast.success('WhatsApp message sent', 'Queued via official WhatsApp Business Cloud API.');
      setSendOpen(false);
      load();
    } catch (err) {
      toast.error('Send failed', getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const columns: TableColumn<WhatsappMessage>[] = [
    {
      key: 'dir',
      header: 'Direction',
      render: (m) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
          {m.direction === 'INBOUND' ? (
            <ArrowDownLeft className="w-3.5 h-3.5 text-zinc-400" />
          ) : (
            <ArrowUpRight className="w-3.5 h-3.5 text-white" />
          )}
          {humanizeEnum(m.direction)}
        </span>
      ),
    },
    {
      key: 'member',
      header: 'Member / Number',
      render: (m) => (
        <div>
          <p className="text-sm font-medium text-white">{m.memberName ?? 'Unrecognised Sender'}</p>
          <p className="text-xs font-mono text-zinc-500">{m.senderOrRecipientE164 ?? '—'}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (m) => <Badge tone="subtle">{humanizeEnum(m.messageType)}</Badge>,
    },
    {
      key: 'content',
      header: 'Summary',
      render: (m) => (
        <div className="max-w-xs">
          <p className="text-xs text-zinc-200 line-clamp-2">{m.contentSummary}</p>
          {m.errorMessage && (
            <p className="text-[11px] text-zinc-400 mt-0.5">Error: {m.errorMessage}</p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (m) => <Badge status={m.status} />,
    },
    {
      key: 'time',
      header: 'Time',
      render: (m) => <span className="text-xs text-zinc-500 whitespace-nowrap">{formatDateTime(m.occurredAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (m) =>
        m.direction === 'OUTBOUND' && m.status === 'FAILED' ? (
          <Button
            variant="outline"
            size="sm"
            isLoading={retryingId === m.id}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => handleRetry(m)}
          >
            Retry
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="WhatsApp Messages"
        subtitle="Administrative view of two-way WhatsApp Business Cloud API history, incoming member submissions, clarifications, and outbound retries."
        breadcrumbs={[{ label: 'Communication' }, { label: 'WhatsApp Messages' }]}
        actions={
          <>
            <Button variant="outline" size="sm" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={load}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" leftIcon={<Send className="w-3.5 h-3.5" />} onClick={() => setSendOpen(true)}>
              Send Outbound
            </Button>
          </>
        }
      />

      <NoticeBanner variant="disclaimer" title="Backend-Only Meta Webhook Integration">
        Inbound webhooks (<code>/api/v1/webhooks/whatsapp</code>) are called exclusively by Meta with HMAC-SHA256 signature verification. Ambiguous replies appear here as <strong>Needs Clarification</strong> without corrupting member logs.
      </NoticeBanner>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select value={direction} onChange={(e) => setDirection(e.target.value as WhatsappDirection | '')} className={selectClass}>
          <option value="">All Directions</option>
          <option value="INBOUND">Inbound (Member → Gym)</option>
          <option value="OUTBOUND">Outbound (Gym → Member)</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
          <option value="">All Statuses</option>
          <option value="QUEUED">Queued</option>
          <option value="SENT">Sent</option>
          <option value="DELIVERED">Delivered</option>
          <option value="READ">Read</option>
          <option value="PROCESSED">Processed</option>
          <option value="NEEDS_CLARIFICATION">Needs Clarification</option>
          <option value="UNRECOGNISED">Unrecognised</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      {loading && <LoadingState label="Loading WhatsApp history…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && messages.length === 0 && (
        <EmptyState icon={<MessageSquare className="w-4 h-4" />} title="No WhatsApp messages match these filters" />
      )}
      {!loading && !error && messages.length > 0 && (
        <DataTable columns={columns} data={messages} rowKey={(m) => m.id} />
      )}

      <Modal
        isOpen={sendOpen}
        onClose={() => setSendOpen(false)}
        title="Send Approved WhatsApp Message"
        subtitle="Dispatches only to ACTIVE members with valid WhatsApp opt-in consent."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSendOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="wa-send-form" isLoading={sending}>
              Dispatch Message
            </Button>
          </>
        }
      >
        <form id="wa-send-form" onSubmit={handleSend} className="space-y-4">
          <Field label="Member" required>
            <select value={sendMemberId} onChange={(e) => setSendMemberId(e.target.value)} className={selectClass}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName} ({m.whatsappNumberE164})</option>
              ))}
            </select>
          </Field>
          <Field label="Message Type" required>
            <select value={sendType} onChange={(e) => setSendType(e.target.value)} className={selectClass}>
              <option value="DAILY_WORKOUT">Daily Workout</option>
              <option value="DAILY_DIET">Daily Diet</option>
              <option value="CLARIFICATION">Clarification Prompt</option>
            </select>
          </Field>
          <Field label="Target Date" required>
            <input type="date" value={sendDate} onChange={(e) => setSendDate(e.target.value)} className={inputClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
};
