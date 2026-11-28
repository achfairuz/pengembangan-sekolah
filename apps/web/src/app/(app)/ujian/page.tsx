'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Clock, NotebookPen, Plus } from 'lucide-react';
import {
  ASSESSMENT_KIND_LABELS,
  ASSESSMENT_STATUS_LABELS,
  ASSESSMENT_STATUS_TONES,
  EXAM_AVAILABILITY_META,
  can,
  formatDateTime,
  getExamAvailability,
  queryKeys,
  type OnlineAssessmentWithRelations,
} from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { EXAM_ROUTES } from '@/lib/routes';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { DataTable, RowActions } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page-header';
import { StudentSwitcher } from '@/components/features/dashboard/student-switcher';
import { ExamFormModal } from '@/components/features/exams/exam-form-modal';
import { StudentNotLinked } from '@/components/features/shared/student-not-linked';

/** Guru/admin: kelola kuis & ujian. */
function ExamManager() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const isAdmin = can(profile.role, 'exam:official');
  const [scope, setScope] = useState<'mine' | 'all'>(isAdmin ? 'all' : 'mine');
  const exams = useQuery(queries.exams(scope === 'mine' ? { teacherId: profile.id } : {}));
  const modal = useCrudModal<OnlineAssessmentWithRelations>();

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().exams.removeAssessment(id),
    invalidate: [queryKeys.exams.all],
    successMessage: 'Dihapus.',
  });

  const canManage = (row: OnlineAssessmentWithRelations) => isAdmin || row.created_by === profile.id;

  return (
    <>
      <PageHeader
        title="Kuis & Ujian"
        description="Susun soal, atur jadwal, dan pantau hasil pengerjaan siswa."
        action={
          <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
            {isAdmin ? 'Buat Kuis / Ujian' : 'Buat Kuis / Ulangan'}
          </Button>
        }
      />
      <div className="mb-4">
        <ChipGroup
          label="Filter"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'mine', label: 'Buatan / tugas saya' },
            { value: 'all', label: 'Semua' },
          ]}
        />
      </div>
      <AsyncContent query={exams}>
        {(rows) => (
          <DataTable
            rows={rows}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.title} ${row.class?.name ?? ''} ${row.subject?.name ?? ''}`}
            searchPlaceholder="Cari judul, kelas, mapel..."
            emptyTitle="Belum ada kuis atau ujian"
            columns={[
              {
                header: 'Judul',
                cell: (row) => (
                  <Link href={EXAM_ROUTES.detail(row.id)} className="group">
                    <span className="font-medium text-slate-900 group-hover:text-primary-700 group-hover:underline">{row.title}</span>
                    <span className="mt-0.5 flex gap-1.5">
                      <Badge tone={row.kind === 'exam' ? 'danger' : row.kind === 'daily_test' ? 'warning' : 'info'}>{ASSESSMENT_KIND_LABELS[row.kind]}</Badge>
                      <Badge tone={ASSESSMENT_STATUS_TONES[row.status]}>{ASSESSMENT_STATUS_LABELS[row.status]}</Badge>
                    </span>
                  </Link>
                ),
              },
              { header: 'Kelas · Mapel', cell: (row) => `${row.class?.name ?? '-'} · ${row.subject?.name ?? '-'}` },
              {
                header: 'Jadwal',
                className: 'hidden lg:table-cell',
                cell: (row) => (
                  <span className="text-xs text-slate-500">
                    {formatDateTime(row.start_at)}
                    <br />s.d. {formatDateTime(row.end_at)}
                  </span>
                ),
              },
              { header: 'Durasi', className: 'hidden md:table-cell', cell: (row) => `${row.duration_minutes} menit` },
              { header: 'Penyusun', className: 'hidden md:table-cell', cell: (row) => row.author?.full_name ?? '-' },
            ]}
            actions={(row) => (
              <RowActions
                label={row.title}
                onEdit={canManage(row) ? () => modal.openEdit(row) : undefined}
                onDelete={
                  canManage(row)
                    ? () => confirmAction(`Hapus "${row.title}" beserta semua soal dan hasil siswa?`) && remove.mutate(row.id)
                    : undefined
                }
              >
                <Link href={EXAM_ROUTES.detail(row.id)} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50">
                  Soal & Hasil
                </Link>
              </RowActions>
            )}
          />
        )}
      </AsyncContent>
      <ExamFormModal open={modal.open} item={modal.editing} onClose={modal.close} />
    </>
  );
}

/** Siswa / orang tua: daftar kuis & ujian kelas beserta status pengerjaan. */
function ExamListForLearner() {
  const profile = useProfile();
  const scope = useViewerScope();
  const queries = useSchoolQueries();
  const exams = useQuery(queries.exams({ classId: scope.classId }, Boolean(scope.classId)));
  const attempts = useQuery(queries.myAttempts(scope.studentId));
  const isStudent = profile.role === 'student';

  if (!scope.classId) return <StudentNotLinked />;

  return (
    <AsyncContent
      query={exams}
      isEmpty={isEmptyArray}
      empty={<EmptyState icon={<NotebookPen className="size-6" />} title="Belum ada kuis atau ujian" />}
    >
      {(rows) => (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((exam) => {
            const attempt = (attempts.data ?? []).find((item) => item.assessment_id === exam.id);
            const availability = getExamAvailability(exam, attempt);
            const meta = EXAM_AVAILABILITY_META[availability];
            const canTake = isStudent && (availability === 'open' || availability === 'in_progress');
            return (
              <article key={exam.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  <Badge tone={exam.kind === 'exam' ? 'danger' : exam.kind === 'daily_test' ? 'warning' : 'info'}>{ASSESSMENT_KIND_LABELS[exam.kind]}</Badge>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>
                <h3 className="font-semibold text-slate-900">{exam.title}</h3>
                <p className="text-sm text-slate-500">{exam.subject?.name}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="size-3.5" /> {formatDateTime(exam.start_at)} – {formatDateTime(exam.end_at)} · {exam.duration_minutes} menit
                </p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  {attempt?.status === 'submitted' && exam.show_score ? (
                    <p className="text-sm text-slate-600">
                      Nilai: <span className="text-lg font-bold text-slate-900">{attempt.needs_review ? 'Menunggu koreksi' : Number(attempt.score ?? 0)}</span>
                    </p>
                  ) : (
                    <span />
                  )}
                  {canTake && (
                    <Link
                      href={EXAM_ROUTES.take(exam.id)}
                      className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-800"
                    >
                      {availability === 'in_progress' ? 'Lanjutkan' : 'Kerjakan'}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AsyncContent>
  );
}

export default function ExamsPage() {
  const profile = useProfile();
  if (can(profile.role, 'exam:create')) return <ExamManager />;

  return (
    <>
      <PageHeader title="Kuis & Ujian" description="Kerjakan kuis dan ujian online sesuai jadwal." />
      <div className="mb-4">
        <StudentSwitcher />
      </div>
      <ExamListForLearner />
    </>
  );
}
