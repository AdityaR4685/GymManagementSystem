import React from 'react';
import { cn, humanizeEnum } from '@/utils/format';

export type BadgeTone = 'solid' | 'subtle' | 'outline' | 'muted' | 'warning' | 'dashed';

export interface BadgeProps {
  children?: React.ReactNode;
  tone?: BadgeTone;
  status?: string;
  className?: string;
}

const toneStyles: Record<BadgeTone, string> = {
  solid: 'bg-white text-black border border-white/90 font-medium',
  subtle: 'bg-white/10 text-zinc-100 border border-white/15',
  outline: 'bg-transparent text-zinc-200 border border-white/25',
  muted: 'bg-zinc-900/90 text-zinc-400 border border-white/10',
  warning: 'bg-zinc-800/90 text-white border border-white/35 font-medium',
  dashed: 'bg-transparent text-zinc-300 border border-dashed border-white/25',
};

export function inferStatusTone(status?: string): BadgeTone {
  if (!status) return 'muted';
  const s = status.toUpperCase();
  if (['ACTIVE', 'APPROVED', 'COMPLETED', 'PRESENT', 'PROCESSED', 'READ', 'DELIVERED', 'SENT', 'CONFIRMED'].includes(s)) {
    return 'solid';
  }
  if (['PENDING', 'PENDING_APPROVAL', 'PENDING_REVIEW', 'QUEUED', 'RECEIVED', 'PROCESSING', 'IN_PROGRESS', 'PARTIAL', 'ESTIMATED', 'MODIFIED_APPROVED'].includes(s)) {
    return 'outline';
  }
  if (['FAILED', 'HOLD_APPLIED', 'NEEDS_CLARIFICATION', 'NEEDS_RETAKE', 'EXCEPTION', 'INSUFFICIENT_DATA', 'ABSENT', 'REJECTED'].includes(s)) {
    return 'warning';
  }
  if (['PROPOSED', 'DRAFT', 'UNRECOGNISED', 'UNCLASSIFIED', 'SUPERSEDED', 'INACTIVE', 'ARCHIVED', 'CANCELLED', 'NOT_SCHEDULED'].includes(s)) {
    return 'dashed';
  }
  return 'subtle';
}

export const Badge: React.FC<BadgeProps> = ({ children, tone, status, className }) => {
  const resolvedTone = tone ?? inferStatusTone(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] leading-4 tracking-wide whitespace-nowrap',
        toneStyles[resolvedTone],
        className,
      )}
    >
      {children ?? humanizeEnum(status)}
    </span>
  );
};
