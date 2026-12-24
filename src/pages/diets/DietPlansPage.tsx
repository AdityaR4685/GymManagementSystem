import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Utensils } from 'lucide-react';
import { dietsApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { canManageTemplates } from '@/utils/permissions';
import { FITNESS_GOALS, FOOD_PREFERENCES, MEAL_SLOTS } from '@/config/constants';
import { getErrorMessage, humanizeEnum } from '@/utils/format';
import type { DietMeal, DietTemplate } from '@/types/models';
import type { FitnessGoal, FoodPreference } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { Modal } from '@/components/modals/Modal';
import { Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';

export const DietPlansPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = canManageTemplates(user);

  const [templates, setTemplates] = useState<DietTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [goalFilter, setGoalFilter] = useState<FitnessGoal | ''>('');
  const [prefFilter, setPrefFilter] = useState<FoodPreference | ''>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formGoal, setFormGoal] = useState<FitnessGoal>('MUSCLE_GAIN');
  const [formPref, setFormPref] = useState<FoodPreference>('VEG');
  const [formMeals, setFormMeals] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        setTemplates(
          demoStore.dietTemplates.filter((d) => {
            if (goalFilter && d.fitnessGoal !== goalFilter) return false;
            if (prefFilter && d.foodPreference !== prefFilter) return false;
            return true;
          }),
        );
      } else {
        const list = await dietsApi.listTemplates({
          fitnessGoal: goalFilter || undefined,
          foodPreference: prefFilter || undefined,
        });
        setTemplates(list);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [goalFilter, prefFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.warning('Template name is required.');
      return;
    }
    const missingMandatory = MEAL_SLOTS.filter((s) => !s.optional && !(formMeals[s.value] ?? '').trim());
    if (missingMandatory.length > 0) {
      toast.warning(
        'Mandatory meals required',
        `Fill: ${missingMandatory.map((m) => m.label).join(', ')}`,
      );
      return;
    }
    const meals: DietMeal[] = MEAL_SLOTS.filter((s) => (formMeals[s.value] ?? '').trim()).map(
      (s, i) => ({
        mealSlot: s.value,
        isOptional: s.optional,
        foodItems: (formMeals[s.value] ?? '').trim(),
        sortOrder: i + 1,
      }),
    );

    setSubmitting(true);
    try {
      if (env.demoMode) {
        demoStore.dietTemplates.unshift({
          id: makeDemoId('dt'),
          name: formName.trim(),
          fitnessGoal: formGoal,
          foodPreference: formPref,
          isActive: true,
          meals,
        });
      } else {
        await dietsApi.createTemplate({
          name: formName.trim(),
          fitnessGoal: formGoal,
          foodPreference: formPref,
          meals,
        });
      }
      toast.success('Diet template saved');
      setModalOpen(false);
      setFormName('');
      setFormMeals({});
      load();
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Diet Templates"
        subtitle="Manage gym-approved Vegetarian and Non-Vegetarian templates across all 3 fitness goals (6 combinations). Zero AI-generated prescriptions."
        breadcrumbs={[{ label: 'Fitness Management' }, { label: 'Diet Plans' }]}
        actions={
          canEdit && (
            <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
              New Diet Template
            </Button>
          )
        }
      />

      <NoticeBanner variant="disclaimer" title="Nutrition Review Boundary (PC-007 / PC-019)">
        Diet templates are supplied and approved by the gym — they do not represent medical advice or AI-generated clinical prescriptions.
      </NoticeBanner>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select value={goalFilter} onChange={(e) => setGoalFilter(e.target.value as FitnessGoal | '')} className={selectClass}>
          <option value="">All Fitness Goals</option>
          {FITNESS_GOALS.map((g) => (
            <option key={g.value} value={g.value}>{g.label}</option>
          ))}
        </select>
        <select value={prefFilter} onChange={(e) => setPrefFilter(e.target.value as FoodPreference | '')} className={selectClass}>
          <option value="">All Food Preferences</option>
          {FOOD_PREFERENCES.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>

      {loading && <LoadingState label="Loading diet templates…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && templates.length === 0 && (
        <EmptyState icon={<Utensils className="w-4 h-4" />} title="No diet templates found" />
      )}

      {!loading && !error && templates.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <GlassCard key={tpl.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-white/8">
                <div>
                  <h3 className="text-base font-medium text-white">{tpl.name}</h3>
                  {tpl.description && <p className="text-xs text-zinc-500 mt-0.5">{tpl.description}</p>}
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone="subtle">{humanizeEnum(tpl.fitnessGoal)}</Badge>
                  <Badge tone="outline">{tpl.foodPreference === 'VEG' ? 'Veg' : 'Non-Veg'}</Badge>
                </div>
              </div>
              <div className="space-y-2">
                {tpl.meals.map((meal, i) => (
                  <div key={i} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 text-xs">
                    <span className="text-zinc-400 font-medium w-32 shrink-0 flex items-center gap-1.5">
                      {humanizeEnum(meal.mealSlot)}
                      {meal.isOptional && <span className="text-[10px] text-zinc-600">(opt)</span>}
                    </span>
                    <span className="text-zinc-200 flex-1">{meal.foodItems}</span>
                    {meal.nutritionInfo?.kcal && (
                      <span className="text-zinc-500 tabular-nums shrink-0">{meal.nutritionInfo.kcal} kcal</span>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Diet Template"
        subtitle="Mandatory slots: Breakfast, Lunch, Evening Snacks, and Dinner."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="diet-form" isLoading={submitting}>
              Save Template
            </Button>
          </>
        }
      >
        <form id="diet-form" onSubmit={handleSave} className="space-y-4">
          <Field label="Template Name" required>
            <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Fat Loss — Veg Standard" className={inputClass} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Fitness Goal" required>
              <select value={formGoal} onChange={(e) => setFormGoal(e.target.value as FitnessGoal)} className={selectClass}>
                {FITNESS_GOALS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Food Preference" required>
              <select value={formPref} onChange={(e) => setFormPref(e.target.value as FoodPreference)} className={selectClass}>
                {FOOD_PREFERENCES.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="space-y-3 pt-2 border-t border-white/8">
            {MEAL_SLOTS.map((slot) => (
              <Field key={slot.value} label={slot.label} required={!slot.optional} hint={slot.optional ? 'Optional meal slot' : undefined}>
                <textarea
                  value={formMeals[slot.value] ?? ''}
                  onChange={(e) => setFormMeals((prev) => ({ ...prev, [slot.value]: e.target.value }))}
                  className={`${textareaClass} min-h-[60px]`}
                  placeholder="Enter recommended food items & quantities…"
                />
              </Field>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
};
