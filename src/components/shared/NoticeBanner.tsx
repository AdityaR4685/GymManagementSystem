import React from 'react';
import { AlertCircle, Info, ShieldAlert } from 'lucide-react';
import { cn } from '@/utils/format';

export interface NoticeBannerProps {
  title?: string;
  children: React.ReactNode;
  variant?: 'info' | 'warning' | 'disclaimer' | 'dependency';
  className?: string;
}

export const NoticeBanner: React.FC<NoticeBannerProps> = ({
  title,
  children,
  variant = 'info',
  className,
}) => {
  const Icon =
    variant === 'warning' ? ShieldAlert : variant === 'dependency' ? AlertCircle : Info;

  return (
    <div
      role="note"
      className={cn(
        'rounded-xl px-4 py-3 text-xs leading-relaxed flex items-start gap-3',
        variant === 'warning' && 'bg-zinc-900/90 border border-white/25 text-zinc-200',
        variant === 'dependency' && 'bg-zinc-950/90 border border-dashed border-white/25 text-zinc-300',
        variant === 'disclaimer' && 'bg-white/[0.03] border border-white/12 text-zinc-400',
        variant === 'info' && 'bg-white/[0.04] border border-white/10 text-zinc-300',
        className,
      )}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5 text-zinc-300" />
      <div className="min-w-0 space-y-0.5">
        {title && <p className="font-medium text-white text-xs">{title}</p>}
        <div className="text-zinc-400">{children}</div>
      </div>
    </div>
  );
};
