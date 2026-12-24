import React from 'react';
import { cn } from '@/utils/format';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'liquid' | 'subtle' | 'solid';
  padded?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  variant = 'solid',
  padded = true,
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'rounded-2xl',
        variant === 'liquid' && 'liquid-glass',
        variant === 'subtle' && 'liquid-glass-subtle',
        variant === 'solid' && 'bg-[#0b0b0d] border border-white/8',
        padded && 'p-5 sm:p-6',
        className,
      )}
      {...props}
    >
      <div className={cn(variant === 'liquid' && 'relative z-10')}>{children}</div>
    </div>
  );
};
