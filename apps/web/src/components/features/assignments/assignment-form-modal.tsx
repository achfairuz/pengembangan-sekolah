'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys, validateAssignment, type AssignmentInput, type FieldErrors } from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';

interface FormState extends Omit<AssignmentInput, 'dueAt'> {
  /** Nilai mentah input datetime-local (waktu lokal). */
  dueLocal: string;
}

const EMPTY_FORM: FormState = { classId: '', subjectId: '', title: '', description: '', dueLocal: '' };

const toInput = ({ dueLocal, ...rest }: FormState): AssignmentInput => ({
  ...rest,
  dueAt: dueLocal ? new Date(dueLocal).toISOString() : '',
});

export function AssignmentFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const classes = useQuery(queries.classes());
  const subjects = useQuery(queries.subjects());
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors<AssignmentInput>>({});

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((current) => ({ ...current, [key]: value }));

  const close = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    onClose();
  };

  const create = useSchoolMutation<AssignmentInput>({
    mutationFn: (input) => getApi().assignments.create(input, profile.id),
    invalidate: [queryKeys.assignments.all],
    successMessage: 'Tugas berhasil dibuat.',
    onSuccess: close,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = toInput(form);
    const validation = validateAssignment(input);
    setErrors(validation.errors);
    if (validation.isValid) create.mutate(input);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Buat Tugas"
      description="Tugas akan muncul di akun siswa dan orang tua kelas terpilih."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Batal
          </Button>
          <Button type="submit" form="assignment-form" loading={create.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="assignment-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Kelas"
            required
            placeholder="Pilih kelas"
            value={form.classId}
            onChange={(event) => set('classId', event.target.value)}
            options={(classes.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
            error={errors.classId}
          />
          <SelectField
            label="Mata pelajaran"
            required
            placeholder="Pilih mapel"
            value={form.subjectId}
            onChange={(event) => set('subjectId', event.target.value)}
            options={(subjects.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
            error={errors.subjectId}
          />
        </div>
        <TextField
          label="Judul tugas"
          required
          value={form.title}
          onChange={(event) => set('title', event.target.value)}
          error={errors.title}
        />
        <TextAreaField
          label="Instruksi"
          value={form.description}
          onChange={(event) => set('description', event.target.value)}
          hint="Opsional. Jelaskan apa yang harus dikerjakan siswa."
        />
        <TextField
          label="Tenggat"
          type="datetime-local"
          required
          value={form.dueLocal}
          onChange={(event) => set('dueLocal', event.target.value)}
          error={errors.dueAt}
        />
      </form>
    </Modal>
  );
}
