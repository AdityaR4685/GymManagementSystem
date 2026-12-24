import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Users } from 'lucide-react';
import { membersApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { FITNESS_GOALS, FITNESS_LEVELS } from '@/config/constants';
import { formatDate, getErrorMessage, humanizeEnum } from '@/utils/format';
import type { MemberSummary } from '@/types/models';
import type { FitnessGoal, FitnessLevel, MembershipStatus } from '@/types/enums';
import type { PaginationMeta } from '@/types/api';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/shared/Button';
import { Badge } from '@/components/shared/Badge';
import { DataTable, Pagination, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { inputClass, selectClass } from '@/components/forms/Field';
import { MemberFormModal } from './MemberFormModal';

export const MembersPage: React.FC = () => {
  const navigate = useNavigate();
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<MembershipStatus | ''>('ACTIVE');
  const [goalFilter, setGoalFilter] = useState<FitnessGoal | ''>('');
  const [levelFilter, setLevelFilter] = useState<FitnessLevel | ''>('');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const q = search.trim().toLowerCase();
        const filtered = demoStore.members.filter((m) => {
          if (statusFilter && m.membershipStatus !== statusFilter) return false;
          if (goalFilter && m.activeFitnessGoal !== goalFilter) return false;
          if (levelFilter && m.fitnessLevel !== levelFilter) return false;
          if (
            q &&
            !m.fullName.toLowerCase().includes(q) &&
            !m.memberCode.toLowerCase().includes(q) &&
            !m.whatsappNumberE164.toLowerCase().includes(q)
          ) {
            return false;
          }
          return true;
        });
        setMembers(filtered);
        setMeta({ page: 1, limit: 20, total: filtered.length, totalPages: 1 });
      } else {
        const res = await membersApi.list({
          search: search.trim() || undefined,
          membershipStatus: statusFilter || undefined,
          fitnessGoal: goalFilter || undefined,
          fitnessLevel: levelFilter || undefined,
          page,
          limit: 20,
        });
        setMembers(res.data);
        setMeta(res.meta);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, goalFilter, levelFilter, page]);

  useEffect(() => {
    const timer = window.setTimeout(load, 200);
    return () => window.clearTimeout(timer);
  }, [load]);

  const columns: TableColumn<MemberSummary>[] = [
    {
      key: 'member',
      header: 'Member',
      render: (m) => (
        <div className="min-w-0">
          <p className="font-medium text-white truncate">{m.fullName}</p>
          <p className="text-xs text-zinc-500">{m.memberCode}</p>
        </div>
      ),
    },
    {
      key: 'whatsapp',
      header: 'WhatsApp (E.164)',
      render: (m) => <span className="font-mono text-xs text-zinc-300">{m.whatsappNumberE164}</span>,
    },
    {
      key: 'goal',
      header: 'Goal & Level',
      render: (m) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="subtle">{humanizeEnum(m.activeFitnessGoal)}</Badge>
          <span className="text-xs text-zinc-500">{humanizeEnum(m.fitnessLevel)}</span>
        </div>
      ),
    },
    {
      key: 'diet',
      header: 'Diet',
      render: (m) => <span className="text-xs text-zinc-300">{m.foodPreference === 'VEG' ? 'Vegetarian' : 'Non-Veg'}</span>,
    },
    {
      key: 'subscription',
      header: 'Subscription End',
      render: (m) => <span className="text-xs text-zinc-300">{formatDate(m.subscriptionEndDate)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (m) => <Badge status={m.membershipStatus} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        subtitle="Manage active gym members, fitness goals, health records, consents, and plan assignments. Zero member website logins are created."
        breadcrumbs={[{ label: 'People' }, { label: 'Members' }]}
        actions={
          <Button
            variant="primary"
            onClick={() => setAddOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Member
          </Button>
        }
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, code, or WhatsApp number…"
            className={`${inputClass} pl-10`}
            aria-label="Search members"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as MembershipStatus | '');
            setPage(1);
          }}
          className={selectClass}
          aria-label="Filter by membership status"
        >
          <option value="ACTIVE">Active Members</option>
          <option value="INACTIVE">Inactive (Paused)</option>
          <option value="ARCHIVED">Archived</option>
          <option value="">All Statuses</option>
        </select>
        <select
          value={goalFilter}
          onChange={(e) => {
            setGoalFilter(e.target.value as FitnessGoal | '');
            setPage(1);
          }}
          className={selectClass}
          aria-label="Filter by fitness goal"
        >
          <option value="">All Goals</option>
          {FITNESS_GOALS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
        <select
          value={levelFilter}
          onChange={(e) => {
            setLevelFilter(e.target.value as FitnessLevel | '');
            setPage(1);
          }}
          className={selectClass}
          aria-label="Filter by fitness level"
        >
          <option value="">All Levels</option>
          {FITNESS_LEVELS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      {loading && <LoadingState label="Fetching member roster…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && members.length === 0 && (
        <EmptyState
          icon={<Users className="w-4 h-4" />}
          title="No matching members"
          description="Try adjusting your search or status filter, or register a new gym member."
          action={
            <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
              Register Member
            </Button>
          }
        />
      )}
      {!loading && !error && members.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={members}
            rowKey={(m) => m.id}
            onRowClick={(m) => navigate(`/members/${m.id}`)}
          />
          {meta && <Pagination meta={meta} onPageChange={setPage} />}
        </>
      )}

      <MemberFormModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={(id) => {
          setAddOpen(false);
          load();
          if (id) navigate(`/members/${id}`);
        }}
      />
    </div>
  );
};
