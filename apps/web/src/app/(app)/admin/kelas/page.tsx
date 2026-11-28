'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import {
  queryKeys,
  validateClass,
  type ClassInput,
  type ClassWithHomeroom,
  type FieldErrors,
} from '@sekolah/shared';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, RowActions } from '@/components/ui/data-table';
import { SelectField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';
import { RequirePermission } from '@/components/features/shared/admin-only';

const GRADE_LEVELS = Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: `Kelas ${index + 1}` }));

function ClassFormModal({ open, item, onClose }: { open: boolean; item: ClassWithHomeroom | null; onClose: () => void }) {
  const queries = useSchoolQueries();
  const period = useAcademicPeriod();
  const teachers = useQuery(queries.accounts('teacher'));
  const [form, setForm] = useState<ClassInput>({ name: '', gradeLevel: 10, academicYear: '', homeroomTeacherId: '' });
  const [errors, setErrors] = useState<FieldErrors<ClassInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      item
        ? { name: item.name, gradeLevel: item.grade_level, academicYear: item.academic_year, homeroomTeacherId: item.homeroom_teacher_id ?? '' }
        : { name: '', gradeLevel: 10, academicYear: period.academicYear, homeroomTeacherId: '' },
    );
  }, [open, item, period.academicYear]);

  const save = useSchoolMutation<ClassInput>({
    mutationFn: (input) => (item ? getApi().academic.updateClass(item.id, input) : getApi().academic.createClass(input)),
    invalidate: [queryKeys.classes.all],
    successMessage: item ? 'Kelas diperbarui.' : 'Kelas ditambahkan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateClass(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Kelas' : 'Tambah Kelas'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="class-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="class-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Nama kelas" required placeholder="Contoh: X IPA 2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        <SelectField label="Tingkat" value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: Number(e.target.value) })} options={GRADE_LEVELS} error={errors.gradeLevel} />
        <TextField label="Tahun ajaran" required placeholder="2026/2027" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} error={errors.academicYear} />
        <SelectField
          label="Wali kelas"
          placeholder="Belum ditentukan"
          value={form.homeroomTeacherId ?? ''}
          onChange={(e) => setForm({ ...form, homeroomTeacherId: e.target.value })}
          options={(teachers.data ?? []).map((teacher) => ({ value: teacher.id, label: teacher.full_name }))}
        />
      </form>
    </Modal>
  );
}

export default function AdminClassesPage() {
  const queries = useSchoolQueries();
  const classes = useQuery(queries.classesDetailed());
  const students = useQuery(queries.accounts('student'));
  const modal = useCrudModal<ClassWithHomeroom>();

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().academic.removeClass(id),
    invalidate: [queryKeys.classes.all, queryKeys.accounts.all],
    successMessage: 'Kelas dihapus.',
  });

  const studentCount = (classId: string) => (students.data ?? []).filter((student) => student.class_id === classId).length;

  return (
    <RequirePermission>
      <PageHeader
        title="Data Kelas"
        description="Kelola rombongan belajar dan wali kelasnya."
        action={
          <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
            Tambah Kelas
          </Button>
        }
      />
      <AsyncContent query={classes}>
        {(rows) => (
          <DataTable
            rows={rows}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.name} ${row.homeroom_teacher?.full_name ?? ''}`}
            searchPlaceholder="Cari kelas atau wali kelas..."
            columns={[
              { header: 'Kelas', cell: (row) => <span className="font-medium text-slate-900">{row.name}</span> },
              { header: 'Tingkat', cell: (row) => row.grade_level },
              { header: 'Tahun ajaran', cell: (row) => row.academic_year },
              { header: 'Wali kelas', cell: (row) => row.homeroom_teacher?.full_name ?? <Badge tone="warning">Belum ada</Badge> },
              { header: 'Siswa', cell: (row) => `${studentCount(row.id)} siswa` },
            ]}
            actions={(row) => (
              <RowActions
                label={row.name}
                onEdit={() => modal.openEdit(row)}
                onDelete={() => {
                  if (confirmAction(`Hapus kelas ${row.name}? Jadwal, tugas, dan absensi kelas ini ikut terhapus; siswa menjadi tanpa kelas.`))
                    remove.mutate(row.id);
                }}
              />
            )}
          />
        )}
      </AsyncContent>
      <ClassFormModal open={modal.open} item={modal.editing} onClose={modal.close} />
    </RequirePermission>
  );
}
