import React, { useCallback, useEffect, useState } from 'react';
import { Save, Shield } from 'lucide-react';
import { settingsApi } from '@/api';
import { env } from '@/config/env';
import { demoStore } from '@/services/demoStore';
import { getErrorMessage } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { GymSettings } from '@/types/models';
import type { ArchivedMemberAccessScope, TrainerMemberScope } from '@/types/enums';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { NoticeBanner } from '@/components/shared/NoticeBanner';
import { ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Field, inputClass, selectClass } from '@/components/forms/Field';

export const SettingsPage: React.FC = () => {
  const toast = useToast();
  const [settings, setSettings] = useState<GymSettings | null>(null);
  const [customFieldsInput, setCustomFieldsInput] = useState('');
  const [wabaTokenInput, setWabaTokenInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = env.demoMode ? { ...demoStore.settings } : await settingsApi.get();
      setSettings(data);
      setCustomFieldsInput((data.customMeasurementFields ?? []).join(', '));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    const customMeasurementFields = customFieldsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<GymSettings> = {
      gymName: settings.gymName,
      timezone: settings.timezone,
      trainerMemberScope: settings.trainerMemberScope,
      archivedMemberAccessScope: settings.archivedMemberAccessScope,
      defaultRecoveryHours: Number(settings.defaultRecoveryHours),
      whatsappDailySendTime: settings.whatsappDailySendTime,
      whatsappLanguageMode: settings.whatsappLanguageMode,
      whatsappReplyMode: settings.whatsappReplyMode,
      unknownNumberPolicy: settings.unknownNumberPolicy,
      customMeasurementFields,
      wabaPhoneNumberId: settings.wabaPhoneNumberId,
      ...(wabaTokenInput.trim() ? { wabaAccessToken: wabaTokenInput.trim() } : {}),
    };

    try {
      if (env.demoMode) {
        demoStore.settings = { ...demoStore.settings, ...payload, wabaConfigured: true };
        setSettings({ ...demoStore.settings });
      } else {
        const updated = await settingsApi.update(payload);
        setSettings(updated);
      }
      setWabaTokenInput('');
      toast.success('Settings saved', 'Changes apply server-side across staff sessions.');
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading gym settings…" />;
  if (error || !settings) return <ErrorState message={error ?? 'Settings unavailable'} onRetry={load} />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Owner-exclusive gym configuration, RBAC visibility scopes (PC-003, PC-030), custom measurement fields, and WhatsApp Business Cloud API controls."
        breadcrumbs={[{ label: 'Administration' }, { label: 'Settings' }]}
        badge={<Badge tone="outline"><Shield className="w-3 h-3" /> Owner Only</Badge>}
        actions={
          <Button type="submit" variant="primary" size="sm" isLoading={saving} leftIcon={<Save className="w-3.5 h-3.5" />}>
            Save Settings
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          <h2 className="text-sm font-medium text-white">Gym Profile &amp; Access Scope</h2>
          <Field label="Gym Name" required>
            <input
              value={settings.gymName}
              onChange={(e) => setSettings({ ...settings, gymName: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="IANA Timezone" required hint="e.g. Asia/Kolkata">
            <input
              value={settings.timezone}
              onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Trainer Member Visibility (PC-003)" hint="Pending client confirmation — backend defaults fail-closed to Assigned Only.">
            <select
              value={settings.trainerMemberScope}
              onChange={(e) =>
                setSettings({ ...settings, trainerMemberScope: e.target.value as TrainerMemberScope })
              }
              className={selectClass}
            >
              <option value="ASSIGNED_ONLY">Assigned Members Only</option>
              <option value="ALL_MEMBERS">All Gym Members</option>
            </select>
          </Field>
          <Field label="Archived Member Access Scope (PC-030)" hint="Pending approval — default Owner Only.">
            <select
              value={settings.archivedMemberAccessScope ?? 'OWNER_ONLY'}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  archivedMemberAccessScope: e.target.value as ArchivedMemberAccessScope,
                })
              }
              className={selectClass}
            >
              <option value="OWNER_ONLY">Owner Only</option>
              <option value="OWNER_AND_PERMITTED_TRAINERS">Owner &amp; Permitted Trainers</option>
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Default Recovery Hours">
              <input
                type="number"
                min={0}
                value={settings.defaultRecoveryHours}
                onChange={(e) =>
                  setSettings({ ...settings, defaultRecoveryHours: Number(e.target.value) })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Custom Measurements" hint="Comma-separated">
              <input
                value={customFieldsInput}
                onChange={(e) => setCustomFieldsInput(e.target.value)}
                placeholder="Shoulders, Calves"
                className={inputClass}
              />
            </Field>
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-white">WhatsApp Business Cloud API</h2>
            <Badge status={settings.wabaConfigured ? 'ACTIVE' : 'DRAFT'}>
              {settings.wabaConfigured ? 'Configured' : 'Not Configured'}
            </Badge>
          </div>
          <NoticeBanner variant="disclaimer">
            Access tokens are encrypted server-side and always masked in GET responses. Zero secrets are stored in frontend code.
          </NoticeBanner>
          <Field label="Daily Send Time (HH:mm:ss)" hint="PC-014 pending confirmation">
            <input
              value={settings.whatsappDailySendTime}
              onChange={(e) => setSettings({ ...settings, whatsappDailySendTime: e.target.value })}
              placeholder="06:00:00"
              className={inputClass}
            />
          </Field>
          <Field label="Language Mode (PC-013)">
            <select
              value={settings.whatsappLanguageMode}
              onChange={(e) => setSettings({ ...settings, whatsappLanguageMode: e.target.value })}
              className={selectClass}
            >
              <option value="MARATHI_ENGLISH">Marathi + English</option>
              <option value="ENGLISH">English Only</option>
              <option value="MARATHI">Marathi Only</option>
              <option value="MIXED">Mixed</option>
            </select>
          </Field>
          <Field label="Two-Way Reply Mode (PC-023)">
            <select
              value={settings.whatsappReplyMode}
              onChange={(e) => setSettings({ ...settings, whatsappReplyMode: e.target.value })}
              className={selectClass}
            >
              <option value="GUIDED_INTERACTIVE">Guided Interactive (Buttons/Lists)</option>
              <option value="STRUCTURED_TEXT">Structured Text Commands</option>
            </select>
          </Field>
          <Field label="Unknown Number Policy (PC-024)">
            <select
              value={settings.unknownNumberPolicy}
              onChange={(e) => setSettings({ ...settings, unknownNumberPolicy: e.target.value })}
              className={selectClass}
            >
              <option value="AUTO_REPLY_CONTACT_DESK">Auto-Reply: Contact Front Desk</option>
              <option value="IGNORE_SILENT">Ignore Silently</option>
            </select>
          </Field>
          <Field label="WABA Phone Number ID">
            <input
              value={settings.wabaPhoneNumberId ?? ''}
              onChange={(e) => setSettings({ ...settings, wabaPhoneNumberId: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Update WABA Access Token" hint="Leave blank to keep existing encrypted token">
            <input
              type="password"
              value={wabaTokenInput}
              onChange={(e) => setWabaTokenInput(e.target.value)}
              placeholder="••••••••••••••••"
              className={inputClass}
            />
          </Field>
        </GlassCard>
      </div>
    </form>
  );
};
