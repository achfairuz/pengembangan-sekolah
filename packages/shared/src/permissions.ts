import type { UserRole } from './types/domain';

/**
 * Izin di sisi UI (menampilkan/menyembunyikan aksi).
 * Penegakan sebenarnya tetap di database lewat RLS & fungsi admin.
 */
export type Permission =
  | 'announcement:create'
  | 'announcement:holiday'
  | 'assignment:create'
  | 'attendance:record'
  | 'grade:create'
  | 'exam:create'
  | 'exam:official'
  | 'report:manage'
  | 'class:viewAll'
  | 'calendar:manage'
  | 'organization:manage'
  | 'school:manage'
  /** Keuangan: tagihan, pembayaran, gaji, kas. */
  | 'finance:manage'
  /** Super admin: akun admin, blokir, ubah role, log aktivitas, laporan kendala. */
  | 'system:manage';

const TEACHER_PERMISSIONS: readonly Permission[] = [
  'announcement:create',
  'assignment:create',
  'attendance:record',
  'grade:create',
  'exam:create',
  'report:manage',
  'class:viewAll',
];

const ADMIN_PERMISSIONS: readonly Permission[] = [
  ...TEACHER_PERMISSIONS,
  'announcement:holiday',
  'exam:official',
  'calendar:manage',
  'organization:manage',
  'school:manage',
  'finance:manage',
];

const SUPERADMIN_PERMISSIONS: readonly Permission[] = [...ADMIN_PERMISSIONS, 'system:manage'];

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  superadmin: SUPERADMIN_PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
  teacher: TEACHER_PERMISSIONS,
  student: [],
  parent: [],
};

export function can(role: UserRole | null | undefined, permission: Permission): boolean {
  return role ? ROLE_PERMISSIONS[role].includes(permission) : false;
}

/** Admin sekolah atau super admin. */
export function isAdminRole(role: UserRole | null | undefined): boolean {
  return role === 'admin' || role === 'superadmin';
}

export function isStaffRole(role: UserRole | null | undefined): boolean {
  return isAdminRole(role) || role === 'teacher';
}

/** Role yang boleh dibuat oleh pengguna dengan role ini. */
export function getCreatableRoles(role: UserRole | null | undefined): UserRole[] {
  if (role === 'superadmin') return ['superadmin', 'admin', 'teacher', 'student', 'parent'];
  if (role === 'admin') return ['teacher', 'student', 'parent'];
  return [];
}
