'use client';

import { AccountManager } from '@/components/features/admin/account-manager';
import { RequirePermission } from '@/components/features/shared/admin-only';

export default function AdminStudentsPage() {
  return (
    <RequirePermission>
      <AccountManager role="student" title="Data Siswa" description="Tambah siswa beserta akun login, kelas, dan NIS." />
    </RequirePermission>
  );
}
