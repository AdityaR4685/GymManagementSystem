import React, { useState } from 'react';
import { membersApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { DISCLAIMERS, FITNESS_GOALS, FITNESS_LEVELS, FOOD_PREFERENCES } from '@/config/constants';
import { getCurrentIsoDate, getErrorMessage, isValidE164 } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { FitnessGoal, FitnessLevel, FoodPreference } from '@/types/enums';
import { Modal } from '@/components/modals/Modal';
import { Button } from '@/components/shared/Button';
import { CheckboxField, Field, inputClass, selectClass, textareaClass } from '@/components/forms/Field';
import { NoticeBanner } from '@/components/shared/NoticeBanner';

export const MemberFormModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onCreated: (memberId?: string) => void;
}> = ({ isOpen, onClose, onCreated }) => {
  const toast = useToast();
  const today = getCurrentIsoDate();
  const defaultEnd = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d.toISOString().slice(0, 10);
  })();

  const [fullName, setFullName] = useState('');
  const [whatsappNumberE164, setWhatsappNumberE164] = useState('+91');
  const [joiningDate, setJoiningDate] = useState(today);
  const [subscriptionStartDate, setSubscriptionStartDate] = useState(today);
  const [subscriptionEndDate, setSubscriptionEndDate] = useState(defaultEnd);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [ageYears, setAgeYears] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [initialWeightKg, setInitialWeightKg] = useState('');
  const [activeFitnessGoal, setActiveFitnessGoal] = useState<FitnessGoal>('MUSCLE_GAIN');
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>('BEGINNER');
  const [foodPreference, setFoodPreference] = useState<FoodPreference>('VEG');

  const [hasDiabetes, setHasDiabetes] = useState(false);
  const [hasBloodPressureIssue, setHasBloodPressureIssue] = useState(false);
  const [allergies, setAllergies] = useState('');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');
  const [healthRestrictions, setHealthRestrictions] = useState('');
  const [trainerObservations, setTrainerObservations] = useState('');

  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [progressPhotos, setProgressPhotos] = useState(false);
  const [healthData, setHealthData] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Member full name is required.');
      return;
    }
    if (!isValidE164(whatsappNumberE164)) {
      setError('WhatsApp number must be valid E.164 format (e.g. +919822001122).');
      return;
    }
    if (!dateOfBirth && !ageYears) {
      setError('Provide either Date of Birth or Age (years).');
      return;
    }
    const weight = Number(initialWeightKg);
    if (!weight || weight <= 15 || weight >= 400) {
      setError('Initial weight must be a valid positive value between 15 and 400 kg.');
      return;
    }
    if (subscriptionEndDate < subscriptionStartDate) {
      setError('Subscription end date cannot precede start date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        whatsappNumberE164: whatsappNumberE164.trim(),
        joiningDate,
        subscriptionStartDate,
        subscriptionEndDate,
        dateOfBirth: dateOfBirth || undefined,
        ageYears: ageYears ? Number(ageYears) : undefined,
        heightCm: heightCm ? Number(heightCm) : undefined,
        initialWeightKg: weight,
        activeFitnessGoal,
        fitnessLevel,
        foodPreference,
        health: {
          hasDiabetes,
          hasBloodPressureIssue,
          allergies: allergies.trim() || null,
          dietaryRestrictions: dietaryRestrictions.trim() || null,
          otherHealthConditions: null,
          healthRestrictions: healthRestrictions.trim() || null,
          memberProvidedReadings: null,
          trainerObservations: trainerObservations.trim() || null,
        },
        consents: {
          whatsappOptIn,
          progressPhotos,
          healthData,
        },
      };

      if (env.demoMode) {
        const id = makeDemoId('mem');
        const code = `GYM-${String(demoStore.members.length + 32).padStart(4, '0')}`;
        demoStore.members.unshift({
          id,
          memberCode: code,
          fullName: payload.fullName,
          whatsappNumberE164: payload.whatsappNumberE164,
          joiningDate: payload.joiningDate,
          subscriptionStartDate: payload.subscriptionStartDate,
          subscriptionEndDate: payload.subscriptionEndDate,
          dateOfBirth: payload.dateOfBirth,
          ageYears: payload.ageYears,
          heightCm: payload.heightCm,
          initialWeightKg: payload.initialWeightKg,
          currentWeightKg: payload.initialWeightKg,
          activeFitnessGoal: payload.activeFitnessGoal,
          fitnessLevel: payload.fitnessLevel,
          foodPreference: payload.foodPreference,
          membershipStatus: 'ACTIVE',
          deletionStatus: 'NOT_SCHEDULED',
          health: payload.health,
          consents: payload.consents,
          goalHistory: [
            {
              id: makeDemoId('gh'),
              fitnessGoal: payload.activeFitnessGoal,
              effectiveFrom: payload.joiningDate,
              isCurrent: true,
              changeReason: 'Initial onboarding goal',
            },
          ],
        });
        toast.success('Member registered', `${payload.fullName} (${code}) added in Demo Mode.`);
        onCreated(id);
      } else {
        const res = await membersApi.create(payload);
        toast.success('Member registered', `${payload.fullName} (${res.memberCode}) created.`);
        onCreated(res.id);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Register New Member"
      subtitle="Creates a member record for WhatsApp interaction only — zero website login credentials."
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="add-member-form"
            isLoading={submitting}
          >
            Register Member
          </Button>
        </>
      }
    >
      <form id="add-member-form" onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-xl border border-white/25 bg-zinc-900 px-3.5 py-2.5 text-xs text-white">
            {error}
          </div>
        )}

        {/* Basic Profile */}
        <section className="space-y-4">
          <h3 className="text-xs uppercase tracking-[0.14em] text-zinc-400 font-medium">
            Profile &amp; Subscription
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rohit Patil"
                className={inputClass}
              />
            </Field>
            <Field label="WhatsApp Number (E.164)" required hint="Used to match inbound WhatsApp messages">
              <input
                value={whatsappNumberE164}
                onChange={(e) => setWhatsappNumberE164(e.target.value)}
                placeholder="+919822001122"
                className={inputClass}
              />
            </Field>
            <Field label="Joining Date" required>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Initial Weight (kg)" required>
              <input
                type="number"
                step="0.1"
                value={initialWeightKg}
                onChange={(e) => setInitialWeightKg(e.target.value)}
                placeholder="68.0"
                className={inputClass}
              />
            </Field>
            <Field label="Subscription Start" required>
              <input
                type="date"
                value={subscriptionStartDate}
                onChange={(e) => setSubscriptionStartDate(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Subscription End" required>
              <input
                type="date"
                value={subscriptionEndDate}
                onChange={(e) => setSubscriptionEndDate(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Date of Birth">
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Age (Years)" hint="Provide DOB or Age">
              <input
                type="number"
                min="1"
                max="119"
                value={ageYears}
                onChange={(e) => setAgeYears(e.target.value)}
                placeholder="28"
                className={inputClass}
              />
            </Field>
            <Field label="Height (cm)">
              <input
                type="number"
                step="0.1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="175.5"
                className={inputClass}
              />
            </Field>
            <Field label="Fitness Goal" required>
              <select
                value={activeFitnessGoal}
                onChange={(e) => setActiveFitnessGoal(e.target.value as FitnessGoal)}
                className={selectClass}
              >
                {FITNESS_GOALS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Fitness Level" required>
              <select
                value={fitnessLevel}
                onChange={(e) => setFitnessLevel(e.target.value as FitnessLevel)}
                className={selectClass}
              >
                {FITNESS_LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Food Preference" required>
              <select
                value={foodPreference}
                onChange={(e) => setFoodPreference(e.target.value as FoodPreference)}
                className={selectClass}
              >
                {FOOD_PREFERENCES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        {/* Health Info */}
        <section className="space-y-4 pt-4 border-t border-white/8">
          <h3 className="text-xs uppercase tracking-[0.14em] text-zinc-400 font-medium">
            Health Information (Restricted)
          </h3>
          <NoticeBanner variant="disclaimer">{DISCLAIMERS.health}</NoticeBanner>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CheckboxField
              checked={hasDiabetes}
              onChange={setHasDiabetes}
              label="Diabetes noted"
              description="Flags training & meal review warnings."
            />
            <CheckboxField
              checked={hasBloodPressureIssue}
              onChange={setHasBloodPressureIssue}
              label="Blood pressure issue noted"
              description="Reminds trainers to monitor intensity."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Allergies">
              <input
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="e.g. Peanuts, Dairy"
                className={inputClass}
              />
            </Field>
            <Field label="Dietary Restrictions">
              <input
                value={dietaryRestrictions}
                onChange={(e) => setDietaryRestrictions(e.target.value)}
                placeholder="e.g. No pork, gluten-free"
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Health / Movement Restrictions">
            <textarea
              value={healthRestrictions}
              onChange={(e) => setHealthRestrictions(e.target.value)}
              placeholder="Avoid heavy overhead press initially..."
              className={textareaClass}
            />
          </Field>
          <Field label="Trainer Observations">
            <textarea
              value={trainerObservations}
              onChange={(e) => setTrainerObservations(e.target.value)}
              placeholder="Initial mobility or posture observations..."
              className={textareaClass}
            />
          </Field>
        </section>

        {/* Consents */}
        <section className="space-y-3 pt-4 border-t border-white/8">
          <h3 className="text-xs uppercase tracking-[0.14em] text-zinc-400 font-medium">
            Explicit Consents
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CheckboxField
              checked={whatsappOptIn}
              onChange={setWhatsappOptIn}
              label="WhatsApp Opt-In"
              description="Required for outbound workouts & reports."
            />
            <CheckboxField
              checked={progressPhotos}
              onChange={setProgressPhotos}
              label="Progress Photos"
              description="Private monthly Front/Side/Back storage."
            />
            <CheckboxField
              checked={healthData}
              onChange={setHealthData}
              label="Health Data"
              description="Restricted internal training notes."
            />
          </div>
        </section>
      </form>
    </Modal>
  );
};
