import React from 'react';
import { cn } from '@/utils/format';

export const inputClass =
  'w-full h-10 rounded-xl bg-[#0e0e11] border border-white/12 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export const textareaClass =
  'w-full rounded-xl bg-[#0e0e11] border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40 transition-colors disabled:opacity-50 resize-y min-h-[88px]';

export const selectClass =
  'w-full h-10 rounded-xl bg-[#0e0e11] border border-white/12 px-3.5 text-sm text-white focus:outline-none focus:border-white/40 transition-colors disabled:opacity-50 cursor-pointer';

export interface FieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({
  label,
  htmlFor,
  required,
  hint,
  error,
  className,
  children,
}) => (
  <div className={cn('space-y-1.5', className)}>
    <label htmlFor={htmlFor} className="block text-xs font-medium text-zinc-300 tracking-wide">
      {label}
      {required && <span className="text-zinc-500 ml-1">*</span>}
    </label>
    {children}
    {error ? (
      <p className="text-xs text-white/90">{error}</p>
    ) : hint ? (
      <p className="text-[11px] text-zinc-500 leading-snug">{hint}</p>
    ) : null}
  </div>
);

export const CheckboxField: React.FC<{
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}> = ({ id, checked, onChange, label, description, disabled }) => (
  <label
    htmlFor={id}
    className={cn(
      'flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/[0.02] hover:border-white/20 transition-colors cursor-pointer select-none',
      disabled && 'opacity-50 cursor-not-allowed',
    )}
  >
    <input
      id={id}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 h-4 w-4 accent-white rounded cursor-pointer"
    />
    <span className="min-w-0">
      <span className="block text-sm text-zinc-100 leading-snug">{label}</span>
      {description && (
        <span className="block text-xs text-zinc-500 mt-0.5 leading-relaxed">{description}</span>
      )}
    </span>
  </label>
);
