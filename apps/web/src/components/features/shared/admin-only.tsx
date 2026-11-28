'use client';

import { ShieldAlert } from 'lucide-react';
import { can, type Permission } from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';

/** Menampilkan isi hanya bila pengguna punya izin (default: kelola sekolah = admin). */
export function RequirePermission({
  permission = 'school:manage',
  children,
}: {
  permission?: Permission;
  children: React.ReactNode;
}) {
  const profile = useProfile();
  if (can(profile.role, permission)) return <>{children}</>;
  return (
    <Card>
      <CardBody>
        <EmptyState
          icon={<ShieldAlert className="size-6" />}
          title="Halaman khusus admin"
          description="Anda tidak memiliki akses ke halaman ini."
        />
      </CardBody>
    </Card>
  );
}
