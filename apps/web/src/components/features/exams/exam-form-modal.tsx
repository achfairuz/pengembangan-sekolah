'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ASSESSMENT_KIND_LABELS,
  can,
  queryKeys,
  validateOnlineAssessment,
  type AssessmentKind,
  type FieldErrors,
  type OnlineAssessment,
  type OnlineAssessmentInput,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { EXAM_ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';

/** ISO -> nilai input datetime-local (waktu lokal). */
const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : '');

interface FormState extends Omit<OnlineAssessmentInput, 'startAt' | 'endAt' | 'questionsPerAttempt'> {
  startLocal: string;
  endLocal: string;
  questionsPerAttemptText: string;
}

function toFormState(item: OnlineAssessment | null, defaults: { academicYear: string; semester: number; authorId: string }): FormState {
  if (item) {
    return {
      kind: item.kind,
      status: item.status,
      title: item.title,
      instructions: item.instructions ?? '',
      classId: item.class_id,
      subjectId: item.subject_id,
      authorId: item.author_id ?? '',
      assessmentTypeId: item.assessment_type_id ?? '',
      academicYear: item.academic_year,
      semester: item.semester,
      startLocal: toLocalInput(item.start_at),
      endLocal: toLocalInput(item.end_at),
      durationMinutes: item.duration_minutes,
      questionsPerAttemptText: item.questions_per_attempt ? String(item.questions_per_attempt) : '',
      shuffleQuestions: item.shuffle_questions,
      shuffleOptions: item.shuffle_options,
      maxViolations: item.max_violations,
      showScore: item.show_score,
    };
  }
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    kind: 'quiz',
    status: 'draft',
    title: '',
    instructions: 'Kerjakan secara mandiri. Selama ujian, jangan keluar dari halaman/aplikasi.',
    classId: '',
    subjectId: '',
    authorId: defaults.authorId,
    assessmentTypeId: '',
    academicYear: defaults.academicYear,
    semester: defaults.semester,
    startLocal: toLocalInput(start.toISOString()),
    endLocal: toLocalInput(end.toISOString()),
    durationMinutes: 30,
    questionsPerAttemptText: '',
    shuffleQuestions: true,
    shuffleOptions: true,
    maxViolations: 3,
    showScore: true,
  };
}

function toInput(form: FormState): OnlineAssessmentInput {
  const { startLocal, endLocal, questionsPerAttemptText, ...rest } = form;
  return {
    ...rest,
    startAt: fromLocalInput(startLocal),
    endAt: fromLocalInput(endLocal),
    questionsPerAttempt: questionsPerAttemptText.trim() ? Number(questionsPerAttemptText) : null,
  };
}

/** Jenis penilaian default sesuai jenis kuis/ujian: Kuis → KUIS, UH → UH, Ujian → PTS. */
function defaultTypeIdFor(types: readonly { id: string; code: string }[], kind: AssessmentKind): string {
  const code = kind === 'quiz' ? 'KUIS' : kind === 'daily_test' ? 'UH' : 'PTS';
  return types.find((type) => type.code === code)?.id ?? '';
}

interface ExamFormModalProps {
  open: boolean;
  item: OnlineAssessment | null;
  onClose: () => void;
}

/** Tambah / ubah pengaturan kuis, ulangan, atau ujian. */
export function ExamFormModal({ open, item, onClose }: ExamFormModalProps) {
  const router = useRouter();
  const profile = useProfile();
  const queries = useSchoolQueries();
  const period = useAcademicPeriod();
  const isAdmin = can(profile.role, 'exam:official');
  const [form, setForm] = useState<FormState>(() => toFormState(null, { ...period, authorId: profile.id }));
  const [errors, setErrors] = useState<FieldErrors<OnlineAssessmentInput>>({});

  const classes = useQuery(queries.classes());
  const subjects = useQuery(queries.subjects());
  const assessmentTypes = useQuery(queries.assessmentTypes());
  const teachers = useQuery({ ...queries.accounts('teacher'), enabled: isAdmin });

  const { academicYear, semester } = period;
  const types = assessmentTypes.data;
  /** true setelah pengguna memilih sendiri, agar pilihannya (termasuk "Tidak dikirim") tidak ditimpa. */
  const [typeTouched, setTypeTouched] = useState(false);

  // Reset form hanya saat modal dibuka (atau item berganti) — dependency berupa nilai primitif.
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setTypeTouched(false);
    setForm(toFormState(item, { academicYear, semester, authorId: profile.id }));
  }, [open, item, academicYear, semester, profile.id]);

  // Form baru: isi default sekali setelah daftar jenis penilaian termuat.
  useEffect(() => {
    if (!open || item || typeTouched || !types) return;
    setForm((current) => {
      const next = defaultTypeIdFor(types, current.kind);
      return current.assessmentTypeId === next ? current : { ...current, assessmentTypeId: next };
    });
  }, [open, item, typeTouched, types]);

  const kinds: AssessmentKind[] = isAdmin ? ['quiz', 'daily_test', 'exam'] : ['quiz', 'daily_test'];
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((current) => ({ ...current, [key]: value }));

  const save = useSchoolMutation<OnlineAssessmentInput>({
    mutationFn: async (input) => {
      const api = getApi();
      if (item) {
        await api.exams.updateAssessment(item.id, input);
        return item.id;
      }
      const id = await api.exams.createAssessment(input, profile.id);
      router.push(EXAM_ROUTES.detail(id));
      return id;
    },
    invalidate: [queryKeys.exams.all],
    successMessage: item ? 'Pengaturan disimpan.' : 'Berhasil dibuat. Lanjutkan dengan menambahkan soal.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = toInput(form);
    if (!isAdmin) input.authorId = item?.author_id ?? profile.id;
    const validation = validateOnlineAssessment(input);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(input);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Pengaturan Ujian' : 'Buat Kuis / Ujian'}
      description="Siswa hanya bisa mengerjakan di antara waktu mulai dan selesai."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="exam-form" loading={save.isPending}>
            {item ? 'Simpan' : 'Buat & Tambah Soal'}
          </Button>
        </>
      }
    >
      <form id="exam-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-slate-700">Jenis</p>
          <ChipGroup
            label="Jenis"
            value={form.kind}
            onChange={(kind) =>
              setForm((current) => ({
                ...current,
                kind,
                assessmentTypeId: item || typeTouched || !types ? current.assessmentTypeId : defaultTypeIdFor(types, kind),
              }))
            }
            options={kinds.map((kind) => ({ value: kind, label: ASSESSMENT_KIND_LABELS[kind] }))}
          />
          {!isAdmin && <p className="text-xs text-slate-500">Ujian (PTS/PAS) dijadwalkan oleh admin; guru menyusun soalnya.</p>}
        </div>

        <TextField label="Judul" required value={form.title} onChange={(e) => set('title', e.target.value)} error={errors.title} placeholder="Contoh: Kuis Bab 3 Trigonometri" />

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Kelas"
            required
            placeholder="Pilih kelas"
            value={form.classId}
            onChange={(e) => set('classId', e.target.value)}
            options={(classes.data ?? []).map((row) => ({ value: row.id, label: row.name }))}
            error={errors.classId}
          />
          <SelectField
            label="Mata pelajaran"
            required
            placeholder="Pilih mapel"
            value={form.subjectId}
            onChange={(e) => set('subjectId', e.target.value)}
            options={(subjects.data ?? []).map((row) => ({ value: row.id, label: row.name }))}
            error={errors.subjectId}
          />
          {isAdmin && (
            <SelectField
              label="Guru penyusun soal"
              required={form.kind === 'exam'}
              placeholder="Pilih guru"
              value={form.authorId ?? ''}
              onChange={(e) => set('authorId', e.target.value)}
              options={(teachers.data ?? []).map((row) => ({ value: row.id, label: row.full_name }))}
              error={errors.authorId}
            />
          )}
          <SelectField
            label="Masuk ke nilai sebagai"
            placeholder="Tidak dikirim ke nilai"
            value={form.assessmentTypeId ?? ''}
            onChange={(e) => {
              setTypeTouched(true);
              set('assessmentTypeId', e.target.value);
            }}
            options={(assessmentTypes.data ?? []).map((row) => ({ value: row.id, label: row.name }))}
          />
          <TextField label="Mulai" type="datetime-local" value={form.startLocal} onChange={(e) => set('startLocal', e.target.value)} error={errors.startAt} />
          <TextField label="Selesai" type="datetime-local" value={form.endLocal} onChange={(e) => set('endLocal', e.target.value)} error={errors.endAt} />
          <TextField
            label="Durasi (menit)"
            type="number"
            min={1}
            value={form.durationMinutes}
            onChange={(e) => set('durationMinutes', Number(e.target.value))}
            error={errors.durationMinutes}
            hint="Dihitung sejak siswa menekan Mulai."
          />
          <TextField
            label="Jumlah soal per siswa"
            type="number"
            min={1}
            value={form.questionsPerAttemptText}
            onChange={(e) => set('questionsPerAttemptText', e.target.value)}
            error={errors.questionsPerAttempt}
            hint="Kosongkan = semua soal. Isi untuk mengambil acak dari bank soal."
          />
          <TextField
            label="Batas pelanggaran"
            type="number"
            min={1}
            max={20}
            value={form.maxViolations}
            onChange={(e) => set('maxViolations', Number(e.target.value))}
            error={errors.maxViolations}
            hint="Keluar aplikasi/tab sebanyak ini = otomatis dikumpulkan."
          />
        </div>

        <TextAreaField label="Petunjuk untuk siswa" rows={3} value={form.instructions} onChange={(e) => set('instructions', e.target.value)} />

        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-medium text-slate-700">Pengaturan</legend>
          {(
            [
              ['shuffleQuestions', 'Acak urutan soal per siswa'],
              ['shuffleOptions', 'Acak urutan pilihan jawaban'],
              ['showScore', 'Tampilkan nilai setelah dikumpulkan'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} className="size-4 rounded border-slate-300 text-primary-700" />
              {label}
            </label>
          ))}
        </fieldset>
      </form>
    </Modal>
  );
}
