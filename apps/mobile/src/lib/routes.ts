import type { Href } from 'expo-router';
import { getNavItemsForRole, type NavItem, type NavKey, type UserRole } from '@sekolah/shared';

/** Menu administrasi, keuangan sekolah, dan super admin hanya tersedia di web. */
export type MobileNavKey = Exclude<NavKey, `admin${string}` | `finance${string}` | `system${string}`>;

/** Pemetaan menu bersama (shared NAV_ITEMS) ke rute Expo Router. */
export const NAV_ROUTES: Record<MobileNavKey, Href> = {
  dashboard: '/',
  schedule: '/schedule',
  assignments: '/assignments',
  announcements: '/announcements',
  profile: '/profile',
  attendance: '/attendance',
  grades: '/grades',
  exams: '/exams',
  reports: '/reports',
  calendar: '/calendar',
  organization: '/organization',
  myFinance: '/finance',
  support: '/support',
};

const isMobileKey = (key: NavKey): key is MobileNavKey => key in NAV_ROUTES;

export function getMobileNavItems(role: UserRole): (NavItem & { key: MobileNavKey })[] {
  return getNavItemsForRole(role, 'main').filter((item): item is NavItem & { key: MobileNavKey } => isMobileKey(item.key));
}
