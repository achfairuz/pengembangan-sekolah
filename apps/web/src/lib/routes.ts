import type { NavKey } from '@sekolah/shared';

export const ROUTES = {
  login: '/login',
  dashboard: '/dashboard',
  announcements: '/pengumuman',
  schedule: '/jadwal',
  assignments: '/tugas',
  attendance: '/absensi',
  grades: '/nilai',
  exams: '/ujian',
  reports: '/rapor',
  calendar: '/kalender',
  organization: '/struktur',
  profile: '/profil',
  adminClasses: '/admin/kelas',
  adminStudents: '/admin/siswa',
  adminTeachers: '/admin/guru',
  adminParents: '/admin/orang-tua',
  adminSubjects: '/admin/mapel',
  adminSchedules: '/admin/jadwal',
  adminSettings: '/admin/pengaturan',
  myFinance: '/keuangan',
  support: '/bantuan',
  financeOverview: '/admin/keuangan',
  financeInvoices: '/admin/keuangan/tagihan',
  financeFeeTypes: '/admin/keuangan/jenis-biaya',
  financePayroll: '/admin/keuangan/gaji',
  financeCash: '/admin/keuangan/kas',
  systemAccounts: '/superadmin/akun',
  systemAdmins: '/superadmin/admin',
  systemTickets: '/superadmin/kendala',
  systemAudit: '/superadmin/log',
} as const satisfies Record<NavKey | 'login', string>;

/** Rute dinamis ujian. */
export const EXAM_ROUTES = {
  detail: (id: string) => `/ujian/${id}`,
  /** Halaman mengerjakan (layar terkunci, tanpa menu). */
  take: (id: string) => `/kerjakan/${id}`,
};

export const PUBLIC_ROUTES: readonly string[] = [ROUTES.login];

export function getNavHref(key: NavKey): string {
  return ROUTES[key];
}
