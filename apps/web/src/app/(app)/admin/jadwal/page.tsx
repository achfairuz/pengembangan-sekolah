'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import {
  DAY_LABELS,
  SCHOOL_DAY_OPTIONS,
  formatTimeRange,
  queryKeys,
  sortByTime,
  validateSchedule,
  type FieldErrors,
  type ScheduleInput,
  type ScheduleWithRelations,
} from '@sekolah/shared';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RowActions } from '@/components/ui/data-table';
import { EmptyState, SkeletonList } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { ClassPicker } from '@/components/features/shared/class-picker';

interface ScheduleFormModalProps {
  open: boolean;
  item: ScheduleWithRelations | null;
  classId: string;
  onClose: () => void;
}

function ScheduleFormModal({ open, item, classId, onClose }: ScheduleFormModalProps) {
  const queries = useSchoolQueries();
  const subjects = useQuery(queries.subjects());
  const teachers = useQuery(queries.accounts('teacher'));
  const teacherSubjects = useQuery(queries.teacherSubjects());
  const [form, setForm] = useState<ScheduleInput>({ classId, subjectId: '', teacherId: '', dayOfWeek: 1, startTime: '07:00', endTime: '08:30', room: '' });
  const [errors, setErrors] = useState<FieldErrors<ScheduleInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      item
        ? {
            classId: item.class_id,
            subjectId: item.subject_id,
            teacherId: item.teacher_id ?? '',
            dayOfWeek: item.day_of_week,
            startTime: item.start_time.slice(0, 5),
            endTime: item.end_time.slice(0, 5),
            room: item.room ?? '',
          }
        : { classId, subjectId: '', teacherId: '', dayOfWeek: 1, startTime: '07:00', endTime: '08:30', room: '' },
    );
  }, [open, item, classId]);

  // Guru yang mengampu mapel terpilih ditampilkan lebih dulu.
  const teacherOptions = useMemo(() => {
    const qualified = new Set((teacherSubjects.data ?? []).filter((row) => row.subject_id === form.subjectId).map((row) => row.teacher_id));
    return [...(teachers.data ?? [])]
      .sort((a, b) => Number(qualified.has(b.id)) - Number(qualified.has(a.id)))
      .map((teacher) => ({ value: teacher.id, label: qualified.has(teacher.id) ? `${teacher.full_name} (pengampu)` : teacher.full_name }));
  }, [teachers.data, teacherSubjects.data, form.subjectId]);

  const save = useSchoolMutation<ScheduleInput>({
    mutationFn: (input) => (item ? getApi().academic.updateSchedule(item.id, input) : getApi().academic.createSchedule(input)),
    invalidate: [queryKeys.schedules.all],
    successMessage: 'Jadwal disimpan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateSchedule(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Jadwal' : 'Tambah Jadwal'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="schedule-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="schedule-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <SelectField
          label="Mata pelajaran"
          required
          placeholder="Pilih mapel"
          value={form.subjectId}
          onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
          options={(subjects.data ?? []).map((subject) => ({ value: subject.id, label: subject.name }))}
          error={errors.subjectId}
        />
        <SelectField
          label="Guru"
          placeholder="Belum ditentukan"
          value={form.teacherId ?? ''}
          onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
          options={teacherOptions}
        />
        <SelectField label="Hari" value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: Number(e.target.value) })} options={SCHOOL_DAY_OPTIONS} />
        <TextField label="Ruang" placeholder="Ruang 101" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
        <TextField label="Jam mulai" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} error={errors.startTime} />
        <TextField label="Jam selesai" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} error={errors.endTime} />
      </form>
    </Modal>
  );
}

export default function AdminSchedulesPage() {
  const queries = useSchoolQueries();
  const [classId, setClassId] = useState<string | null>(null);
  const schedules = useQuery(queries.schedules({ classId }, Boolean(classId)));
  const modal = useCrudModal<ScheduleWithRelations>();

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().academic.removeSchedule(id),
    invalidate: [queryKeys.schedules.all],
    successMessage: 'Jadwal dihapus.',
  });

  const days = SCHOOL_DAY_OPTIONS.map((day) => ({
    ...day,
    items: sortByTime((schedules.data ?? []).filter((item) => item.day_of_week === day.value)),
  }));

  return (
    <RequirePermission>
      <PageHeader
        title="Kelola Jadwal"
        description="Susun jadwal pelajaran mingguan per kelas."
        action={
          <Button icon={<Plus className="size-4" />} onClick={modal.openCreate} disabled={!classId}>
            Tambah Jadwal
          </Button>
        }
      />
      <div className="mb-4">
        <ClassPicker value={classId} onChange={setClassId} />
      </div>

      {schedules.isPending ? (
        <SkeletonList rows={4} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {days.map((day) => (
            <Card key={day.value}>
              <div className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">
                {DAY_LABELS[day.value]} <span className="text-sm font-normal text-slate-400">({day.items.length} sesi)</span>
              </div>
              {day.items.length === 0 ? (
                <EmptyState title="Belum ada jadwal" />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {day.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="w-24 shrink-0 text-xs font-semibold text-primary-700">{formatTimeRange(item.start_time, item.end_time)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{item.subject?.name}</p>
                        <p className="truncate text-xs text-slate-500">{[item.teacher?.full_name ?? 'Guru belum diatur', item.room].filter(Boolean).join(' · ')}</p>
                      </div>
                      <RowActions
                        label={item.subject?.name ?? 'jadwal'}
                        onEdit={() => modal.openEdit(item)}
                        onDelete={() => confirmAction('Hapus sesi jadwal ini?') && remove.mutate(item.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}

      {classId && <ScheduleFormModal open={modal.open} item={modal.editing} classId={classId} onClose={modal.close} />}
    </RequirePermission>
  );
}
