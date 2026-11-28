'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CircleDashed } from 'lucide-react';
import { queryKeys, type AcademicPeriod, type ReportCardInput } from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, SkeletonList } from '@/components/ui/feedback';
import { TextAreaField } from '@/components/ui/form-field';
import { ClassPicker } from '@/components/features/shared/class-picker';
import { PeriodPicker } from '@/components/features/grades/period-picker';
import { ReportCardView } from './report-card-view';

/** Wali kelas / admin: pratinjau rapor tiap siswa, tulis catatan, lalu terbitkan. */
export function ReportManager() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const activePeriod = useAcademicPeriod();
  const [period, setPeriod] = useState<AcademicPeriod | null>(null);
  const [classId, setClassId] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const currentPeriod = period ?? activePeriod;

  const students = useQuery(queries.students(classId));
  const studentIds = (students.data ?? []).map((student) => student.id);
  const reportCards = useQuery(queries.reportCards(studentIds, currentPeriod));
  const selected = (students.data ?? []).find((student) => student.id === studentId) ?? null;
  const selectedCard = (reportCards.data ?? []).find((card) => card.student_id === studentId) ?? null;

  useEffect(() => setStudentId(null), [classId]);
  useEffect(() => setNote(selectedCard?.homeroom_note ?? ''), [selectedCard?.id, selectedCard?.homeroom_note, studentId]);

  const save = useSchoolMutation<ReportCardInput>({
    mutationFn: (input) => getApi().school.saveReportCard(input, profile.id),
    invalidate: [queryKeys.reportCards.all],
    successMessage: 'Rapor disimpan.',
  });

  const submit = (publish: boolean) =>
    selected &&
    save.mutate({ studentId: selected.id, academicYear: currentPeriod.academicYear, semester: currentPeriod.semester, homeroomNote: note, publish });

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-3">
          <ClassPicker value={classId} onChange={setClassId} />
          <PeriodPicker value={currentPeriod} onChange={setPeriod} />
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card className="h-fit">
          <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
            Siswa ({(reportCards.data ?? []).filter((card) => card.published_at).length}/{studentIds.length} terbit)
          </div>
          {students.isPending ? (
            <div className="p-4">
              <SkeletonList rows={3} />
            </div>
          ) : studentIds.length === 0 ? (
            <EmptyState title="Belum ada siswa" />
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto p-2">
              {(students.data ?? []).map((student) => {
                const published = (reportCards.data ?? []).some((card) => card.student_id === student.id && card.published_at);
                return (
                  <li key={student.id}>
                    <button
                      type="button"
                      onClick={() => setStudentId(student.id)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm',
                        student.id === studentId ? 'bg-primary-50 text-primary-700' : 'hover:bg-slate-50',
                      )}
                    >
                      {published ? <CheckCircle2 className="size-4 text-green-600" /> : <CircleDashed className="size-4 text-slate-300" />}
                      <span className="flex-1 truncate">{student.full_name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {selected ? (
          <div className="space-y-4">
            <Card className="print:hidden">
              <CardBody className="space-y-3">
                <TextAreaField
                  label="Catatan wali kelas"
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Perkembangan, sikap, dan saran untuk siswa..."
                />
                <div className="flex flex-wrap justify-end gap-2">
                  {selectedCard?.published_at && (
                    <Button variant="ghost" onClick={() => submit(false)} loading={save.isPending}>
                      Batalkan terbit
                    </Button>
                  )}
                  <Button variant="secondary" onClick={() => submit(Boolean(selectedCard?.published_at))} loading={save.isPending}>
                    Simpan catatan
                  </Button>
                  {!selectedCard?.published_at && (
                    <Button onClick={() => submit(true)} loading={save.isPending}>
                      Terbitkan rapor
                    </Button>
                  )}
                </div>
              </CardBody>
            </Card>
            <ReportCardView student={selected} period={currentPeriod} reportCard={selectedCard} />
          </div>
        ) : (
          <Card>
            <CardBody>
              <EmptyState title="Pilih siswa" description="Pilih siswa di daftar untuk melihat dan menerbitkan rapornya." />
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
}
