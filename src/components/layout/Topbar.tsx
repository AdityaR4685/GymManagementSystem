import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Menu, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';

export const Topbar: React.FC<{ onOpenMobile: () => void }> = ({ onOpenMobile }) => {
  const { user, logout, isDemoMode } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out', 'Your session has been cleared.');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-white/8 liquid-glass-shell px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-xl border border-white/10 text-zinc-300 hover:text-white hover:bg-white/6"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500">
          <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
          <span className="tracking-wide">Private Management Console</span>
          {isDemoMode && (
            <Badge tone="warning" className="ml-2">
              Demo Mode · Sample Data
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <Link
          to="/profile"
          className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-white/6 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden md:block text-left leading-tight">
            <p className="text-xs font-medium text-white">{user?.fullName ?? 'Staff'}</p>
            <p className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              {user?.role ?? '—'}
            </p>
          </div>
        </Link>

        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          leftIcon={<LogOut className="w-3.5 h-3.5" />}
          aria-label="Sign out"
        >
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
};
