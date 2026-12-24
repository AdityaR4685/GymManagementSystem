import React from 'react';
import { Shield, Mail, Phone, Check, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { GlassCard } from '@/components/cards/GlassCard';
import { Badge } from '@/components/shared/Badge';
import { NoticeBanner } from '@/components/shared/NoticeBanner';

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  if (!user) return null;

  const permissionItems = [
    {
      label: 'Manage Exercise Library',
      allowed: user.role === 'OWNER' || Boolean(user.permissions?.canManageExercises),
    },
    {
      label: 'Manage Common Workout & Diet Templates',
      allowed: user.role === 'OWNER' || Boolean(user.permissions?.canManageTemplates),
    },
    {
      label: 'Approve Monthly PDF Reports',
      allowed: user.role === 'OWNER' || Boolean(user.permissions?.canApproveReports),
    },
    {
      label: 'Manage Trainer Accounts & Global Settings',
      allowed: user.role === 'OWNER',
    },
    {
      label: 'Configure Retention Policy & Legal Holds',
      allowed: user.role === 'OWNER',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Profile"
        subtitle="Account identity, active role, and granted operational permissions."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Profile' }]}
        badge={<Badge status={user.role}>{user.role}</Badge>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard variant="liquid" className="lg:col-span-1">
          <div className="space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-white text-black flex items-center justify-center font-display text-3xl">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-3xl text-white">{user.fullName}</h2>
              <p className="text-xs text-zinc-400 mt-1">
                {user.specialisation || (user.role === 'OWNER' ? 'Gym Owner' : 'Authorised Trainer')}
              </p>
            </div>
            <div className="space-y-2.5 pt-3 border-t border-white/10 text-sm text-zinc-300">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-zinc-500 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              {user.phoneE164 && (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-zinc-500 shrink-0" />
                  <span>{user.phoneE164}</span>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 text-zinc-500 shrink-0" />
                <span>Role: {user.role}</span>
              </div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2 space-y-5">
          <div>
            <h3 className="text-sm font-medium text-white">Permission Matrix</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Enforced server-side on every API call. Member scope follows PC-003 and archive access follows PC-030.
            </p>
          </div>

          <div className="divide-y divide-white/[0.06] border border-white/8 rounded-xl overflow-hidden">
            {permissionItems.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <span className="text-zinc-200">{item.label}</span>
                {item.allowed ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-white font-medium">
                    <Check className="w-3.5 h-3.5" /> Permitted
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                    <X className="w-3.5 h-3.5" /> Restricted
                  </span>
                )}
              </div>
            ))}
          </div>

          <NoticeBanner variant="dependency" title="Session & Password Security">
            Access tokens are kept strictly in memory with HttpOnly cookie refresh rotation. Self-service password reset is marked PROPOSED and does not yet have a documented API endpoint.
          </NoticeBanner>
        </GlassCard>
      </div>
    </div>
  );
};
