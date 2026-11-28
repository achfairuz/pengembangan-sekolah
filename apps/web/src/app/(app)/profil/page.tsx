'use client';

import { ROLE_LABELS } from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { PasswordForm } from '@/components/features/profile/password-form';
import { ProfileForm } from '@/components/features/profile/profile-form';

export default function ProfilePage() {
  const profile = useProfile();
  const identityLabel = profile.role === 'student' ? 'NIS' : 'NIP';

  return (
    <>
      <PageHeader title="Profil Saya" description="Kelola data pribadi dan keamanan akun." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit">
          <CardBody className="flex flex-col items-center text-center">
            <Avatar name={profile.full_name} size="lg" />
            <p className="mt-3 text-lg font-semibold text-slate-900">{profile.full_name}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Badge tone="primary">{ROLE_LABELS[profile.role]}</Badge>
              {profile.class && <Badge>{profile.class.name}</Badge>}
            </div>
            {profile.identity_number && (
              <p className="mt-3 text-sm text-slate-500">
                {identityLabel}: {profile.identity_number}
              </p>
            )}
          </CardBody>
        </Card>
        <div className="space-y-6 lg:col-span-2">
          <ProfileForm profile={profile} />
          <PasswordForm />
        </div>
      </div>
    </>
  );
}
