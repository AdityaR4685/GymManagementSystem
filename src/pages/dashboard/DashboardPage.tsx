import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AlertTriangle,
  Archive,
  CalendarClock,
  Camera,
  FileText,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  Users,
  ArrowRight,
} from 'lucide-react';
import { dashboardApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { useAuth } from '@/context/AuthContext';
import { getCurrentIsoDate, getErrorMessage } from '@/utils/format';
import type { DashboardOverview } from '@/types/models';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/cards/StatCard';
import { GlassCard } from '@/components/cards/GlassCard';
import { Button } from '@/components/shared/Button';
import { Badge } from '@/components/shared/Badge';
import { ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { NoticeBanner } from '@/components/shared/NoticeBanner';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(getCurrentIsoDate());
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        setOverview({
          ...demoStore.dashboard,
          activeMembersCount: demoStore.members.filter((m) => m.membershipStatus === 'ACTIVE').length,
          pendingQueues: {
            leaveRequests: demoStore.leaveRequests.filter((l) => l.status === 'PENDING').length,
            scheduleAdjustments: demoStore.scheduleAdjustments.filter(
              (s) => s.status === 'PENDING_APPROVAL',
            ).length,
            strengthSuggestions: demoStore.strengthSuggestions.filter(
              (s) => s.status === 'PENDING',
            ).length,
            progressPhotosForReview: demoStore.progressPhotos.filter(
              (p) => p.reviewStatus === 'PENDING_REVIEW',
            ).length,
            draftMonthlyReports: demoStore.monthlyAnalyses.filter((a) => a.status === 'DRAFT').length,
            failedWhatsappMessages: demoStore.whatsappMessages.filter(
              (m) => m.status === 'FAILED',
            ).length,
            whatsappNeedsClarification: demoStore.whatsappMessages.filter(
              (m) => m.status === 'NEEDS_CLARIFICATION',
            ).length,
            archivedMembersPendingDeletion: demoStore.archivedMembers.filter(
              (m) => m.deletionStatus === 'PENDING',
            ).length,
            failedDeletionJobs: demoStore.deletionJobs.filter((j) => j.status === 'FAILED').length,
          },
        });
      } else {
        const data = await dashboardApi.getOverview(selectedDate);
        setOverview(data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    load();
  }, [load]);

  const attendanceChartData = overview
    ? [
        { name: 'Present', count: overview.todayAttendance.present },
        { name: 'Absent', count: overview.todayAttendance.absent },
        { name: 'Leave', count: overview.todayAttendance.approvedLeave },
        { name: 'Rest Day', count: overview.todayAttendance.restDay },
        { name: 'Unmarked', count: overview.todayAttendance.unmarked },
      ]
    : [];

  const queueItems = overview
    ? [
        {
          label: 'WhatsApp Holiday Requests',
          count: overview.pendingQueues.leaveRequests,
          to: '/holiday-requests',
          icon: CalendarClock,
          detail: 'Pending trainer approval',
        },
        {
          label: 'Schedule Adjustments',
          count: overview.pendingQueues.scheduleAdjustments,
          to: '/schedule-adjustments',
          icon: RefreshCw,
          detail: 'Suggested post-holiday shifts',
        },
        {
          label: 'Strength Progression',
          count: overview.pendingQueues.strengthSuggestions,
          to: '/strength-progression',
          icon: TrendingUp,
          detail: 'Awaiting explicit review',
        },
        {
          label: 'Progress Photos to Review',
          count: overview.pendingQueues.progressPhotosForReview,
          to: '/progress-photos',
          icon: Camera,
          detail: 'Verify Front / Side / Back',
        },
        {
          label: 'Draft Monthly Reports',
          count: overview.pendingQueues.draftMonthlyReports,
          to: '/monthly-analysis',
          icon: FileText,
          detail: 'Review before WhatsApp PDF send',
        },
        {
          label: 'WhatsApp Needs Clarification',
          count: overview.pendingQueues.whatsappNeedsClarification,
          to: '/whatsapp',
          icon: MessageSquare,
          detail: 'Ambiguous inbound member messages',
        },
        {
          label: 'Failed WhatsApp Outbound',
          count: overview.pendingQueues.failedWhatsappMessages,
          to: '/whatsapp',
          icon: AlertTriangle,
          detail: 'Eligible for manual retry',
        },
        ...(user?.role === 'OWNER'
          ? [
              {
                label: 'Archived · Pending Deletion',
                count: overview.pendingQueues.archivedMembersPendingDeletion,
                to: '/retention',
                icon: Archive,
                detail: 'PC-025 retention window active',
              },
              {
                label: 'Failed Deletion Jobs',
                count: overview.pendingQueues.failedDeletionJobs,
                to: '/retention',
                icon: AlertTriangle,
                detail: 'Requires Owner inspection & retry',
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Overview, ${user?.fullName.split(' ')[0] ?? 'Staff'}`}
        subtitle="Operational summary and pending WhatsApp submission queues for today."
        breadcrumbs={[{ label: 'Overview' }, { label: 'Dashboard' }]}
        actions={
          <>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Dashboard date"
              className="h-9 rounded-xl bg-[#0e0e11] border border-white/12 px-3 text-xs text-white focus:outline-none focus:border-white/40"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={load}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh
            </Button>
          </>
        }
      />

      {loading && <LoadingState label="Loading operational overview…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && overview && (
        <>
          {/* Hero KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              liquid
              label="Active Members"
              value={overview.activeMembersCount}
              hint="Scoped to active roster (PC-003)"
              icon={<Users className="w-4 h-4" />}
              to="/members"
            />
            <StatCard
              label="Present Today"
              value={overview.todayAttendance.present}
              hint={`${overview.todayAttendance.restDay} rest · ${overview.todayAttendance.approvedLeave} leave`}
              icon={<CalendarClock className="w-4 h-4" />}
              to="/attendance"
            />
            <StatCard
              label="Pending Approvals"
              value={
                overview.pendingQueues.leaveRequests +
                overview.pendingQueues.scheduleAdjustments +
                overview.pendingQueues.strengthSuggestions
              }
              hint="Holidays, shifts & progressions"
              icon={<TrendingUp className="w-4 h-4" />}
              to="/strength-progression"
            />
            <StatCard
              label="Attention Required"
              value={
                overview.pendingQueues.failedWhatsappMessages +
                overview.pendingQueues.whatsappNeedsClarification +
                overview.pendingQueues.progressPhotosForReview
              }
              hint="Photos, failed & unclear messages"
              icon={<MessageSquare className="w-4 h-4" />}
              to="/whatsapp"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
            {/* Attendance Distribution Chart */}
            <GlassCard className="xl:col-span-2 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-sm font-medium text-white">Attendance Breakdown</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Scheduled rest days are never counted as absences.
                  </p>
                </div>
                <Badge tone="muted">{selectedDate}</Badge>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={attendanceChartData}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#a1a1aa', fontSize: 11 }}
                      axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#71717a', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={{ color: '#fff', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" fill="#f4f4f5" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* Pending Review Queues */}
            <GlassCard className="xl:col-span-3 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-medium text-white">Action &amp; Review Queues</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    No WhatsApp submission automatically modifies plans or reports without approval.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {queueItems.map((q) => {
                  const Icon = q.icon;
                  return (
                    <Link
                      key={q.label}
                      to={q.to}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-white/8 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/18 transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center text-zinc-300 group-hover:text-white shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-100 truncate">{q.label}</p>
                          <p className="text-[11px] text-zinc-500 truncate">{q.detail}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-display text-2xl leading-none text-white tabular-nums">
                          {q.count}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-white transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </GlassCard>
          </div>

          <NoticeBanner variant="disclaimer" title="Two-Channel Operating Rule">
            Gym members never access this website. All daily workouts, approved PDF reports, and notifications are delivered via the official WhatsApp Business Cloud API.
          </NoticeBanner>
        </>
      )}
    </div>
  );
};
