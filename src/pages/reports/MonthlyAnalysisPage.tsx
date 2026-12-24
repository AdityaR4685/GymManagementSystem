import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, FileText, RefreshCw, Send } from 'lucide-react';
import { membersApi, reportsApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { canApproveReports } from '@/utils/permissions';
import { DISCLAIMERS } from '@/config/constants';
import { formatMonth, getCurrentYearMonth, getErrorMessage, humanizeEnum } from '@/utils/format';
import type { MemberSummary, MonthlyAnalysis } from '@/types/models';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';

export const MonthlyAnalysisPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const canApprove = canApproveReports(user);
  const [searchParams] = useSearchParams();

  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [memberId, setMemberId] = useState(searchParams.get('memberId') || '');
  const [month, setMonth] = useState(getCurrentYearMonth());
  const [analysis, setAnalysis] = useState<MonthlyAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [observation, setObservation] = useState('');
  const [comments, setComments] = useState('');
  const [nextSuggestions, setNextSuggestions] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMembers = useCallback(async () => {
    try {
      const list = env.demoMode
        ? demoStore.members.filter((m) => m.membershipStatus === 'ACTIVE')
        : (await membersApi.list({ membershipStatus: 'ACTIVE', limit: 100 })).data;
      setMembers(list);
      setMemberId((p) => p || list[0]?.id || '');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  const loadAnalysis = useCallback(async () => {
    if (!memberId) return;
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const found = demoStore.monthlyAnalyses.find(
          (a) => a.memberId === memberId && a.analysisMonth === month,
        );
        setAnalysis(found ?? null);
      } else {
        const data = await reportsApi.getAnalysis(memberId, month);
        setAnalysis(data);
      }
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg.toLowerCase().includes('not found')) {
        setAnalysis(null);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [memberId, month]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  useEffect(() => {
    if (!analysis) return;
    setObservation(analysis.editedObservationText || analysis.draftObservationText || '');
    setComments(analysis.trainerComments || '');
    setNextSuggestions(analysis.nextMonthSuggestions || '');
  }, [analysis]);

  const handleGenerate = async () => {
    if (!memberId) return;
    setSaving(true);
    try {
      if (env.demoMode) {
        const memName = members.find((m) => m.id === memberId)?.fullName ?? 'Member';
        const generated: MonthlyAnalysis = {
          ...demoStore.monthlyAnalyses[0],
          id: makeDemoId('ma'),
          memberId,
          memberName: memName,
          analysisMonth: month,
          status: 'DRAFT',
          isApproved: false,
          reportId: null,
          reportStatus: null,
        };
        demoStore.monthlyAnalyses.unshift(generated);
        setAnalysis(generated);
      } else {
        const data = await reportsApi.generateAnalysis(memberId, month);
        setAnalysis(data);
      }
      toast.success('Monthly analysis compiled', 'All 6 pillars generated in Draft status.');
    } catch (err) {
      toast.error('Compilation failed', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRemarks = async () => {
    if (!analysis) return;
    if (!observation.trim()) {
      toast.warning('Observation text cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      if (env.demoMode) {
        analysis.editedObservationText = observation.trim();
        analysis.trainerComments = comments.trim();
        analysis.nextMonthSuggestions = nextSuggestions.trim();
        setAnalysis({ ...analysis });
      } else {
        await reportsApi.saveRemarks(analysis.id, {
          editedObservationText: observation.trim(),
          trainerComments: comments.trim(),
          nextMonthSuggestions: nextSuggestions.trim(),
        });
      }
      toast.success('Trainer remarks saved', 'UTF-8 Marathi/English text preserved.');
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleApproveAndGeneratePdf = async () => {
    if (!analysis) return;
    setSaving(true);
    try {
      if (env.demoMode) {
        analysis.status = 'APPROVED';
        analysis.isApproved = true;
        analysis.reportId = makeDemoId('rep');
        analysis.reportStatus = 'APPROVED';
        setAnalysis({ ...analysis });
        toast.success('Report approved & PDF ready (Demo)', 'WhatsApp delivery is now unlocked.');
      } else {
        const res = await reportsApi.approveAndGeneratePdf(analysis.id, { passwordProtect: false });
        setAnalysis({
          ...analysis,
          status: 'APPROVED',
          isApproved: true,
          reportId: res.reportId,
          reportStatus: res.status,
          downloadUrl: res.downloadUrl,
        });
        toast.success('Monthly report approved', '12-section PDF generated privately.');
      }
    } catch (err) {
      toast.error('Approval failed', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!analysis?.reportId) return;
    if (env.demoMode) {
      toast.info('Demo PDF preview', 'Real signed PDF download requires the Node.js PDF backend.');
      return;
    }
    try {
      const res = await reportsApi.getDownloadUrl(analysis.reportId);
      window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error('Download failed', getErrorMessage(err));
    }
  };

  const handleSendWhatsapp = async () => {
    if (!analysis?.reportId) return;
    setSaving(true);
    try {
      if (env.demoMode) {
        analysis.reportStatus = 'SENT';
        setAnalysis({ ...analysis });
        toast.success('PDF queued via WhatsApp (Demo)');
      } else {
        await reportsApi.sendReportViaWhatsapp(analysis.reportId, {
          customCaption: `Your ${formatMonth(month)} progress report is ready.`,
        });
        setAnalysis({ ...analysis, reportStatus: 'SENT' });
        toast.success('Monthly PDF queued for WhatsApp delivery');
      }
    } catch (err) {
      toast.error('WhatsApp dispatch failed', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const pillars = analysis
    ? [
        { title: 'Attendance Analysis', data: analysis.attendanceSummary },
        { title: 'Workout Completion', data: analysis.workoutSummary },
        { title: 'Body Progress', data: analysis.bodyProgressSummary },
        { title: 'Calorie Analysis (Estimated)', data: analysis.calorieSummary },
        { title: 'Consistency Indicators', data: analysis.consistencySummary },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly Analysis"
        subtitle="Compile all 6 analytical pillars, refine factual Marathi/English observations, approve, and dispatch the 12-section PDF report via WhatsApp."
        breadcrumbs={[{ label: 'Progress & Analytics' }, { label: 'Monthly Analysis' }]}
        actions={
          <Button
            variant="primary"
            size="sm"
            isLoading={saving}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={handleGenerate}
            disabled={!memberId}
          >
            Compile Analysis
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <Field label="Member">
          <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className={selectClass}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.fullName}</option>
            ))}
          </select>
        </Field>
        <Field label="Analysis Month">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={inputClass} />
        </Field>
      </div>

      {loading && <LoadingState label="Loading monthly analysis…" />}
      {!loading && error && <ErrorState message={error} onRetry={loadAnalysis} />}
      {!loading && !error && !analysis && (
        <EmptyState
          icon={<FileText className="w-4 h-4" />}
          title={`No analysis compiled for ${formatMonth(month)}`}
          description="Click Compile Analysis to build the 6-pillar draft summary."
          action={
            <Button variant="primary" size="sm" onClick={handleGenerate}>
              Compile Draft Analysis
            </Button>
          }
        />
      )}

      {!loading && !error && analysis && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge status={analysis.status} />
              {analysis.reportStatus && <Badge tone="outline">PDF: {analysis.reportStatus}</Badge>}
            </div>
            <div className="flex flex-wrap gap-2">
              {canApprove && analysis.status !== 'APPROVED' && (
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={saving}
                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  onClick={handleApproveAndGeneratePdf}
                >
                  Approve &amp; Generate PDF
                </Button>
              )}
              {analysis.reportId && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                    onClick={handleDownloadPdf}
                  >
                    Download PDF
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    isLoading={saving}
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                    onClick={handleSendWhatsapp}
                  >
                    Send via WhatsApp
                  </Button>
                </>
              )}
            </div>
          </div>

          <NoticeBanner variant="disclaimer">{DISCLAIMERS.calories}</NoticeBanner>

          {/* 6-Pillar Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pillars.map((pillar) => (
              <GlassCard key={pillar.title} className="space-y-3">
                <h3 className="text-xs uppercase tracking-[0.12em] text-zinc-400 font-medium">
                  {pillar.title}
                </h3>
                <dl className="space-y-1.5 text-xs">
                  {Object.entries(pillar.data ?? {}).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <dt className="text-zinc-500">{humanizeEnum(k)}</dt>
                      <dd className="text-zinc-100 font-medium tabular-nums">
                        {v === null || v === undefined ? '—' : String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </GlassCard>
            ))}

            <GlassCard className="space-y-3">
              <h3 className="text-xs uppercase tracking-[0.12em] text-zinc-400 font-medium">
                Strength Analysis
              </h3>
              <ul className="space-y-1.5 text-xs text-zinc-200">
                {Array.isArray((analysis.strengthSummary as { topProgressions?: string[] }).topProgressions) ? (
                  ((analysis.strengthSummary as { topProgressions: string[] }).topProgressions).map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))
                ) : (
                  <li className="text-zinc-500">Strength comparisons compiled from logged sets.</li>
                )}
              </ul>
            </GlassCard>
          </div>

          {/* Marathi / English Observations Editor */}
          <GlassCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium text-white">Trainer Observations &amp; Remarks</h3>
                <p className="text-xs text-zinc-500">
                  Full UTF-8 Marathi (Devanagari) &amp; English supported (PC-013 pending final language mix).
                </p>
              </div>
              <Button variant="outline" size="sm" isLoading={saving} onClick={handleSaveRemarks}>
                Save Draft Remarks
              </Button>
            </div>

            <Field label="Observation Text (Marathi / English)">
              <textarea
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                className={`${textareaClass} min-h-[110px] leading-relaxed`}
                lang="mr"
              />
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Trainer’s Comments">
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className={textareaClass}
                />
              </Field>
              <Field label="Suggestions for the Next Month">
                <textarea
                  value={nextSuggestions}
                  onChange={(e) => setNextSuggestions(e.target.value)}
                  className={textareaClass}
                />
              </Field>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
};
