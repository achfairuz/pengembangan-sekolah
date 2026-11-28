'use client';

import { AccountManager } from '@/components/features/admin/account-manager';
import { RequirePermission } from '@/components/features/shared/admin-only';

export default function SystemAdminsPage() {
  return (
    <RequirePermission permission="system:manage">
      <AccountManager
        role="admin"
        title="Akun Admin"
        description="Admin sekolah mengelola data akademik & keuangan. Untuk menjadikan seseorang Super Admin, ubah role-nya di menu Semua Akun."
      />
    </RequirePermission>
  );
}
