'use client';

import { useEffect, useState } from 'react';
import { ROLE_LABELS, ROLE_OPTIONS, queryKeys, type AccountSummary, type UserRole } from '@sekolah/shared';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { SelectField, TextAreaField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';

const INVALIDATE = [queryKeys.accounts.all, queryKeys.system.auditLogs()];

/** Ubah role akun (mis. guru dijadikan admin). Pengguna diminta login ulang. */
export function ChangeRoleModal({ account, onClose }: { account: AccountSummary | null; onClose: () => void }) {
  const [role, setRole] = useState<UserRole>('teacher');
  useEffect(() => {
    if (account) setRole(account.role);
  }, [account]);

  const save = useSchoolMutation<UserRole>({
    mutationFn: (value) => getApi().system.setRole(account?.id ?? '', value),
    invalidate: INVALIDATE,
    successMessage: 'Role diubah. Pengguna perlu login ulang.',
    onSuccess: onClose,
  });

  return (
    <Modal
      open={account !== null}
      onClose={onClose}
      title="Ubah Role"
      description={account ? `${account.full_name} · saat ini ${ROLE_LABELS[account.role]}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button loading={save.isPending} disabled={role === account?.role} onClick={() => save.mutate(role)}>
            Simpan Role
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <SelectField label="Role baru" value={role} onChange={(e) => setRole(e.target.value as UserRole)} options={ROLE_OPTIONS} />
        <p className="text-sm text-slate-500">
          Semua sesi login pengguna ini akan diputus agar menu & hak aksesnya langsung berubah. Kelas siswa dikosongkan bila role bukan siswa.
        </p>
      </div>
    </Modal>
  );
}

/** Blokir / buka blokir akun. */
export function BlockAccountModal({ account, onClose }: { account: AccountSummary | null; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const blocked = Boolean(account?.blocked_at);
  useEffect(() => setReason(''), [account]);

  const save = useSchoolMutation<void>({
    mutationFn: () => getApi().system.setBlocked(account?.id ?? '', !blocked, reason),
    invalidate: INVALIDATE,
    successMessage: blocked ? 'Blokir dibuka. Pengguna bisa login kembali.' : 'Akun diblokir dan dikeluarkan dari semua perangkat.',
    onSuccess: onClose,
  });

  return (
    <Modal
      open={account !== null}
      onClose={onClose}
      title={blocked ? 'Buka Blokir Akun' : 'Blokir Akun'}
      description={account?.full_name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button variant={blocked ? 'primary' : 'danger'} loading={save.isPending} onClick={() => save.mutate()}>
            {blocked ? 'Buka Blokir' : 'Blokir Sekarang'}
          </Button>
        </>
      }
    >
      {blocked ? (
        <p className="text-sm text-slate-600">
          Akun diblokir sejak {account?.blocked_at ? new Date(account.blocked_at).toLocaleString('id-ID') : '-'}
          {account?.blocked_reason ? ` dengan alasan: "${account.blocked_reason}"` : ''}. Setelah dibuka, pengguna bisa login lagi dengan sandi lamanya.
        </p>
      ) : (
        <div className="space-y-3">
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>Pengguna tidak bisa login dan langsung dikeluarkan dari semua perangkat.</li>
            <li>Data (nilai, absensi, tagihan) tetap tersimpan — tidak dihapus.</li>
          </ul>
          <TextAreaField
            label="Alasan (ditampilkan ke pengguna)"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Akun dipakai orang lain, hubungi TU."
          />
        </div>
      )}
    </Modal>
  );
}
