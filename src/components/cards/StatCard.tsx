import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils/format';

export interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  to?: string;
  liquid?: boolean;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  hint,
  icon,
  to,
  liquid = false,
  className,
}) => {
  const inner = (
    <div
      className={cn(
        'rounded-2xl p-5 h-full flex flex-col justify-between transition-all duration-200',
        liquid
          ? 'liquid-glass'
          : 'bg-[#0b0b0d] border border-white/8 hover:border-white/18',
        to && 'group cursor-pointer',
        className,
      )}
    >
      <div className={cn(liquid && 'relative z-10', 'flex items-start justify-between gap-3')}>
        <span className="text-xs uppercase tracking-[0.12em] text-zinc-400 font-medium">
          {label}
        </span>
        <div className="flex items-center gap-1.5 text-zinc-500 group-hover:text-white transition-colors">
          {icon}
          {to && <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />}
        </div>
      </div>
      <div className={cn(liquid && 'relative z-10', 'mt-4 space-y-1')}>
        <div className="font-display text-4xl text-white leading-none tabular-nums">{value}</div>
        {hint && <p className="text-xs text-zinc-500">{hint}</p>}
      </div>
    </div>
  );

  return to ? <Link to={to} className="block h-full">{inner}</Link> : inner;
};
