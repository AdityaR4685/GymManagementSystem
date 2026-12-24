import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Shield, UserCheck, UserX } from 'lucide-react';
import { trainersApi } from '@/api';
import { env } from '@/config/env';
import { demoStore, makeDemoId } from '@/services/demoStore';
import { formatDateTime, getErrorMessage, isValidE164 } from '@/utils/format';
import { useToast } from '@/context/ToastContext';
import type { Trainer } from '@/types/models';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/shared/Button';
import { Badge } from '@/components/shared/Badge';
import { DataTable, type TableColumn } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateViews';
import { Modal, ConfirmDialog } from '@/components/modals/Modal';
import { CheckboxField, Field, inputClass } from '@/components/forms/Field';

export const TrainersPage: React.FC = () => {
  const toast = useToast();
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<Trainer | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneE164, setPhoneE164] = useState('');
  const [password, setPassword] = useState('');
  const [specialisation, setSpecialisation] = useState('');
  const [canManageExercises, setCanManageExercises] = useState(true);
  const [canManageTemplates, setCanManageTemplates] = useState(false);
  const [canApproveReports, setCanApproveReports] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (env.demoMode) {
        const list = demoStore.trainers.filter((t) => {
          if (filterActive === 'active') return t.isActive;
          if (filterActive === 'inactive') return !t.isActive;
          return true;
        });
        setTrainers(list);
      } else {
        const res = await trainersApi.list({
          isActive: filterActive === 'all' ? undefined : filterActive === 'active',
          limit: 50,
        });
        setTrainers(res.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filterActive]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingTrainer(null);
    setFullName('');
    setEmail('');
    setPhoneE164('');
    setPassword('');
    setSpecialisation('');
    setCanManageExercises(true);
    setCanManageTemplates(false);
    setCanApproveReports(true);
    setModalOpen(true);
  };

  const openEdit = (t: Trainer) => {
    setEditingTrainer(t);
    setFullName(t.fullName);
    setEmail(t.email);
    setPhoneE164(t.phoneE164 ?? '');
    setPassword('');
    setSpecialisation(t.specialisation ?? '');
    setCanManageExercises(t.canManageExercises);
    setCanManageTemplates(t.canManageTemplates);
    setCanApproveReports(t.canApproveReports);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.warning('Trainer full name is required.');
      return;
    }
    if (!editingTrainer) {
      if (!email.trim() || password.length < 8) {
        toast.warning('Provide a valid email and password (min 8 chars).');
        return;
      }
      if (phoneE164.trim() && !isValidE164(phoneE164)) {
        toast.warning('Phone must be valid E.164 format (e.g. +919876543211).');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (editingTrainer) {
        if (env.demoMode) {
          Object.assign(editingTrainer, {
            fullName: fullName.trim(),
            specialisation: specialisation.trim() || null,
            canManageExercises,
            canManageTemplates,
            canApproveReports,
          });
        } else {
          await trainersApi.update(editingTrainer.id, {
            fullName: fullName.trim(),
            specialisation: specialisation.trim() || undefined,
            canManageExercises,
            canManageTemplates,
            canApproveReports,
          });
        }
        toast.success('Trainer updated', 'Permission changes saved.');
      } else {
        if (env.demoMode) {
          demoStore.trainers.unshift({
            id: makeDemoId('tr'),
            userId: makeDemoId('usr'),
            fullName: fullName.trim(),
            email: email.trim(),
            phoneE164: phoneE164.trim() || null,
            specialisation: specialisation.trim() || null,
            isActive: true,
            canManageExercises,
            canManageTemplates,
            canApproveReports,
            createdAt: new Date().toISOString(),
          });
        } else {
          await trainersApi.create({
            fullName: fullName.trim(),
            email: email.trim(),
            phoneE164: phoneE164.trim() || undefined,
            password,
            specialisation: specialisation.trim() || undefined,
            canManageExercises,
            canManageTemplates,
            canApproveReports,
          });
        }
        toast.success('Trainer account created', `${fullName} can now sign in to the staff console.`);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error('Operation failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!confirmToggle) return;
    setSubmitting(true);
    try {
      const nextStatus = !confirmToggle.isActive;
      if (env.demoMode) {
        confirmToggle.isActive = nextStatus;
      } else {
        await trainersApi.updateStatus(confirmToggle.id, nextStatus);
      }
      toast.success(
        nextStatus ? 'Trainer activated' : 'Trainer deactivated',
        nextStatus
          ? `${confirmToggle.fullName} may now sign in.`
          : 'Active sessions are revoked immediately; historical records are preserved.',
      );
      setConfirmToggle(null);
      load();
    } catch (err) {
      toast.error('Status update failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const columns: TableColumn<Trainer>[] = [
    {
      key: 'trainer',
      header: 'Trainer',
      render: (t) => (
        <div>
          <p className="font-medium text-white">{t.fullName}</p>
          <p className="text-xs text-zinc-500">{t.email}</p>
        </div>
      ),
    },
    {
      key: 'spec',
      header: 'Specialisation',
      render: (t) => <span className="text-xs text-zinc-300">{t.specialisation || '—'}</span>,
    },
    {
      key: 'perms',
      header: 'Permissions',
      render: (t) => (
        <div className="flex flex-wrap gap-1">
          {t.canManageExercises && <Badge tone="subtle">Exercises</Badge>}
          {t.canManageTemplates && <Badge tone="subtle">Templates</Badge>}
          {t.canApproveReports && <Badge tone="subtle">Reports</Badge>}
          {!t.canManageExercises && !t.canManageTemplates && !t.canApproveReports && (
            <span className="text-xs text-zinc-600">Standard view</span>
          )}
        </div>
      ),
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (t) => <span className="text-xs text-zinc-500">{formatDateTime(t.lastLoginAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <Badge status={t.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (t) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmToggle(t)}
            leftIcon={t.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
          >
            {t.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainers"
        subtitle="Owner-exclusive account management, granular permissions, and immediate deactivation without deleting historical records."
        breadcrumbs={[{ label: 'People' }, { label: 'Trainers' }]}
        badge={<Badge tone="outline"><Shield className="w-3 h-3" /> Owner Only</Badge>}
        actions={
          <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
            Add Trainer
          </Button>
        }
      />

      <div className="flex gap-2">
        {(['all', 'active', 'inactive'] as const).map((key) => (
          <Button
            key={key}
            size="sm"
            variant={filterActive === key ? 'primary' : 'outline'}
            onClick={() => setFilterActive(key)}
          >
            {key === 'all' ? 'All Trainers' : key === 'active' ? 'Active' : 'Inactive'}
          </Button>
        ))}
      </div>

      {loading && <LoadingState label="Loading trainers…" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && trainers.length === 0 && (
        <EmptyState title="No trainers found" description="Create an authorised trainer account to delegate daily operations." />
      )}
      {!loading && !error && trainers.length > 0 && (
        <DataTable columns={columns} data={trainers} rowKey={(t) => t.id} />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTrainer ? 'Edit Trainer Permissions' : 'Add Trainer Account'}
        subtitle={editingTrainer ? editingTrainer.email : 'Creates a private website login for an authorised trainer.'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="trainer-form" isLoading={submitting}>
              {editingTrainer ? 'Save Changes' : 'Create Trainer'}
            </Button>
          </>
        }
      >
        <form id="trainer-form" onSubmit={handleSave} className="space-y-4">
          <Field label="Full Name" required>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
          </Field>
          {!editingTrainer && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Email" required>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Temporary Password" required>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" className={inputClass} />
              </Field>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!editingTrainer && (
              <Field label="Phone (E.164)">
                <input value={phoneE164} onChange={(e) => setPhoneE164(e.target.value)} placeholder="+919876543211" className={inputClass} />
              </Field>
            )}
            <Field label="Specialisation">
              <input value={specialisation} onChange={(e) => setSpecialisation(e.target.value)} placeholder="Strength & Conditioning" className={inputClass} />
            </Field>
          </div>
          <div className="space-y-2.5 pt-2 border-t border-white/8">
            <p className="text-xs uppercase tracking-[0.12em] text-zinc-400">Granular Permissions</p>
            <CheckboxField checked={canManageExercises} onChange={setCanManageExercises} label="Can Manage Exercise Library" description="Add/edit exercises and upload demo media." />
            <CheckboxField checked={canManageTemplates} onChange={setCanManageTemplates} label="Can Manage Common Templates" description="Edit master workout & diet templates." />
            <CheckboxField checked={canApproveReports} onChange={setCanApproveReports} label="Can Approve Monthly Reports" description="Lock monthly analysis and generate final PDFs." />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        onConfirm={handleToggleStatus}
        isLoading={submitting}
        destructive={Boolean(confirmToggle?.isActive)}
        title={confirmToggle?.isActive ? 'Deactivate Trainer?' : 'Activate Trainer?'}
        description={
          confirmToggle?.isActive
            ? `Deactivating ${confirmToggle.fullName} immediately revokes active sessions. Historical approvals and records remain intact.`
            : `Re-activating ${confirmToggle?.fullName} restores website access according to their assigned permissions.`
        }
        confirmLabel={confirmToggle?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
};
