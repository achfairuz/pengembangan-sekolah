'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { KeyRound, Plus } from 'lucide-react';
import {
  ROLE_LABELS,
  formatDateTime,
  queryKeys,
  type AccountSummary,
  type UserRole,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, RowActions, type Column } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import { AccountFormModal } from './account-form-modal';
import { ResetPasswordModal } from './reset-password-modal';

interface AccountManagerProps {
  role: UserRole;
  title: string;
  description: string;
}

/** Halaman kelola akun (siswa / guru / orang tua / admin) — satu komponen untuk semua role. */
export function AccountManager({ role, title, description }: AccountManagerProps) {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const accounts = useQuery(queries.accounts(role));
  const modal = useCrudModal<AccountSummary>();
  const [resetTarget, setResetTarget] = useState<AccountSummary | null>(null);
  const [classFilter, setClassFilter] = useState('');

  // Data pendukung kolom per role.
  const classes = useQuery({ ...queries.classesDetailed(), enabled: role !== 'parent' });
  const subjects = useQuery({ ...queries.subjects(), enabled: role === 'teacher' });
  const teacherSubjects = useQuery({ ...queries.teacherSubjects(), enabled: role === 'teacher' });
  const parentLinks = useQuery({ ...queries.parentLinks(), enabled: role === 'parent' });
  const students = useQuery({ ...queries.accounts('student'), enabled: role === 'parent' });

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().admin.deleteAccount(id),
    invalidate: [queryKeys.accounts.all, queryKeys.parentLinks()],
    successMessage: 'Akun dihapus.',
  });

  const columns = useMemo<Column<AccountSummary>[]>(() => {
    const nameColumn: Column<AccountSummary> = {
      header: 'Nama',
      cell: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.full_name}</p>
          <p className="text-xs text-slate-500">{row.email ?? '-'}</p>
        </div>
      ),
    };
    const lastLogin: Column<AccountSummary> = {
      header: 'Login terakhir',
      className: 'hidden lg:table-cell',
      cell: (row) => (row.last_sign_in_at ? formatDateTime(row.last_sign_in_at) : <Badge>Belum pernah</Badge>),
    };

    if (role === 'student') {
      return [nameColumn, { header: 'NIS', cell: (row) => row.identity_number ?? '-' }, { header: 'Kelas', cell: (row) => row.class?.name ?? <Badge tone="warning">Belum ada</Badge> }, lastLogin];
    }

    if (role === 'teacher') {
      const subjectName = new Map((subjects.data ?? []).map((item) => [item.id, item.name]));
      const homeroomOf = new Map((classes.data ?? []).filter((item) => item.homeroom_teacher_id).map((item) => [item.homeroom_teacher_id, item.name]));
      return [
        nameColumn,
        { header: 'NIP', className: 'hidden md:table-cell', cell: (row) => row.identity_number ?? '-' },
        {
          header: 'Mapel diampu',
          cell: (row) => {
            const names = (teacherSubjects.data ?? []).filter((item) => item.teacher_id === row.id).map((item) => subjectName.get(item.subject_id));
            return names.length ? <span className="text-sm">{names.join(', ')}</span> : <span className="text-slate-400">-</span>;
          },
        },
        { header: 'Wali kelas', cell: (row) => homeroomOf.get(row.id) ?? '-' },
        lastLogin,
      ];
    }

    if (role === 'admin' || role === 'superadmin') {
      return [
        nameColumn,
        { header: 'Telepon', className: 'hidden md:table-cell', cell: (row) => row.phone ?? '-' },
        { header: 'Status', cell: (row) => (row.blocked_at ? <Badge tone="danger">Diblokir</Badge> : <Badge tone="success">Aktif</Badge>) },
        lastLogin,
      ];
    }

    const studentName = new Map((students.data ?? []).map((item) => [item.id, item.full_name]));
    return [
      nameColumn,
      { header: 'Telepon', className: 'hidden md:table-cell', cell: (row) => row.phone ?? '-' },
      {
        header: 'Anak',
        cell: (row) => {
          const names = (parentLinks.data ?? []).filter((item) => item.parent_id === row.id).map((item) => studentName.get(item.student_id));
          return names.length ? names.join(', ') : <Badge tone="warning">Belum ditautkan</Badge>;
        },
      },
      lastLogin,
    ];
  }, [role, subjects.data, classes.data, teacherSubjects.data, parentLinks.data, students.data]);

  const handleDelete = (account: AccountSummary) => {
    if (account.id === profile.id) return;
    if (confirmAction(`Hapus akun ${account.full_name}? Semua data terkait (nilai, absensi) ikut terhapus.`)) remove.mutate(account.id);
  };

  const classToolbar =
    role === 'student' ? (
      <select
        aria-label="Filter kelas"
        value={classFilter}
        onChange={(event) => setClassFilter(event.target.value)}
        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
      >
        <option value="">Semua kelas</option>
        {(classes.data ?? []).map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    ) : undefined;

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        action={
          <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
            Tambah {ROLE_LABELS[role]}
          </Button>
        }
      />

      <AsyncContent query={accounts}>
        {(rows) => (
          <DataTable
            rows={classFilter ? rows.filter((row) => row.class_id === classFilter) : rows}
            columns={columns}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.full_name} ${row.email ?? ''} ${row.identity_number ?? ''}`}
            searchPlaceholder="Cari nama, email, NIS/NIP..."
            toolbar={classToolbar}
            emptyTitle={`Belum ada data ${ROLE_LABELS[role].toLowerCase()}`}
            actions={(row) => (
              <RowActions label={row.full_name} onEdit={() => modal.openEdit(row)} onDelete={() => handleDelete(row)}>
                <button
                  type="button"
                  onClick={() => setResetTarget(row)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                  aria-label={`Reset sandi ${row.full_name}`}
                  title="Reset kata sandi"
                >
                  <KeyRound className="size-4" />
                </button>
              </RowActions>
            )}
          />
        )}
      </AsyncContent>

      <AccountFormModal role={role} open={modal.open} account={modal.editing} onClose={modal.close} />
      <ResetPasswordModal account={resetTarget} onClose={() => setResetTarget(null)} />
    </>
  );
}
