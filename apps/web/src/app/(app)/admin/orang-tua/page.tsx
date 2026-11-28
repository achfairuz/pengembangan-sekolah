'use client';

import { AccountManager } from '@/components/features/admin/account-manager';
import { RequirePermission } from '@/components/features/shared/admin-only';

export default function AdminParentsPage() {
  return (
    <RequirePermission>
      <AccountManager role="parent" title="Orang Tua / Wali" description="Akun orang tua dan tautan ke data anak (siswa)." />
    </RequirePermission>
  );
}
