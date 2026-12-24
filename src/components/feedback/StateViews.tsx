import React from 'react';
import { AlertTriangle, Inbox, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/shared/Button';
import { cn } from '@/utils/format';

export const LoadingState: React.FC<{ label?: string; className?: string }> = ({
  label = 'Loading data…',
  className,
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center gap-3 py-16 text-zinc-400',
      className,
    )}
  >
    <Loader2 className="w-5 h-5 animate-spin text-zinc-200" />
    <p className="text-sm">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}> = ({ title, description, action, icon, className }) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-white/12 bg-white/[0.015]',
      className,
    )}
  >
    <div className="w-10 h-10 rounded-full bg-white/6 border border-white/10 flex items-center justify-center text-zinc-400 mb-3.5">
      {icon ?? <Inbox className="w-4 h-4" />}
    </div>
    <h3 className="text-sm font-medium text-white">{title}</h3>
    {description && <p className="text-xs text-zinc-500 mt-1 max-w-md leading-relaxed">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}> = ({ title = 'Unable to load records', message, onRetry, className }) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-white/20 bg-zinc-950/90',
      className,
    )}
  >
    <div className="w-10 h-10 rounded-full bg-white/8 border border-white/15 flex items-center justify-center text-white mb-3.5">
      <AlertTriangle className="w-4 h-4" />
    </div>
    <h3 className="text-sm font-medium text-white">{title}</h3>
    <p className="text-xs text-zinc-400 mt-1 max-w-md leading-relaxed">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
        Try again
      </Button>
    )}
  </div>
);

export const AccessDeniedState: React.FC<{
  title?: string;
  description?: string;
}> = ({
  title = 'Restricted Access',
  description = 'Your current role or permission scope does not allow access to this section.',
}) => (
  <div className="flex flex-col items-center justify-center text-center py-20 px-6 rounded-2xl border border-white/12 bg-[#0b0b0d]">
    <div className="w-12 h-12 rounded-full bg-white/6 border border-white/15 flex items-center justify-center text-white mb-4">
      <Lock className="w-5 h-5" />
    </div>
    <h2 className="font-display text-3xl text-white">{title}</h2>
    <p className="text-sm text-zinc-400 mt-2 max-w-md leading-relaxed">{description}</p>
  </div>
);
