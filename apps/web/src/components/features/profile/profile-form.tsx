'use client';

import { useState } from 'react';
import {
  validateProfileUpdate,
  type FieldErrors,
  type ProfileUpdateInput,
  type ProfileWithClass,
} from '@sekolah/shared';
import { authActions } from '@/hooks/use-auth';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { TextField } from '@/components/ui/form-field';

export function ProfileForm({ profile }: { profile: ProfileWithClass }) {
  const [form, setForm] = useState<ProfileUpdateInput>({ fullName: profile.full_name, phone: profile.phone ?? '' });
  const [errors, setErrors] = useState<FieldErrors<ProfileUpdateInput>>({});

  const save = useSchoolMutation<ProfileUpdateInput>({
    mutationFn: (input) => getApi().profiles.update(profile.id, input),
    successMessage: 'Profil berhasil diperbarui.',
    onSuccess: () => void authActions.refreshProfile(),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateProfileUpdate(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Card>
      <CardHeader title="Data Pribadi" description="Kelas, role, dan NIS/NIP hanya dapat diubah oleh admin." />
      <CardBody>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <TextField
            label="Nama lengkap"
            value={form.fullName}
            onChange={(event) => setForm({ ...form, fullName: event.target.value })}
            error={errors.fullName}
          />
          <TextField
            label="Nomor telepon"
            type="tel"
            placeholder="08xxxxxxxxxx"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            error={errors.phone}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={save.isPending}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
