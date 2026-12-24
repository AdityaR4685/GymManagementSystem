import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/format';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-white text-black hover:bg-zinc-200 active:bg-zinc-300 border border-white/90 font-medium shadow-[0_1px_12px_rgba(255,255,255,0.12)]',
  secondary:
    'bg-white/10 text-white hover:bg-white/15 active:bg-white/20 border border-white/12',
  outline:
    'bg-transparent text-zinc-200 hover:bg-white/6 hover:text-white border border-white/16',
  ghost: 'bg-transparent text-zinc-300 hover:bg-white/8 hover:text-white border border-transparent',
  danger:
    'bg-zinc-900 text-white hover:bg-zinc-800 border border-white/30 hover:border-white/50',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-9.5 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl justify-center',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed select-none',
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
};
