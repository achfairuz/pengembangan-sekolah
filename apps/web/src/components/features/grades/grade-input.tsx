'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  SEMESTER_OPTIONS,
  collectScoreEntries,
  queryKeys,
  type GradeBatchInput,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { useToast } from '@/providers/toast-provider';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, SkeletonList } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/form-field';
import { ClassPicker } from '@/components/features/shared/class-picker';

/** Input nilai satu mapel untuk seluruh siswa di kelas (guru / admin). */
export function GradeInput() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const toast = useToast();
  const [classId, setClassId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState('');
  const [selectedTypeId, setAssessmentTypeId] = useState('');
  const period = useAcademicPeriod();
  const [selectedSemester, setSemester] = useState<number | null>(null);
  const semester = selectedSemester ?? period.semester;
  const [description, setDescription] = useState('');
  const [scores, setScores] = useState<Record<string, string>>({});
  const [invalidIds, setInvalidIds] = useState<string[]>([]);

  const subjects = useQuery(queries.subjects());
  const assessmentTypes = useQuery(queries.assessmentTypes());
  const teacherSubjects = useQuery(queries.teacherSubjects());
  const students = useQuery(queries.students(classId));

  const assessmentTypeId = selectedTypeId || assessmentTypes.data?.[0]?.id || '';

  // Guru hanya melihat mapel yang diampunya (bila sudah diatur admin); admin melihat semua.
  const taughtIds = new Set((teacherSubjects.data ?? []).filter((row) => row.teacher_id === profile.id).map((row) => row.subject_id));
  const subjectOptions = (subjects.data ?? [])
    .filter((item) => profile.role !== 'teacher' || taughtIds.size === 0 || taughtIds.has(item.id))
    .map((item) => ({ value: item.id, label: item.name }));

  const changeClass = (id: string) => {
    setClassId(id);
    setScores({});
    setInvalidIds([]);
  };

  const save = useSchoolMutation<GradeBatchInput>({
    mutationFn: (input) => getApi().grades.createBatch(input, profile.id),
    invalidate: [queryKeys.grades.all],
    successMessage: 'Nilai berhasil disimpan.',
    onSuccess: () => setScores({}),
  });

  const handleSave = () => {
    if (!subjectId) return toast.error('Pilih mata pelajaran terlebih dahulu.');
    if (!assessmentTypeId) return toast.error('Jenis penilaian belum diatur admin.');
    const { entries, invalidStudentIds } = collectScoreEntries(scores);
    setInvalidIds(invalidStudentIds);
    if (invalidStudentIds.length > 0) return toast.error('Nilai harus berupa angka 0 - 100.');
    if (entries.length === 0) return toast.error('Isi minimal satu nilai siswa.');
    save.mutate({ subjectId, assessmentTypeId, semester, academicYear: period.academicYear, description, entries });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-slate-700">Kelas</p>
            <ClassPicker value={classId} onChange={changeClass} />
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            <SelectField
              label="Mata pelajaran"
              required
              placeholder="Pilih mapel"
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              options={subjectOptions}
            />
            <SelectField
              label="Jenis penilaian"
              value={assessmentTypeId}
              onChange={(event) => setAssessmentTypeId(event.target.value)}
              options={(assessmentTypes.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
            />
            <SelectField
              label="Semester"
              value={semester}
              onChange={(event) => setSemester(Number(event.target.value))}
              options={SEMESTER_OPTIONS}
            />
            <TextField
              label="Keterangan"
              placeholder="Contoh: Kuis Bab 2"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Nilai Siswa</h2>
          <p className="text-sm text-slate-500">Kosongkan jika siswa belum memiliki nilai. Rentang 0 - 100.</p>
        </div>
        {!classId || students.isPending ? (
          <div className="p-5">
            <SkeletonList rows={4} />
          </div>
        ) : (students.data ?? []).length === 0 ? (
          <EmptyState title="Belum ada siswa di kelas ini" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {(students.data ?? []).map((student, index) => (
              <li key={student.id} className="flex items-center gap-4 px-5 py-2.5">
                <span className="w-6 text-right text-sm text-slate-400">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{student.full_name}</p>
                  <p className="text-xs text-slate-500">NIS {student.identity_number ?? '-'}</p>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  aria-label={`Nilai ${student.full_name}`}
                  value={scores[student.id] ?? ''}
                  onChange={(event) => setScores((current) => ({ ...current, [student.id]: event.target.value }))}
                  className={cn(
                    'h-10 w-24 rounded-lg border px-3 text-right text-sm focus:outline-none focus:ring-2 focus:ring-primary-100',
                    invalidIds.includes(student.id) ? 'border-red-400' : 'border-slate-300 focus:border-primary-500',
                  )}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="flex justify-end border-t border-slate-100 px-5 py-4">
          <Button onClick={handleSave} loading={save.isPending} disabled={!classId}>
            Simpan Nilai
          </Button>
        </div>
      </Card>
    </div>
  );
}
