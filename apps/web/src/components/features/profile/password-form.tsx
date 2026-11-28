'use client';

import { useState } from 'react';
import { validatePassword, type FieldErrors, type PasswordInput } from '@sekolah/shared';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { TextField } from '@/components/ui/form-field';

const EMPTY: PasswordInput = { password: '', confirmPassword: '' };

export function PasswordForm() {
  const [form, setForm] = useState<PasswordInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<PasswordInput>>({});

  const save = useSchoolMutation<string>({
    mutationFn: (password) => getApi().auth.updatePassword(password),
    successMessage: 'Kata sandi berhasil diganti.',
    onSuccess: () => setForm(EMPTY),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validatePassword(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form.password);
  };

  return (
    <Card>
      <CardHeader title="Ganti Kata Sandi" description="Gunakan minimal 8 karakter yang sulit ditebak." />
      <CardBody>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <TextField
            label="Kata sandi baru"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            error={errors.password}
          />
          <TextField
            label="Ulangi kata sandi"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
            error={errors.confirmPassword}
          />
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" variant="secondary" loading={save.isPending}>
              Ganti Kata Sandi
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
