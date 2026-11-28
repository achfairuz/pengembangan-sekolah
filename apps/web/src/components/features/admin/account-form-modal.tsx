'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  MIN_PASSWORD_LENGTH,
  ROLE_LABELS,
  queryKeys,
  validateAccount,
  type AccountSummary,
  type CreateAccountInput,
  type FieldErrors,
  type UserRole,
} from '@sekolah/shared';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { CheckboxList } from '@/components/ui/checkbox-list';
import { SelectField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';

interface AccountFormModalProps {
  role: UserRole;
  open: boolean;
  account: AccountSummary | null;
  onClose: () => void;
}

const IDENTITY_LABEL: Partial<Record<UserRole, string>> = { student: 'NIS', teacher: 'NIP' };

const emptyForm = (role: UserRole): CreateAccountInput => ({
  email: '',
  password: '',
  fullName: '',
  role,
  identityNumber: '',
  classId: '',
  phone: '',
});

/** Form tambah/ubah akun. Relasi tambahan: mapel (guru) atau anak (orang tua). */
export function AccountFormModal({ role, open, account, onClose }: AccountFormModalProps) {
  const queries = useSchoolQueries();
  const isEdit = account !== null;
  const [form, setForm] = useState<CreateAccountInput>(emptyForm(role));
  const [relations, setRelations] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors<CreateAccountInput>>({});

  const classes = useQuery({ ...queries.classes(), enabled: role === 'student' });
  const subjects = useQuery({ ...queries.subjects(), enabled: role === 'teacher' });
  const teacherSubjects = useQuery({ ...queries.teacherSubjects(), enabled: role === 'teacher' });
  const students = useQuery({ ...queries.accounts('student'), enabled: role === 'parent' });
  const parentLinks = useQuery({ ...queries.parentLinks(), enabled: role === 'parent' });

  // Isi form saat modal dibuka (tambah = kosong, ubah = data akun).
  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (!account) {
      setForm(emptyForm(role));
      setRelations([]);
      return;
    }
    setForm({
      ...emptyForm(role),
      email: account.email ?? '',
      fullName: account.full_name,
      identityNumber: account.identity_number ?? '',
      classId: account.class_id ?? '',
      phone: account.phone ?? '',
    });
    if (role === 'teacher') {
      setRelations((teacherSubjects.data ?? []).filter((item) => item.teacher_id === account.id).map((item) => item.subject_id));
    }
    if (role === 'parent') {
      setRelations((parentLinks.data ?? []).filter((item) => item.parent_id === account.id).map((item) => item.student_id));
    }
  }, [open, account, role, teacherSubjects.data, parentLinks.data]);

  const save = useSchoolMutation<CreateAccountInput>({
    mutationFn: async (input) => {
      const api = getApi();
      let userId: string;
      if (account) {
        await api.admin.updateProfile(account.id, {
          fullName: input.fullName,
          identityNumber: input.identityNumber,
          classId: role === 'student' ? input.classId : undefined,
          phone: input.phone,
        });
        userId = account.id;
      } else {
        userId = await api.admin.createAccount(input);
      }
      if (role === 'teacher') await api.academic.setTeacherSubjects(userId, relations);
      if (role === 'parent') await api.admin.setChildren(userId, relations);
    },
    invalidate: [queryKeys.accounts.all, queryKeys.teacherSubjects(), queryKeys.parentLinks(), queryKeys.students.all],
    successMessage: isEdit ? 'Data akun diperbarui.' : `Akun ${ROLE_LABELS[role].toLowerCase()} berhasil dibuat.`,
    onSuccess: onClose,
  });

  const set = <K extends keyof CreateAccountInput>(key: K, value: CreateAccountInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateAccount(form, !isEdit);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  const identityLabel = IDENTITY_LABEL[role];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${isEdit ? 'Ubah' : 'Tambah'} ${ROLE_LABELS[role]}`}
      description={isEdit ? 'Email tidak dapat diubah. Gunakan reset sandi bila lupa sandi.' : 'Akun login langsung aktif.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="account-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="account-form" onSubmit={submit} className="space-y-4" noValidate>
        <TextField label="Nama lengkap" required value={form.fullName} onChange={(e) => set('fullName', e.target.value)} error={errors.fullName} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Email login"
            type="email"
            required={!isEdit}
            disabled={isEdit}
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            error={errors.email}
          />
          {!isEdit && (
            <TextField
              label="Kata sandi awal"
              type="text"
              required
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              error={errors.password}
              hint={`Minimal ${MIN_PASSWORD_LENGTH} karakter, berikan ke pengguna.`}
            />
          )}
          {identityLabel && (
            <TextField label={identityLabel} value={form.identityNumber} onChange={(e) => set('identityNumber', e.target.value)} />
          )}
          <TextField label="Nomor telepon" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} />
          {role === 'student' && (
            <SelectField
              label="Kelas"
              required
              placeholder="Pilih kelas"
              value={form.classId ?? ''}
              onChange={(e) => set('classId', e.target.value)}
              options={(classes.data ?? []).map((item) => ({ value: item.id, label: `${item.name} (${item.academic_year})` }))}
              error={errors.classId}
            />
          )}
        </div>

        {role === 'teacher' && (
          <CheckboxList
            label="Mata pelajaran yang diampu"
            value={relations}
            onChange={setRelations}
            options={(subjects.data ?? []).map((item) => ({ value: item.id, label: item.name, hint: item.code }))}
          />
        )}
        {role === 'parent' && (
          <CheckboxList
            label="Anak (siswa)"
            value={relations}
            onChange={setRelations}
            emptyText="Belum ada data siswa"
            options={(students.data ?? []).map((item) => ({
              value: item.id,
              label: item.full_name,
              hint: [item.class?.name, item.identity_number].filter(Boolean).join(' · '),
            }))}
          />
        )}
      </form>
    </Modal>
  );
}
