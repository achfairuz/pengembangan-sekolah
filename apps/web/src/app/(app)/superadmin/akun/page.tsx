'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ban, KeyRound, LogOut, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import {
  ROLE_LABELS,
  ROLE_OPTIONS,
  ROLE_TONES,
  formatDateTime,
  queryKeys,
  type AccountSummary,
  type UserRole,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { confirmAction } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { ResetPasswordModal } from '@/components/features/admin/reset-password-modal';
import { BlockAccountModal, ChangeRoleModal } from '@/components/features/system/account-control-modals';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { ChipGroup } from '@/components/ui/chip-group';
import { DataTable, type Column } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';

type StatusFilter = 'all' | 'active' | 'blocked';

function IconAction({ label, onClick, tone = 'slate', children }: { label: string; onClick: () => void; tone?: 'slate' | 'red' | 'amber' | 'green'; children: React.ReactNode }) {
  const tones = {
    slate: 'hover:bg-slate-100 hover:text-slate-900',
    red: 'hover:bg-red-50 hover:text-red-600',
    amber: 'hover:bg-amber-50 hover:text-amber-700',
    green: 'hover:bg-green-50 hover:text-green-700',
  };
  return (
    <button type="button" onClick={onClick} className={`rounded-lg p-2 text-slate-500 ${tones[tone]}`} title={label} aria-label={label}>
      {children}
    </button>
  );
}

function AccountsContent() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const accounts = useQuery(queries.allAccounts());
  const [role, setRole] = useState<UserRole | 'all'>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [roleTarget, setRoleTarget] = useState<AccountSummary | null>(null);
  const [blockTarget, setBlockTarget] = useState<AccountSummary | null>(null);
  const [resetTarget, setResetTarget] = useState<AccountSummary | null>(null);

  const signOut = useSchoolMutation<string>({
    mutationFn: (id) => getApi().system.signOutUser(id),
    invalidate: [queryKeys.system.auditLogs()],
    successMessage: 'Pengguna dikeluarkan dari semua perangkat.',
  });
  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().admin.deleteAccount(id),
    invalidate: [queryKeys.accounts.all, queryKeys.system.auditLogs()],
    successMessage: 'Akun dihapus.',
  });

  const all = accounts.data ?? [];
  const counts = useMemo(() => {
    const byRole = new Map<UserRole, number>();
    all.forEach((account) => byRole.set(account.role, (byRole.get(account.role) ?? 0) + 1));
    return { byRole, blocked: all.filter((account) => account.blocked_at).length };
  }, [all]);

  const rows = all.filter(
    (account) =>
      (role === 'all' || account.role === role) &&
      (status === 'all' || (status === 'blocked' ? Boolean(account.blocked_at) : !account.blocked_at)),
  );

  const columns: Column<AccountSummary>[] = [
    {
      header: 'Nama',
      cell: (row) => (
        <div>
          <p className="font-medium text-slate-900">
            {row.full_name}
            {row.id === profile.id && <span className="ml-1 text-xs text-slate-400">(Anda)</span>}
          </p>
          <p className="text-xs text-slate-500">{row.email ?? '-'}</p>
        </div>
      ),
    },
    {
      header: 'Role',
      cell: (row) => (
        <div className="space-y-0.5">
          <Badge tone={ROLE_TONES[row.role]}>{ROLE_LABELS[row.role]}</Badge>
          {row.class && <p className="text-xs text-slate-500">{row.class.name}</p>}
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) =>
        row.blocked_at ? (
          <div className="space-y-0.5">
            <Badge tone="danger">Diblokir</Badge>
            {row.blocked_reason && <p className="max-w-48 truncate text-xs text-slate-500" title={row.blocked_reason}>{row.blocked_reason}</p>}
          </div>
        ) : (
          <Badge tone="success">Aktif</Badge>
        ),
    },
    {
      header: 'Login terakhir',
      className: 'hidden lg:table-cell',
      cell: (row) => (row.last_sign_in_at ? formatDateTime(row.last_sign_in_at) : <Badge>Belum pernah</Badge>),
    },
  ];

  return (
    <>
      <PageHeader
        title="Semua Akun"
        description="Kontrol penuh akun semua pengguna: ubah role, blokir, reset sandi, keluarkan paksa, atau hapus. Semua tindakan tercatat di Log Aktivitas."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {ROLE_OPTIONS.map((option) => (
          <div key={option.value} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <p className="text-xs text-slate-500">{option.label}</p>
            <p className="text-xl font-bold text-slate-900">{counts.byRole.get(option.value) ?? 0}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3 shadow-sm">
          <p className="text-xs text-red-700">Diblokir</p>
          <p className="text-xl font-bold text-red-700">{counts.blocked}</p>
        </div>
      </div>

      <AsyncContent query={accounts}>
        {() => (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.full_name} ${row.email ?? ''} ${row.identity_number ?? ''}`}
            searchPlaceholder="Cari nama, email, NIS/NIP..."
            toolbar={
              <div className="flex flex-wrap gap-2">
                <select aria-label="Filter role" value={role} onChange={(e) => setRole(e.target.value as UserRole | 'all')} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
                  <option value="all">Semua role</option>
                  {ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChipGroup
                  label="Status"
                  size="sm"
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: 'all', label: 'Semua' },
                    { value: 'active', label: 'Aktif' },
                    { value: 'blocked', label: 'Diblokir' },
                  ]}
                />
              </div>
            }
            emptyTitle="Tidak ada akun"
            actions={(row) =>
              row.id === profile.id ? (
                <span className="text-xs text-slate-400">—</span>
              ) : (
                <div className="flex justify-end gap-0.5">
                  <IconAction label={`Ubah role ${row.full_name}`} onClick={() => setRoleTarget(row)}>
                    <UserCog className="size-4" />
                  </IconAction>
                  <IconAction label={`Reset sandi ${row.full_name}`} tone="amber" onClick={() => setResetTarget(row)}>
                    <KeyRound className="size-4" />
                  </IconAction>
                  <IconAction
                    label={`Keluarkan ${row.full_name} dari semua perangkat`}
                    onClick={() => confirmAction(`Keluarkan ${row.full_name} dari semua perangkat? Pengguna harus login ulang.`) && signOut.mutate(row.id)}
                  >
                    <LogOut className="size-4" />
                  </IconAction>
                  <IconAction label={row.blocked_at ? `Buka blokir ${row.full_name}` : `Blokir ${row.full_name}`} tone={row.blocked_at ? 'green' : 'red'} onClick={() => setBlockTarget(row)}>
                    {row.blocked_at ? <ShieldCheck className="size-4" /> : <Ban className="size-4" />}
                  </IconAction>
                  <IconAction
                    label={`Hapus ${row.full_name}`}
                    tone="red"
                    onClick={() =>
                      confirmAction(`Hapus permanen akun ${row.full_name}? Semua data terkait (nilai, absensi, tagihan) ikut terhapus. Pertimbangkan blokir sebagai gantinya.`) &&
                      remove.mutate(row.id)
                    }
                  >
                    <Trash2 className="size-4" />
                  </IconAction>
                </div>
              )
            }
          />
        )}
      </AsyncContent>

      <ChangeRoleModal account={roleTarget} onClose={() => setRoleTarget(null)} />
      <BlockAccountModal account={blockTarget} onClose={() => setBlockTarget(null)} />
      <ResetPasswordModal account={resetTarget} onClose={() => setResetTarget(null)} />
    </>
  );
}

export default function SystemAccountsPage() {
  return (
    <RequirePermission permission="system:manage">
      <AccountsContent />
    </RequirePermission>
  );
}
