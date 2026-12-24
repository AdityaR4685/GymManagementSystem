import React, { useCallback, useEffect, useState } from 'react';
import { Shield, ShieldCheck } from 'lucide-react';
import { settingsApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { formatDateTime, getErrorMessage, humanizeEnum } from '@/utils/format';
import type { AuditLogEntry } from '@/types/models';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/shared/Badge';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { inputClass } from '@/components/forms/Field';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const q = entityFilter.trim().toLowerCase();
        setLogs(
          demoStore.auditLogs.filter(
            (l) => !q || l.entityType.toLowerCase().includes(q) || l.action.toLowerCase().includes(q),
          ),
        );
      } else {
        const res = await settingsApi.listAuditLogs({
          entityType: entityFilter.trim() || undefined,
          limit: 50,
        });
        setLogs(res.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [entityFilter]);

  useEffect(() => {
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
  }, [load]);

  const columns: TableColumn<AuditLogEntry>[] = [
    { key: 'time', header: 'Timestamp', render: (l) => <span className="text-xs text-zinc-400 whitespace-nowrap">{formatDateTime(l.createdAt)}</span> },
    { key: 'actor', header: 'Actor', render: (l) => <div><p className="text-sm text-white">{l.actorName ?? l.actorRole}</p><Badge tone="muted">{l.actorRole}</Badge></div> },
    { key: 'action', header: 'Action', render: (l) => <Badge tone="outline">{humanizeEnum(l.action)}</Badge> },
    { key: 'entity', header: 'Entity', render: (l) => <span className="font-mono text-xs text-zinc-300">{l.entityType}</span> },
    { key: 'entityId', header: 'Record ID', render: (l) => <span className="font-mono text-[11px] text-zinc-500">{l.entityId ?? '—'}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        subtitle="Immutable Owner-only trail of critical approvals, permission updates, archival events, and legal holds."
        breadcrumbs={[{ label: 'Administration' }, { label: 'Audit Logs' }]}
        badge={<Badge tone="outline"><Shield className="w-3 h-3" /> Owner Only</Badge>}
      />

      <div className="max-w-sm">
        <input
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          placeholder="Filter by entity or action…"
          className={inputClass}
        />
      </div>

      {loading && <LoadingState label="Loading audit logs…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && logs.length === 0 && (
        <EmptyState icon={<ShieldCheck className="w-4 h-4" />} title="No audit entries found" />
      )}
      {!loading && !error && logs.length > 0 && (
        <DataTable columns={columns} data={logs} rowKey={(l) => l.id} />
      )}
    </div>
  );
};
