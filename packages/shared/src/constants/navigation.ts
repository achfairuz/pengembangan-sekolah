import type { UserRole } from '../types/domain';

export type NavKey =
  | 'dashboard'
  | 'announcements'
  | 'schedule'
  | 'assignments'
  | 'attendance'
  | 'grades'
  | 'exams'
  | 'reports'
  | 'calendar'
  | 'organization'
  | 'profile'
  | 'myFinance'
  | 'support'
  | 'adminClasses'
  | 'adminStudents'
  | 'adminTeachers'
  | 'adminParents'
  | 'adminSubjects'
  | 'adminSchedules'
  | 'adminSettings'
  | 'financeOverview'
  | 'financeInvoices'
  | 'financeFeeTypes'
  | 'financePayroll'
  | 'financeCash'
  | 'systemAccounts'
  | 'systemAdmins'
  | 'systemTickets'
  | 'systemAudit';

/**
 * `main` = menu harian, `admin` = kelola data sekolah, `finance` = keuangan,
 * `system` = khusus super admin. Selain `main`, menu hanya ada di web.
 */
export type NavGroup = 'main' | 'admin' | 'finance' | 'system';

export const NAV_GROUP_LABELS: Record<Exclude<NavGroup, 'main'>, string> = {
  admin: 'Administrasi',
  finance: 'Keuangan',
  system: 'Super Admin',
};

export interface NavItem {
  key: NavKey;
  label: string;
  group: NavGroup;
  /** Deskripsi singkat per role, tampil di menu akses cepat. */
  description: Partial<Record<UserRole, string>> & { default: string };
  roles: readonly UserRole[];
}

const ALL_ROLES: readonly UserRole[] = ['superadmin', 'admin', 'teacher', 'student', 'parent'];
const ADMIN: readonly UserRole[] = ['superadmin', 'admin'];
const SUPERADMIN: readonly UserRole[] = ['superadmin'];

/** Satu sumber kebenaran menu — dipakai sidebar web & tab/menu mobile. */
export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'dashboard', group: 'main', label: 'Beranda', description: { default: 'Ringkasan hari ini' }, roles: ALL_ROLES },
  {
    key: 'schedule',
    group: 'main',
    label: 'Jadwal',
    description: { default: 'Jadwal pelajaran', teacher: 'Jadwal mengajar' },
    roles: ALL_ROLES,
  },
  {
    key: 'assignments',
    group: 'main',
    label: 'Tugas',
    description: { default: 'Tugas & tenggat', teacher: 'Kelola tugas kelas' },
    roles: ALL_ROLES,
  },
  {
    key: 'attendance',
    group: 'main',
    label: 'Absensi',
    description: { default: 'Riwayat kehadiran', teacher: 'Input absensi kelas', admin: 'Input absensi kelas' },
    roles: ALL_ROLES,
  },
  {
    key: 'exams',
    group: 'main',
    label: 'Kuis & Ujian',
    description: { default: 'Kerjakan kuis & ujian', teacher: 'Buat soal & lihat hasil', admin: 'Jadwalkan ujian & soal' },
    roles: ALL_ROLES,
  },
  {
    key: 'grades',
    group: 'main',
    label: 'Nilai',
    description: { default: 'KHS per penilaian', teacher: 'Input nilai siswa', admin: 'Input nilai siswa' },
    roles: ALL_ROLES,
  },
  {
    key: 'reports',
    group: 'main',
    label: 'Rapor',
    description: { default: 'Rapor semester', teacher: 'Catatan & terbitkan rapor', admin: 'Catatan & terbitkan rapor' },
    roles: ALL_ROLES,
  },
  {
    key: 'announcements',
    group: 'main',
    label: 'Pengumuman',
    description: { default: 'Info terbaru sekolah' },
    roles: ALL_ROLES,
  },
  { key: 'calendar', group: 'main', label: 'Kalender', description: { default: 'Libur & agenda sekolah' }, roles: ALL_ROLES },
  {
    key: 'organization',
    group: 'main',
    label: 'Struktur Sekolah',
    description: { default: 'Pimpinan & staf' },
    roles: ALL_ROLES,
  },
  {
    key: 'myFinance',
    group: 'main',
    label: 'Keuangan',
    description: { default: 'Tagihan SPP & pembayaran', teacher: 'Slip gaji' },
    roles: ['student', 'parent', 'teacher'],
  },
  {
    key: 'support',
    group: 'main',
    label: 'Bantuan',
    description: { default: 'Laporkan kendala aplikasi' },
    roles: ['admin', 'teacher', 'student', 'parent'],
  },
  { key: 'profile', group: 'main', label: 'Profil', description: { default: 'Akun & keamanan' }, roles: ALL_ROLES },

  { key: 'adminClasses', group: 'admin', label: 'Data Kelas', description: { default: 'Kelas & wali kelas' }, roles: ADMIN },
  { key: 'adminStudents', group: 'admin', label: 'Data Siswa', description: { default: 'Siswa & akun' }, roles: ADMIN },
  { key: 'adminTeachers', group: 'admin', label: 'Guru & Staf', description: { default: 'Guru & mapel diampu' }, roles: ADMIN },
  { key: 'adminParents', group: 'admin', label: 'Orang Tua', description: { default: 'Akun orang tua & anak' }, roles: ADMIN },
  {
    key: 'adminSubjects',
    group: 'admin',
    label: 'Mapel & Penilaian',
    description: { default: 'Mapel, KKM, jenis penilaian' },
    roles: ADMIN,
  },
  { key: 'adminSchedules', group: 'admin', label: 'Kelola Jadwal', description: { default: 'Jadwal per kelas' }, roles: ADMIN },
  { key: 'adminSettings', group: 'admin', label: 'Pengaturan', description: { default: 'Profil sekolah & periode' }, roles: ADMIN },

  { key: 'financeOverview', group: 'finance', label: 'Ringkasan Keuangan', description: { default: 'Saldo, pemasukan, pengeluaran' }, roles: ADMIN },
  { key: 'financeInvoices', group: 'finance', label: 'Tagihan & Pembayaran', description: { default: 'SPP, pembangunan, dll' }, roles: ADMIN },
  { key: 'financeFeeTypes', group: 'finance', label: 'Jenis Biaya', description: { default: 'Daftar & nominal biaya' }, roles: ADMIN },
  { key: 'financePayroll', group: 'finance', label: 'Gaji Pegawai', description: { default: 'Gaji guru & staf' }, roles: ADMIN },
  { key: 'financeCash', group: 'finance', label: 'Kas Masuk / Keluar', description: { default: 'BOS, pembangunan, operasional' }, roles: ADMIN },

  { key: 'systemAccounts', group: 'system', label: 'Semua Akun', description: { default: 'Blokir, role, reset sandi' }, roles: SUPERADMIN },
  { key: 'systemAdmins', group: 'system', label: 'Akun Admin', description: { default: 'Tambah admin sekolah' }, roles: SUPERADMIN },
  { key: 'systemTickets', group: 'system', label: 'Laporan Kendala', description: { default: 'Tangani kendala pengguna' }, roles: SUPERADMIN },
  { key: 'systemAudit', group: 'system', label: 'Log Aktivitas', description: { default: 'Jejak perubahan data' }, roles: SUPERADMIN },
];

export function getNavItemsForRole(role: UserRole, group?: NavGroup): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role) && (!group || item.group === group));
}

export function getNavDescription(item: NavItem, role: UserRole): string {
  return item.description[role] ?? item.description.default;
}
