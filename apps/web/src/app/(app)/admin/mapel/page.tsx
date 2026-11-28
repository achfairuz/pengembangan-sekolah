'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import {
  queryKeys,
  validateAssessmentType,
  validateSubject,
  type AssessmentType,
  type AssessmentTypeInput,
  type FieldErrors,
  type Subject,
  type SubjectInput,
} from '@sekolah/shared';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { DataTable, RowActions } from '@/components/ui/data-table';
import { TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';
import { RequirePermission } from '@/components/features/shared/admin-only';

// ---------- Mapel ----------
function SubjectFormModal({ open, item, categories, onClose }: { open: boolean; item: Subject | null; categories: string[]; onClose: () => void }) {
  const [form, setForm] = useState<SubjectInput>({ code: '', name: '', category: '', kkm: 75 });
  const [errors, setErrors] = useState<FieldErrors<SubjectInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(item ? { code: item.code, name: item.name, category: item.category, kkm: item.kkm } : { code: '', name: '', category: categories[0] ?? '', kkm: 75 });
  }, [open, item, categories]);

  const save = useSchoolMutation<SubjectInput>({
    mutationFn: (input) => (item ? getApi().academic.updateSubject(item.id, input) : getApi().academic.createSubject(input)),
    invalidate: [queryKeys.subjects()],
    successMessage: item ? 'Mapel diperbarui.' : 'Mapel ditambahkan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateSubject(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Mata Pelajaran' : 'Tambah Mata Pelajaran'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="subject-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="subject-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Kode" required placeholder="MTK" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} error={errors.code} />
        <TextField label="KKM" type="number" min={0} max={100} value={form.kkm} onChange={(e) => setForm({ ...form, kkm: Number(e.target.value) })} error={errors.kkm} />
        <div className="sm:col-span-2">
          <TextField label="Nama mata pelajaran" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        </div>
        <div className="sm:col-span-2">
          <TextField
            label="Kelompok"
            required
            list="subject-categories"
            placeholder="Umum / Peminatan MIPA / Muatan Lokal"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            error={errors.category}
          />
          <datalist id="subject-categories">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </div>
      </form>
    </Modal>
  );
}

// ---------- Jenis penilaian ----------
function AssessmentFormModal({ open, item, nextOrder, onClose }: { open: boolean; item: AssessmentType | null; nextOrder: number; onClose: () => void }) {
  const [form, setForm] = useState<AssessmentTypeInput>({ code: '', name: '', weight: 10, sortOrder: nextOrder });
  const [errors, setErrors] = useState<FieldErrors<AssessmentTypeInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(item ? { code: item.code, name: item.name, weight: Number(item.weight), sortOrder: item.sort_order } : { code: '', name: '', weight: 10, sortOrder: nextOrder });
  }, [open, item, nextOrder]);

  const save = useSchoolMutation<AssessmentTypeInput>({
    mutationFn: (input) => (item ? getApi().academic.updateAssessmentType(item.id, input) : getApi().academic.createAssessmentType(input)),
    invalidate: [queryKeys.assessmentTypes()],
    successMessage: 'Jenis penilaian disimpan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateAssessmentType(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Jenis Penilaian' : 'Tambah Jenis Penilaian'}
      description="Bobot dipakai untuk menghitung nilai akhir rapor."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="assessment-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="assessment-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Kode" required placeholder="UH" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} error={errors.code} />
        <TextField label="Nama" required placeholder="Ulangan Harian" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        <TextField label="Bobot" type="number" min={0} step="0.5" value={form.weight} onChange={(e) => setForm({ ...form, weight: Number(e.target.value) })} error={errors.weight} />
        <TextField label="Urutan" type="number" min={0} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
      </form>
    </Modal>
  );
}

export default function AdminSubjectsPage() {
  const queries = useSchoolQueries();
  const subjects = useQuery(queries.subjects());
  const assessmentTypes = useQuery(queries.assessmentTypes());
  const predicates = useQuery(queries.gradePredicates());
  const subjectModal = useCrudModal<Subject>();
  const assessmentModal = useCrudModal<AssessmentType>();

  const removeSubject = useSchoolMutation<string>({
    mutationFn: (id) => getApi().academic.removeSubject(id),
    invalidate: [queryKeys.subjects()],
    successMessage: 'Mapel dihapus.',
  });
  const removeAssessment = useSchoolMutation<string>({
    mutationFn: (id) => getApi().academic.removeAssessmentType(id),
    invalidate: [queryKeys.assessmentTypes()],
    successMessage: 'Jenis penilaian dihapus.',
  });

  const categories = Array.from(new Set((subjects.data ?? []).map((subject) => subject.category)));
  const totalWeight = (assessmentTypes.data ?? []).reduce((sum, type) => sum + Number(type.weight), 0);

  return (
    <RequirePermission>
      <PageHeader
        title="Mapel & Penilaian"
        description="Mata pelajaran, KKM, jenis penilaian beserta bobotnya, dan skala predikat."
        action={
          <Button icon={<Plus className="size-4" />} onClick={subjectModal.openCreate}>
            Tambah Mapel
          </Button>
        }
      />

      <div className="space-y-6">
        <AsyncContent query={subjects}>
          {(rows) => (
            <DataTable
              rows={rows}
              rowKey={(row) => row.id}
              searchText={(row) => `${row.code} ${row.name} ${row.category}`}
              searchPlaceholder="Cari mapel..."
              columns={[
                { header: 'Kode', cell: (row) => <Badge tone="primary">{row.code}</Badge> },
                { header: 'Mata pelajaran', cell: (row) => <span className="font-medium text-slate-900">{row.name}</span> },
                { header: 'Kelompok', cell: (row) => row.category },
                { header: 'KKM', cell: (row) => row.kkm },
              ]}
              actions={(row) => (
                <RowActions
                  label={row.name}
                  onEdit={() => subjectModal.openEdit(row)}
                  onDelete={() => {
                    if (confirmAction(`Hapus mapel ${row.name}? Jadwal, tugas, dan nilai mapel ini ikut terhapus.`)) removeSubject.mutate(row.id);
                  }}
                />
              )}
            />
          )}
        </AsyncContent>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader
                title="Jenis Penilaian"
                description={`Kuis, ulangan harian, ulangan semester, dll. Total bobot: ${totalWeight}`}
                action={
                  <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={assessmentModal.openCreate}>
                    Tambah
                  </Button>
                }
              />
              <AsyncContent query={assessmentTypes}>
                {(types) => (
                  <ul className="divide-y divide-slate-100">
                    {types.map((type) => (
                      <li key={type.id} className="flex items-center gap-3 px-5 py-3">
                        <Badge tone="info">{type.code}</Badge>
                        <span className="flex-1 text-sm font-medium text-slate-900">{type.name}</span>
                        <span className="text-sm text-slate-500">
                          Bobot {Number(type.weight)} ({totalWeight ? Math.round((Number(type.weight) / totalWeight) * 100) : 0}%)
                        </span>
                        <RowActions
                          label={type.name}
                          onEdit={() => assessmentModal.openEdit(type)}
                          onDelete={() => {
                            if (confirmAction(`Hapus jenis penilaian ${type.name}? Tidak bisa dihapus bila sudah ada nilai.`)) removeAssessment.mutate(type.id);
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </AsyncContent>
            </Card>
          </div>
          <Card className="h-fit">
            <CardHeader title="Skala Predikat" description="Dipakai di KHS & rapor." />
            <CardBody>
              <AsyncContent query={predicates}>
                {(items) => (
                  <ul className="space-y-2 text-sm">
                    {items.map((predicate) => (
                      <li key={predicate.letter} className="flex items-center gap-3">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-primary-50 font-bold text-primary-700">{predicate.letter}</span>
                        <span className="flex-1 text-slate-700">{predicate.description}</span>
                        <span className="text-slate-500">≥ {Number(predicate.min_score)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </AsyncContent>
            </CardBody>
          </Card>
        </div>
      </div>

      <SubjectFormModal open={subjectModal.open} item={subjectModal.editing} categories={categories} onClose={subjectModal.close} />
      <AssessmentFormModal
        open={assessmentModal.open}
        item={assessmentModal.editing}
        nextOrder={(assessmentTypes.data?.length ?? 0) + 1}
        onClose={assessmentModal.close}
      />
    </RequirePermission>
  );
}
