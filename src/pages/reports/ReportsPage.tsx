import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, Lock } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';

const PDF_SECTIONS = [
  'Member Information',
  'Starting & Current Weight',
  'Weight Changes',
  'Body Measurement Comparisons',
  'Previous & Current Progress Photographs (where consented)',
  'Attendance Summary',
  'Holiday Summary',
  'Workout Completion Summary',
  'Strength Progression',
  'Estimated Calorie Information (clearly labelled as estimate)',
  'Trainer’s Comments',
  'Suggestions for the Next Month',
];

export const ReportsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly PDF Reports"
        subtitle="12-section Unicode (Marathi/English) PDF progress reports delivered directly via WhatsApp only after explicit trainer approval."
        breadcrumbs={[{ label: 'Progress & Analytics' }, { label: 'Reports' }]}
        badge={<Badge tone="outline"><Lock className="w-3 h-3" /> Approval Required</Badge>}
        actions={
          <Link to="/monthly-analysis">
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Open Monthly Analysis
            </Button>
          </Link>
        }
      />

      <NoticeBanner variant="dependency" title="Integration Dependency — Report List Endpoint Not Yet Documented">
        <code>07_API_Documentation.md</code> currently documents report approval (<code>POST /monthly-analysis/:analysisId/approve-and-generate-pdf</code>), download (<code>GET /monthly-reports/:reportId/download</code>), and WhatsApp dispatch (<code>POST /monthly-reports/:reportId/send-whatsapp</code>), but does not include a global <code>GET /monthly-reports</code> listing endpoint. Open a member’s <strong>Monthly Analysis</strong> to generate, download, and dispatch approved PDFs.
      </NoticeBanner>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard variant="liquid" className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-zinc-300" />
            <h2 className="text-sm font-medium text-white">Documented 12-Section PDF Specification</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PDF_SECTIONS.map((sec, idx) => (
              <div
                key={sec}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/8 text-xs text-zinc-200"
              >
                <span className="font-mono text-[10px] text-zinc-500 mt-0.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{sec}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h3 className="text-sm font-medium text-white">Dispatch Safeguards</h3>
          <ul className="space-y-3 text-xs text-zinc-400">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
              <span>PDF generation &amp; WhatsApp delivery stay locked until status is <strong>APPROVED</strong>.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
              <span>Direct PDF vs. password-protected attachment remains pending Owner decision (<strong>PC-016</strong>).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
              <span>Members never log into this website to download reports.</span>
            </li>
          </ul>
        </GlassCard>
      </div>
    </div>
  );
};
