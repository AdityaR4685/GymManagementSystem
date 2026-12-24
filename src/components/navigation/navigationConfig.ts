import React from 'react';
import {
  Activity,
  Archive,
  CalendarCheck2,
  CalendarClock,
  Camera,
  ClipboardList,
  Dumbbell,
  FileText,
  History,
  LayoutDashboard,
  MessageSquare,
  Ruler,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCog,
  Users,
  Utensils,
} from 'lucide-react';
import type { UserRole } from '@/types/enums';

export interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  ownerOnly?: boolean;
  badge?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/**
 * Strictly maps documented modules MOD-01 through MOD-30 for OWNER and TRAINER only.
 * Zero member-facing routes or OUT OF SCOPE items.
 */
export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Members', to: '/members', icon: Users },
      { label: 'Trainers', to: '/trainers', icon: UserCog, ownerOnly: true },
    ],
  },
  {
    title: 'Fitness Management',
    items: [
      { label: 'Exercise Library', to: '/exercises', icon: Dumbbell },
      { label: 'Workout Templates', to: '/workout-templates', icon: ClipboardList },
      { label: 'Beginner Programme', to: '/beginner-programme', icon: Sparkles },
      { label: 'Diet Plans', to: '/diet-plans', icon: Utensils },
    ],
  },
  {
    title: 'Daily Operations',
    items: [
      { label: 'Attendance', to: '/attendance', icon: CalendarCheck2 },
      { label: 'Holiday Requests', to: '/holiday-requests', icon: CalendarClock },
      { label: 'Schedule Adjustments', to: '/schedule-adjustments', icon: History },
      { label: 'Workout Logs', to: '/workout-logs', icon: Activity },
    ],
  },
  {
    title: 'Progress & Analytics',
    items: [
      { label: 'Strength Progression', to: '/strength-progression', icon: TrendingUp },
      { label: 'Weight Tracking', to: '/weight-tracking', icon: Scale },
      { label: 'Body Measurements', to: '/body-measurements', icon: Ruler },
      { label: 'Progress Photos', to: '/progress-photos', icon: Camera },
      { label: 'Monthly Analysis', to: '/monthly-analysis', icon: FileText },
      { label: 'Reports', to: '/reports', icon: FileText },
    ],
  },
  {
    title: 'Communication',
    items: [
      { label: 'WhatsApp Messages', to: '/whatsapp', icon: MessageSquare },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Retention & Archive', to: '/retention', icon: Archive },
      { label: 'Audit Logs', to: '/audit-logs', icon: ShieldCheck, ownerOnly: true },
      { label: 'Settings', to: '/settings', icon: Settings, ownerOnly: true },
    ],
  },
];

export function getVisibleNavGroups(role: UserRole | undefined): NavGroup[] {
  return NAVIGATION_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.ownerOnly || role === 'OWNER'),
  })).filter((group) => group.items.length > 0);
}
