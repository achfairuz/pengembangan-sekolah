'use client';

import { useEffect, useState } from 'react';
import { MIN_PASSWORD_LENGTH, type AccountSummary } from '@sekolah/shared';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';

/** Admin mengganti kata sandi pengguna yang lupa sandi. */
export function ResetPasswordModal({ account, onClose }: { account: AccountSummary | null; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    setPassword('');
    setError(undefined);
  }, [account]);

  const save = useSchoolMutation<string>({
    mutationFn: (value) => getApi().admin.setPassword(account?.id ?? '', value),
    successMessage: 'Kata sandi berhasil diganti.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) return setError(`Minimal ${MIN_PASSWORD_LENGTH} karakter.`);
    save.mutate(password);
  };

  return (
    <Modal
      open={account !== null}
      onClose={onClose}
      title="Reset Kata Sandi"
      description={account ? `${account.full_name} · ${account.email ?? ''}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="reset-password-form" loading={save.isPending}>
            Simpan Sandi Baru
          </Button>
        </>
      }
    >
      <form id="reset-password-form" onSubmit={submit} noValidate>
        <TextField
          label="Kata sandi baru"
          type="text"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={error}
          hint="Sampaikan sandi baru kepada pengguna secara langsung."
        />
      </form>
    </Modal>
  );
}
