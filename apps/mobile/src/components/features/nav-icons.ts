import type { Ionicons } from '@expo/vector-icons';
import type { Tone } from '@sekolah/shared';
import type { MobileNavKey } from '@/lib/routes';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface NavIcon {
  active: IconName;
  inactive: IconName;
  /** Warna ikon di menu cepat Beranda agar mudah dikenali. */
  tone: Tone;
}

export const NAV_ICONS: Record<MobileNavKey, NavIcon> = {
  dashboard: { active: 'home', inactive: 'home-outline', tone: 'primary' },
  schedule: { active: 'calendar', inactive: 'calendar-outline', tone: 'primary' },
  assignments: { active: 'clipboard', inactive: 'clipboard-outline', tone: 'warning' },
  announcements: { active: 'megaphone', inactive: 'megaphone-outline', tone: 'info' },
  profile: { active: 'person-circle', inactive: 'person-circle-outline', tone: 'neutral' },
  attendance: { active: 'checkmark-done-circle', inactive: 'checkmark-done-circle-outline', tone: 'success' },
  grades: { active: 'ribbon', inactive: 'ribbon-outline', tone: 'info' },
  exams: { active: 'create', inactive: 'create-outline', tone: 'primary' },
  reports: { active: 'document-text', inactive: 'document-text-outline', tone: 'danger' },
  calendar: { active: 'today', inactive: 'today-outline', tone: 'warning' },
  organization: { active: 'git-network', inactive: 'git-network-outline', tone: 'neutral' },
  myFinance: { active: 'wallet', inactive: 'wallet-outline', tone: 'success' },
  support: { active: 'help-buoy', inactive: 'help-buoy-outline', tone: 'danger' },
};
