import type React from 'react';
import {
  Home,
  Truck,
  Scale,
  Warehouse,
  Cog,
  Package,
  Send,
  Calculator,
  FileBarChart2,
  Users,
  CalendarDays,
  CalendarClock,
  MapPin,
  UserCheck,
  ReceiptText,
} from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  key: string;
  subtitleKey: string;
  iconColor: string;
  iconBg: string;
}

export interface NavGroup {
  group: string;
  groupKey?: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    group: '',
    items: [
      {
        name: 'Overview',
        href: '/dashboard',
        icon: Home,
        key: 'overview',
        subtitleKey: 'overview_subtitle',
        iconColor: 'text-teal-600 dark:text-teal-400',
        iconBg: 'bg-teal-50 dark:bg-teal-950/60',
      },
    ],
  },
  {
    group: 'Inward',
    groupKey: 'inward',
    items: [
      {
        name: 'Gate entry',
        href: '/dashboard/gate',
        icon: Truck,
        key: 'gate_entry',
        subtitleKey: 'gate_subtitle',
        iconColor: 'text-amber-600 dark:text-amber-400',
        iconBg: 'bg-amber-50 dark:bg-amber-950/60',
      },
      {
        name: 'Weighbridge',
        href: '/dashboard/weighment',
        icon: Scale,
        key: 'weighbridge',
        subtitleKey: 'weighbridge_subtitle',
        iconColor: 'text-sky-600 dark:text-sky-400',
        iconBg: 'bg-sky-50 dark:bg-sky-950/60',
      },
      {
        name: 'Mandi update',
        href: '/dashboard/supervisor',
        icon: MapPin,
        key: 'mandi_update',
        subtitleKey: 'mandi_update_subtitle',
        iconColor: 'text-rose-600 dark:text-rose-400',
        iconBg: 'bg-rose-50 dark:bg-rose-950/60',
      },
      {
        name: 'Paddy stock',
        href: '/dashboard/godown',
        icon: Warehouse,
        key: 'paddy_stock',
        subtitleKey: 'godown_subtitle',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
      },
      {
        name: 'Inward settlement',
        href: '/dashboard/inward-settlement',
        icon: ReceiptText,
        key: 'inward_settlement',
        subtitleKey: 'inward_settlement_subtitle',
        iconColor: 'text-orange-600 dark:text-orange-400',
        iconBg: 'bg-orange-50 dark:bg-orange-950/60',
      },
    ],
  },
  {
    group: 'Production',
    groupKey: 'production',
    items: [
      {
        name: 'Milling',
        href: '/dashboard/milling',
        icon: Cog,
        key: 'milling',
        subtitleKey: 'milling_subtitle',
        iconColor: 'text-purple-600 dark:text-purple-400',
        iconBg: 'bg-purple-50 dark:bg-purple-950/60',
      },
      {
        name: 'Finished stock',
        href: '/dashboard/packaging',
        icon: Package,
        key: 'finished_stock',
        subtitleKey: 'finished_subtitle',
        iconColor: 'text-violet-600 dark:text-violet-400',
        iconBg: 'bg-violet-50 dark:bg-violet-950/60',
      },
    ],
  },
  // 🟢 OPTION 3: MASTER OPERATIONS SCHEDULE
  {
    group: 'Planning',
    groupKey: 'planning',
    items: [
      {
        name: 'Schedule',
        href: '/dashboard/schedule',
        icon: CalendarDays,
        key: 'schedule',
        subtitleKey: 'schedule_subtitle',
        iconColor: 'text-amber-600 dark:text-amber-400',
        iconBg: 'bg-amber-50 dark:bg-amber-950/60',
      },
      {
        name: 'Appointments',
        href: '/dashboard/appointments',
        icon: CalendarClock,
        key: 'appointments',
        subtitleKey: 'appointments_subtitle',
        iconColor: 'text-violet-600 dark:text-violet-400',
        iconBg: 'bg-violet-50 dark:bg-violet-950/60',
      },
    ],
  },
  {
    group: 'Outward',
    groupKey: 'outward',
    items: [
      {
        name: 'Sales & dispatch',
        href: '/dashboard/sales',
        icon: Send,
        key: 'sales_dispatch',
        subtitleKey: 'sales_subtitle',
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        iconBg: 'bg-cyan-50 dark:bg-cyan-950/60',
      },
    ],
  },
  {
    group: 'Money',
    groupKey: 'money',
    items: [
      {
        name: 'Accounts',
        href: '/dashboard/accounts',
        icon: Calculator,
        key: 'accounts',
        subtitleKey: 'accounts_subtitle',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
      },
      {
        name: 'Reports',
        href: '/dashboard/reports',
        icon: FileBarChart2,
        key: 'reports',
        subtitleKey: 'reports_subtitle',
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        iconBg: 'bg-indigo-50 dark:bg-indigo-950/60',
      },
    ],
  },
  {
    group: 'People',
    groupKey: 'people',
    items: [
      {
        name: 'Attendance',
        href: '/dashboard/attendance',
        icon: UserCheck,
        key: 'attendance',
        subtitleKey: 'attendance_subtitle',
        iconColor: 'text-teal-600 dark:text-teal-400',
        iconBg: 'bg-teal-50 dark:bg-teal-950/60',
      },
      {
        name: 'HR & labour',
        href: '/dashboard/hr',
        icon: Users,
        key: 'hr_labour',
        subtitleKey: 'hr_subtitle',
        iconColor: 'text-rose-600 dark:text-rose-400',
        iconBg: 'bg-rose-50 dark:bg-rose-950/60',
      },
    ],
  },
];

export const ROLE_NAV_KEYS: Record<string, string[]> = {
  hr: ['overview', 'attendance', 'hr_labour', 'appointments'],
  accounts: ['overview', 'attendance', 'inward_settlement', 'accounts', 'reports', 'sales_dispatch', 'appointments'],
  gate_guard: ['overview', 'attendance', 'gate_entry', 'appointments'],
  weighbridge: ['overview', 'attendance', 'weighbridge', 'inward_settlement', 'sales_dispatch', 'appointments'],
  supervisor: ['overview', 'attendance', 'gate_entry', 'weighbridge', 'mandi_update', 'inward_settlement', 'paddy_stock', 'milling', 'finished_stock', 'sales_dispatch', 'appointments'],
  godown_incharge: ['overview', 'attendance', 'paddy_stock', 'milling', 'sales_dispatch', 'appointments'],
  checker: ['overview', 'attendance', 'inward_settlement', 'appointments'],
  milling: ['overview', 'attendance', 'milling', 'schedule', 'appointments'],
  finished_stock: ['overview', 'attendance', 'finished_stock', 'sales_dispatch', 'appointments'],
  sales_dispatch: ['overview', 'attendance', 'sales_dispatch', 'appointments'],
};

export const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  hr: 'HR',
  accounts: 'Accounts',
  gate_guard: 'Gate Guard',
  weighbridge: 'Weighbridge',
  supervisor: 'Supervisor',
  godown_incharge: 'Godown In-charge',
  checker: 'Quality Checker',
  milling: 'Milling',
  finished_stock: 'Finished Stock',
  sales_dispatch: 'Sales & Dispatch',
};
