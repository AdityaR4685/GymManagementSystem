import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useAuth } from '@/context/AuthContext';
import { DISCLAIMERS } from '@/config/constants';

export const AppLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDemoMode } = useAuth();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />
        {isDemoMode && (
          <div className="px-4 sm:px-6 lg:px-8 py-2 border-b border-white/10 bg-white/[0.03] text-[11px] text-zinc-300 flex items-center justify-center text-center tracking-wide">
            {DISCLAIMERS.demoMode}
          </div>
        )}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
