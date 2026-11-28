'use client';

import { AccountManager } from '@/components/features/admin/account-manager';
import { RequirePermission } from '@/components/features/shared/admin-only';

export default function AdminTeachersPage() {
  return (
    <RequirePermission>
      <AccountManager
        role="teacher"
        title="Guru & Staf"
        description="Akun guru, NIP, dan mata pelajaran yang diampu. Jabatan diatur di menu Struktur Sekolah."
      />
    </RequirePermission>
  );
}
