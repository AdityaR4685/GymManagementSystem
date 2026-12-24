import React from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getVisibleNavGroups } from '@/components/navigation/navigationConfig';
import { cn } from '@/utils/format';

export interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { user, isDemoMode } = useAuth();
  const groups = getVisibleNavGroups(user?.role);

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/8 shrink-0">
        <NavLink to="/dashboard" className="flex items-center gap-3 min-w-0" onClick={onCloseMobile}>
          <div className="w-8 h-8 rounded-lg bg-white text-black flex items-center justify-center font-display text-xl leading-none shrink-0">
            IL
          </div>
          <div className="min-w-0">
            <p className="font-display text-xl text-white leading-none tracking-tight">Iron Ledger</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 mt-0.5">
              Staff Console
            </p>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/8"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
        {groups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-600">
              {group.title}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-all duration-150',
                      isActive
                        ? 'bg-white text-black font-medium shadow-[0_1px_12px_rgba(255,255,255,0.08)]'
                        : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]',
                    )
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-white/8 shrink-0">
        <div className="rounded-xl bg-white/[0.03] border border-white/8 px-3 py-2.5 text-[11px] text-zinc-500 leading-relaxed">
          <div className="flex items-center justify-between text-zinc-300 font-medium mb-0.5">
            <span>Access Boundary</span>
            {isDemoMode && (
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] uppercase tracking-wider text-white">
                Demo
              </span>
            )}
          </div>
          Owner &amp; Trainer only. Members interact exclusively via WhatsApp Business.
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-white/8 liquid-glass-shell">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#060608] border-r border-white/12 flex flex-col h-full">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
