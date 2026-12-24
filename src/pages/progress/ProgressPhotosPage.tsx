import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Camera, Columns2, Lock, Upload } from 'lucide-react';
import { membersApi, progressApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { PHOTO_TYPE_OPTIONS } from '@/config/constants';
import {
  formatMonth,
  getCurrentYearMonth,
  getErrorMessage,
  getPreviousYearMonth,
  humanizeEnum,
} from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type {
  MemberSummary,
  PhotoComparisonResponse,
  ProgressPhoto,
} from '@/types/models';
import type { PhotoReviewStatus, PhotoType } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Field, inputClass, selectClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';

export const ProgressPhotosPage: React.FC = () => {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<'queue' | 'compare'>('queue');

  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [reviewFilter, setReviewFilter] = useState<PhotoReviewStatus | ''>('PENDING_REVIEW');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Compare state
  const [compareMemberId, setCompareMemberId] = useState(searchParams.get('memberId') || '');
  const [monthA, setMonthA] = useState(getPreviousYearMonth());
  const [monthB, setMonthB] = useState(getCurrentYearMonth());
  const [comparison, setComparison] = useState<PhotoComparisonResponse | null>(null);

  // Review modal
  const [reviewItem, setReviewItem] = useState<ProgressPhoto | null>(null);
  const [reviewType, setReviewType] = useState<PhotoType>('FRONT');
  const [reviewStatus, setReviewStatus] = useState<PhotoReviewStatus>('APPROVED');
  const [reviewMonth, setReviewMonth] = useState(getCurrentYearMonth());

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadMemberId, setUploadMemberId] = useState('');
  const [uploadType, setUploadType] = useState<Exclude<PhotoType, 'UNCLASSIFIED'>>('FRONT');
  const [uploadMonth, setUploadMonth] = useState(getCurrentYearMonth());
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const active = demoStore.members.filter((m) => m.membershipStatus === 'ACTIVE');
        setMembers(active);
        setCompareMemberId((p) => p || active[0]?.id || '');
        setUploadMemberId((p) => p || active[0]?.id || '');
        setPhotos(
          demoStore.progressPhotos.filter((p) => !reviewFilter || p.reviewStatus === reviewFilter),
        );
      } else {
        const [memRes, list] = await Promise.all([
          membersApi.list({ membershipStatus: 'ACTIVE', limit: 100 }),
          progressApi.listProgressPhotos({ reviewStatus: reviewFilter || undefined }),
        ]);
        setMembers(memRes.data);
        setCompareMemberId((p) => p || memRes.data[0]?.id || '');
        setUploadMemberId((p) => p || memRes.data[0]?.id || '');
        setPhotos(list);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [reviewFilter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const loadComparison = useCallback(async () => {
    if (!compareMemberId || mode !== 'compare') return;
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const getSlot = (m: string, t: PhotoType) => {
          const match = demoStore.progressPhotos.find(
            (p) => p.memberId === compareMemberId && p.photoMonth === m && p.photoType === t,
          );
          return match && match.signedUrl
            ? { id: match.id, signedUrl: match.signedUrl, reviewStatus: match.reviewStatus }
            : null;
        };
        setComparison({
          monthA: {
            month: monthA,
            front: getSlot(monthA, 'FRONT'),
            side: getSlot(monthA, 'SIDE'),
            back: getSlot(monthA, 'BACK'),
          },
          monthB: {
            month: monthB,
            front: getSlot(monthB, 'FRONT'),
            side: getSlot(monthB, 'SIDE'),
            back: getSlot(monthB, 'BACK'),
          },
        });
      } else {
        const res = await progressApi.comparePhotos(compareMemberId, { monthA, monthB });
        setComparison(res);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [compareMemberId, monthA, monthB, mode]);

  useEffect(() => {
    if (mode === 'compare') loadComparison();
  }, [mode, loadComparison]);

  const openReview = (p: ProgressPhoto) => {
    setReviewItem(p);
    setReviewType(p.photoType === 'UNCLASSIFIED' ? 'FRONT' : p.photoType);
    setReviewStatus('APPROVED');
    setReviewMonth(p.photoMonth);
  };

  const handleSaveReview = async () => {
    if (!reviewItem) return;
    setSubmitting(true);
    try {
      if (env.demoMode) {
        reviewItem.photoType = reviewType;
        reviewItem.reviewStatus = reviewStatus;
        reviewItem.photoMonth = reviewMonth;
      } else {
        await progressApi.reviewPhoto(reviewItem.id, {
          photoType: reviewType,
          reviewStatus,
          photoMonth: reviewMonth,
        });
      }
      toast.success('Photo reviewed', `Classified as ${humanizeEnum(reviewType)} · ${humanizeEnum(reviewStatus)}.`);
      setReviewItem(null);
      loadQueue();
    } catch (err) {
      toast.error('Review failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async () => {
    if (!uploadMemberId || !uploadFile) {
      toast.warning('Select a member and image file.');
      return;
    }
    setSubmitting(true);
    try {
      if (env.demoMode) {
        const memberName = members.find((m) => m.id === uploadMemberId)?.fullName;
        demoStore.progressPhotos.unshift({
          id: makeDemoId('ph'),
          memberId: uploadMemberId,
          memberName,
          photoMonth: uploadMonth,
          photoType: uploadType,
          source: 'TRAINER_UPLOAD',
          reviewStatus: 'APPROVED',
          signedUrl: URL.createObjectURL(uploadFile),
          uploadedAt: new Date().toISOString(),
        });
      } else {
        await progressApi.uploadProgressPhoto(uploadMemberId, uploadFile, uploadMonth, uploadType);
      }
      toast.success('Progress photo uploaded privately');
      setUploadOpen(false);
      setUploadFile(null);
      loadQueue();
    } catch (err) {
      toast.error('Upload failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress Photographs"
        subtitle="Review WhatsApp-submitted Front, Side, and Back photographs and compare months side-by-side via short-lived signed URLs."
        breadcrumbs={[{ label: 'Progress & Analytics' }, { label: 'Progress Photos' }]}
        badge={<Badge tone="outline"><Lock className="w-3 h-3" /> Private Signed URLs</Badge>}
        actions={
          <>
            <Button
              variant={mode === 'queue' ? 'primary' : 'outline'}
              size="sm"
              leftIcon={<Camera className="w-3.5 h-3.5" />}
              onClick={() => setMode('queue')}
            >
              Review Queue
            </Button>
            <Button
              variant={mode === 'compare' ? 'primary' : 'outline'}
              size="sm"
              leftIcon={<Columns2 className="w-3.5 h-3.5" />}
              onClick={() => setMode('compare')}
            >
              Compare Months
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Upload className="w-3.5 h-3.5" />}
              onClick={() => setUploadOpen(true)}
            >
              Upload
            </Button>
          </>
        }
      />

      <NoticeBanner variant="disclaimer" title="Sensitive Media Protection (NFR-SEC-003)">
        Progress photographs are never stored or served via public URLs. Previews require active Owner/Trainer authentication and expire automatically (TTL ≤ 300s).
      </NoticeBanner>

      {mode === 'queue' && (
        <>
          <div className="flex flex-wrap gap-2">
            {(['PENDING_REVIEW', 'APPROVED', 'NEEDS_RETAKE', ''] as const).map((s) => (
              <Button
                key={s || 'ALL'}
                size="sm"
                variant={reviewFilter === s ? 'primary' : 'outline'}
                onClick={() => setReviewFilter(s)}
              >
                {s ? humanizeEnum(s) : 'All Photos'}
              </Button>
            ))}
          </div>

          {loading && <LoadingState label="Loading private photo queue…" />}
          {!loading && error && <ErrorState message={error} onRetry={loadQueue} />}
          {!loading && !error && photos.length === 0 && (
            <EmptyState icon={<Camera className="w-4 h-4" />} title="No photographs in this view" />
          )}

          {!loading && !error && photos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {photos.map((p) => (
                <GlassCard key={p.id} padded={false} className="overflow-hidden flex flex-col">
                  <div className="aspect-[3/4] bg-zinc-950 flex items-center justify-center relative">
                    {p.signedUrl ? (
                      <img
                        src={p.signedUrl}
                        alt={`${p.memberName ?? 'Member'} ${p.photoType}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-8 h-8 text-zinc-700" />
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <Badge status={p.reviewStatus} />
                    </div>
                  </div>
                  <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-sm font-medium text-white truncate">{p.memberName ?? p.memberId}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {formatMonth(p.photoMonth)} · {humanizeEnum(p.photoType)}
                      </p>
                      <p className="text-[11px] text-zinc-600 mt-0.5">
                        {p.source === 'MEMBER_WHATSAPP' ? 'Member-WhatsApp' : 'Trainer Upload'}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => openReview(p)}>
                      Review / Reclassify
                    </Button>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </>
      )}

      {mode === 'compare' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Member">
              <select value={compareMemberId} onChange={(e) => setCompareMemberId(e.target.value)} className={selectClass}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.fullName}</option>
                ))}
              </select>
            </Field>
            <Field label="Previous Month (A)">
              <input type="month" value={monthA} onChange={(e) => setMonthA(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Current Month (B)">
              <input type="month" value={monthB} onChange={(e) => setMonthB(e.target.value)} className={inputClass} />
            </Field>
          </div>

          {loading && <LoadingState label="Generating signed comparison URLs…" />}
          {!loading && error && <ErrorState message={error} onRetry={loadComparison} />}

          {!loading && !error && comparison && (
            <div className="space-y-5">
              {(['front', 'side', 'back'] as const).map((angle) => {
                const slotA = comparison.monthA[angle];
                const slotB = comparison.monthB[angle];
                return (
                  <GlassCard key={angle} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium text-white uppercase tracking-[0.14em]">
                        {angle} View Comparison
                      </h3>
                      <span className="text-xs text-zinc-500">
                        {formatMonth(comparison.monthA.month)} vs. {formatMonth(comparison.monthB.month)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { label: formatMonth(comparison.monthA.month), slot: slotA },
                        { label: formatMonth(comparison.monthB.month), slot: slotB },
                      ].map((col, idx) => (
                        <div key={idx} className="rounded-xl border border-white/8 bg-zinc-950 overflow-hidden">
                          <div className="px-3.5 py-2 border-b border-white/6 flex items-center justify-between text-xs">
                            <span className="text-zinc-300">{col.label}</span>
                            {col.slot ? <Badge status={col.slot.reviewStatus} /> : <Badge tone="dashed">Missing</Badge>}
                          </div>
                          <div className="aspect-[3/4] flex items-center justify-center bg-black/50">
                            {col.slot?.signedUrl ? (
                              <img src={col.slot.signedUrl} alt={`${angle} ${col.label}`} className="w-full h-full object-cover" />
                            ) : (
                              <p className="text-xs text-zinc-600 px-4 text-center">Not recorded for this period</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        title="Review Progress Photo"
        subtitle={reviewItem?.memberName}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReviewItem(null)}>Cancel</Button>
            <Button variant="primary" isLoading={submitting} onClick={handleSaveReview}>
              Save Classification
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Photo Angle">
            <select value={reviewType} onChange={(e) => setReviewType(e.target.value as PhotoType)} className={selectClass}>
              {PHOTO_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Review Status">
            <select value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value as PhotoReviewStatus)} className={selectClass}>
              <option value="APPROVED">Approved</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="NEEDS_RETAKE">Needs Retake</option>
            </select>
          </Field>
          <Field label="Month">
            <input type="month" value={reviewMonth} onChange={(e) => setReviewMonth(e.target.value)} className={inputClass} />
          </Field>
        </div>
      </Modal>

      {/* Manual Upload Modal */}
      <Modal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Manual Trainer Photo Upload"
        subtitle="Stored privately with consent verification (PROGRESS_PHOTOS)."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button variant="primary" isLoading={submitting} onClick={handleUpload}>
              Upload Privately
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Member" required>
            <select value={uploadMemberId} onChange={(e) => setUploadMemberId(e.target.value)} className={selectClass}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Angle" required>
              <select value={uploadType} onChange={(e) => setUploadType(e.target.value as Exclude<PhotoType, 'UNCLASSIFIED'>)} className={selectClass}>
                <option value="FRONT">Front</option>
                <option value="SIDE">Side</option>
                <option value="BACK">Back</option>
              </select>
            </Field>
            <Field label="Month" required>
              <input type="month" value={uploadMonth} onChange={(e) => setUploadMonth(e.target.value)} className={inputClass} />
            </Field>
          </div>
          <Field label="Photograph (JPEG/PNG/WebP)" required>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-zinc-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-white/10 file:text-white file:cursor-pointer"
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
};
