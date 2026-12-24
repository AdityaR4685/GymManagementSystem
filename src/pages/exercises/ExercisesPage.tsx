import React, { useCallback, useEffect, useState } from 'react';
import { Dumbbell, Image, Link2, Plus, Search, Trash2, Upload, Video } from 'lucide-react';
import { exercisesApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { canManageExercises } from '@/utils/permissions';
import { FITNESS_LEVELS } from '@/config/constants';
import { getErrorMessage, humanizeEnum } from '@/utils/format';
import type { Exercise, ExerciseCategory } from '@/types/models';
import type { FitnessLevel, MediaType } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/shared/Button';
import { Badge } from '@/components/shared/Badge';
import { GlassCard } from '@/components/cards/GlassCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';
import { Modal } from '@/components/modals/Modal';
import { NoticeBanner } from '@/components/shared/NoticeBanner';

export const ExercisesPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = canManageExercises(user);

  const [categories, setCategories] = useState<ExerciseCategory[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [difficulty, setDifficulty] = useState<FitnessLevel | ''>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [formCategory, setFormCategory] = useState('');
  const [formName, setFormName] = useState('');
  const [formMuscle, setFormMuscle] = useState('');
  const [formLevel, setFormLevel] = useState<FitnessLevel>('BEGINNER');
  const [formInstructions, setFormInstructions] = useState('');
  const [formSafety, setFormSafety] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [mediaExercise, setMediaExercise] = useState<Exercise | null>(null);
  const [mediaType, setMediaType] = useState<MediaType>('PHOTO');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const q = search.trim().toLowerCase();
        setCategories(demoStore.exerciseCategories);
        setExercises(
          demoStore.exercises.filter((ex) => {
            if (categoryId && ex.categoryId !== categoryId) return false;
            if (difficulty && ex.difficultyLevel !== difficulty) return false;
            if (
              q &&
              !ex.name.toLowerCase().includes(q) &&
              !ex.targetMuscle.toLowerCase().includes(q)
            ) {
              return false;
            }
            return true;
          }),
        );
      } else {
        const [cats, exRes] = await Promise.all([
          exercisesApi.listCategories(),
          exercisesApi.list({
            search: search.trim() || undefined,
            categoryId: categoryId || undefined,
            difficultyLevel: difficulty || undefined,
            limit: 100,
          }),
        ]);
        setCategories(cats);
        setExercises(exRes.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, difficulty]);

  useEffect(() => {
    const t = window.setTimeout(load, 180);
    return () => window.clearTimeout(t);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFormCategory(categories[0]?.id ?? '');
    setFormName('');
    setFormMuscle('');
    setFormLevel('BEGINNER');
    setFormInstructions('');
    setFormSafety('');
    setModalOpen(true);
  };

  const openEdit = (ex: Exercise) => {
    setEditing(ex);
    setFormCategory(ex.categoryId);
    setFormName(ex.name);
    setFormMuscle(ex.targetMuscle);
    setFormLevel(ex.difficultyLevel);
    setFormInstructions(ex.instructions);
    setFormSafety(ex.safetyGuidance ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCategory || !formInstructions.trim()) {
      toast.warning('Fill required fields', 'Category, name, and instructions are mandatory.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        categoryId: formCategory,
        name: formName.trim(),
        targetMuscle: formMuscle.trim(),
        difficultyLevel: formLevel,
        instructions: formInstructions.trim(),
        safetyGuidance: formSafety.trim() || undefined,
      };
      if (env.demoMode) {
        const catName = categories.find((c) => c.id === formCategory)?.name;
        if (editing) {
          Object.assign(editing, payload, { categoryName: catName });
        } else {
          demoStore.exercises.unshift({
            id: makeDemoId('ex'),
            ...payload,
            categoryName: catName,
            isActive: true,
            media: [],
          });
        }
      } else if (editing) {
        await exercisesApi.update(editing.id, payload);
      } else {
        await exercisesApi.create(payload);
      }
      toast.success(editing ? 'Exercise updated' : 'Exercise added to library');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAttachMedia = async () => {
    if (!mediaExercise) return;
    if (!mediaFile && !externalUrl.trim()) {
      toast.warning('Choose a file or enter an external demo URL (PC-015).');
      return;
    }
    setSubmitting(true);
    try {
      if (env.demoMode) {
        mediaExercise.media.push({
          id: makeDemoId('em'),
          mediaType,
          externalDemoUrl: externalUrl.trim() || null,
          previewUrl: mediaFile ? URL.createObjectURL(mediaFile) : undefined,
          isPrimary: mediaExercise.media.length === 0,
        });
        setMediaExercise({ ...mediaExercise, media: [...mediaExercise.media] });
      } else if (mediaFile) {
        await exercisesApi.uploadMediaFile(mediaExercise.id, mediaFile, mediaType, true);
        await load();
      } else {
        await exercisesApi.attachMediaUrl(mediaExercise.id, {
          mediaType,
          externalDemoUrl: externalUrl.trim(),
          isPrimary: true,
        });
        await load();
      }
      toast.success('Demo media attached', 'Asset stored once under exercise-media/ for reuse.');
      setMediaFile(null);
      setExternalUrl('');
    } catch (err) {
      toast.error('Media upload failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMedia = async (exercise: Exercise, mediaId: string) => {
    try {
      if (env.demoMode) {
        exercise.media = exercise.media.filter((m) => m.id !== mediaId);
        setMediaExercise({ ...exercise, media: [...exercise.media] });
      } else {
        await exercisesApi.deleteMedia(mediaId);
        await load();
      }
      toast.success('Media removed');
    } catch (err) {
      toast.error('Delete failed', getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exercise Library"
        subtitle="Central reusable repository across 9 categories. Shared exercise media is strictly protected from member data deletion."
        breadcrumbs={[{ label: 'Fitness Management' }, { label: 'Exercise Library' }]}
        actions={
          canEdit && (
            <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
              Add Exercise
            </Button>
          )
        }
      />

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={categoryId === '' ? 'primary' : 'outline'}
          onClick={() => setCategoryId('')}
        >
          All Categories
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat.id}
            size="sm"
            variant={categoryId === cat.id ? 'primary' : 'outline'}
            onClick={() => setCategoryId(cat.id)}
          >
            {cat.name}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercise name or target muscle…"
            className={`${inputClass} pl-10`}
          />
        </div>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as FitnessLevel | '')}
          className={selectClass}
        >
          <option value="">All Difficulty Levels</option>
          {FITNESS_LEVELS.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
      </div>

      {loading && <LoadingState label="Loading exercise library…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && exercises.length === 0 && (
        <EmptyState
          icon={<Dumbbell className="w-4 h-4" />}
          title="No exercises found"
          description="Add an exercise to build reusable templates and WhatsApp demonstrations."
        />
      )}

      {!loading && !error && exercises.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {exercises.map((ex) => (
            <GlassCard key={ex.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                      {ex.categoryName ?? 'Uncategorised'}
                    </p>
                    <h3 className="text-base font-medium text-white mt-0.5">{ex.name}</h3>
                  </div>
                  <Badge tone="outline">{humanizeEnum(ex.difficultyLevel)}</Badge>
                </div>
                <p className="text-xs text-zinc-400">
                  Target: <span className="text-zinc-200">{ex.targetMuscle}</span>
                </p>
                <p className="text-xs text-zinc-500 leading-relaxed line-clamp-3">
                  {ex.instructions}
                </p>
                {ex.safetyGuidance && (
                  <p className="text-[11px] text-zinc-400 border-l-2 border-white/20 pl-2.5">
                    Safety: {ex.safetyGuidance}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/8">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  {ex.media.length > 0 ? (
                    <Badge tone="subtle">{ex.media.length} media asset{ex.media.length > 1 ? 's' : ''}</Badge>
                  ) : (
                    <span>No demo media</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="ghost" size="sm" onClick={() => setMediaExercise(ex)}>
                    Media
                  </Button>
                  {canEdit && (
                    <Button variant="outline" size="sm" onClick={() => openEdit(ex)}>
                      Edit
                    </Button>
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Exercise Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Exercise' : 'Add Exercise'}
        subtitle="Central library entries are reused across templates and WhatsApp demos."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="exercise-form" isLoading={submitting}>
              {editing ? 'Save Changes' : 'Add Exercise'}
            </Button>
          </>
        }
      >
        <form id="exercise-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Category" required>
              <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className={selectClass}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Difficulty Level" required>
              <select value={formLevel} onChange={(e) => setFormLevel(e.target.value as FitnessLevel)} className={selectClass}>
                {FITNESS_LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Exercise Name" required>
            <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Barbell Bench Press" className={inputClass} />
          </Field>
          <Field label="Target Muscle" required>
            <input value={formMuscle} onChange={(e) => setFormMuscle(e.target.value)} placeholder="Mid Pectorals" className={inputClass} />
          </Field>
          <Field label="Step-by-Step Instructions" required>
            <textarea value={formInstructions} onChange={(e) => setFormInstructions(e.target.value)} className={textareaClass} />
          </Field>
          <Field label="Safety Guidance">
            <textarea value={formSafety} onChange={(e) => setFormSafety(e.target.value)} placeholder="Keep wrists neutral and use a spotter." className={textareaClass} />
          </Field>
        </form>
      </Modal>

      {/* Media Management Modal */}
      <Modal
        isOpen={Boolean(mediaExercise)}
        onClose={() => setMediaExercise(null)}
        title={mediaExercise ? `Demo Media — ${mediaExercise.name}` : 'Demo Media'}
        subtitle="Upload reusable photos/videos or attach an external demo URL (PC-015)."
        size="lg"
      >
        {mediaExercise && (
          <div className="space-y-5">
            <NoticeBanner variant="info" title="Shared Asset Protection">
              Exercise demonstration media is stored under <code className="text-zinc-200">exercise-media/</code> and is never removed when a member’s private data is deleted.
            </NoticeBanner>

            {mediaExercise.media.length === 0 ? (
              <EmptyState title="No demonstration assets attached yet" />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mediaExercise.media.map((m) => (
                  <div key={m.id} className="rounded-xl border border-white/10 overflow-hidden bg-zinc-950 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="subtle">
                        {m.mediaType === 'PHOTO' ? <Image className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                        {m.mediaType}
                      </Badge>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMedia(mediaExercise, m.id)}
                          className="text-zinc-500 hover:text-white p-1"
                          aria-label="Remove media"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {(m.signedUrl || m.previewUrl) && m.mediaType === 'PHOTO' && (
                      <img
                        src={m.signedUrl || m.previewUrl}
                        alt={mediaExercise.name}
                        className="w-full h-36 object-cover rounded-lg bg-zinc-900"
                      />
                    )}
                    {m.externalDemoUrl && (
                      <a
                        href={m.externalDemoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-zinc-200 underline underline-offset-4 truncate max-w-full"
                      >
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{m.externalDemoUrl}</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {canEdit && (
              <div className="pt-4 border-t border-white/10 space-y-4">
                <h4 className="text-xs uppercase tracking-[0.12em] text-zinc-400">Attach New Media</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Media Type">
                    <select value={mediaType} onChange={(e) => setMediaType(e.target.value as MediaType)} className={selectClass}>
                      <option value="PHOTO">Photo (JPEG/PNG/WebP)</option>
                      <option value="VIDEO">Video (MP4/MOV)</option>
                    </select>
                  </Field>
                  <Field label="Upload File">
                    <input
                      type="file"
                      accept={mediaType === 'PHOTO' ? 'image/jpeg,image/png,image/webp' : 'video/mp4,video/quicktime'}
                      onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
                      className="w-full text-xs text-zinc-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-white/10 file:text-white file:cursor-pointer"
                    />
                  </Field>
                </div>
                <Field label="Or External Demo URL (PC-015)">
                  <input
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className={inputClass}
                  />
                </Field>
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={submitting}
                    leftIcon={<Upload className="w-3.5 h-3.5" />}
                    onClick={handleAttachMedia}
                  >
                    Attach Media
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
