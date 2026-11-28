'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RotateCcw, Send } from 'lucide-react';
import {
  average,
  formatDateTime,
  queryKeys,
  type ExamAttemptWithStudent,
  type OnlineAssessmentWithRelations,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { confirmAction } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { useToast } from '@/providers/toast-provider';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { StatCard } from '@/components/ui/stat-card';
import { AttemptReviewModal } from './attempt-review-modal';

export function ResultsPanel({ exam }: { exam: OnlineAssessmentWithRelations }) {
  const profile = useProfile();
  const toast = useToast();
  const queries = useSchoolQueries();
  const attempts = useQuery(queries.examAttempts(exam.id));
  const students = useQuery(queries.students(exam.class_id));
  const [selected, setSelected] = useState<ExamAttemptWithStudent | null>(null);

  const reset = useSchoolMutation<string>({
    mutationFn: (id) => getApi().exams.resetAttempt(id),
    invalidate: [queryKeys.exams.attempts(exam.id)],
    successMessage: 'Sesi direset. Siswa dapat mengerjakan ulang.',
  });

  const publish = useSchoolMutation<void>({
    mutationFn: async () => {
      const count = await getApi().exams.publishToGrades(exam, attempts.data ?? [], profile.id);
      toast.success(count > 0 ? `${count} nilai dikirim ke KHS & rapor.` : 'Belum ada nilai yang siap dikirim.');
    },
    invalidate: [queryKeys.grades.all],
  });

  const rows = attempts.data ?? [];
  const submitted = rows.filter((row) => row.status === 'submitted');
  const pendingReview = submitted.filter((row) => row.needs_review).length;
  const totalStudents = students.data?.length ?? 0;
  const notStarted = Math.max(0, totalStudents - rows.length);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Sudah mengumpulkan" value={`${submitted.length}/${totalStudents || '-'}`} icon={<Send className="size-5" />} tone="success" />
        <StatCard label="Sedang mengerjakan" value={rows.length - submitted.length} icon={<Send className="size-5" />} tone="warning" />
        <StatCard label="Belum mulai" value={notStarted} icon={<Send className="size-5" />} tone="neutral" />
        <StatCard label="Rata-rata nilai" value={submitted.length ? average(submitted.map((row) => Number(row.score ?? 0))) : '-'} icon={<Send className="size-5" />} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {pendingReview > 0 && <Badge tone="warning">{pendingReview} siswa menunggu koreksi esai</Badge>}
        <Button
          className="ml-auto"
          size="sm"
          icon={<Send className="size-4" />}
          onClick={() => publish.mutate()}
          loading={publish.isPending}
          disabled={!exam.assessment_type_id || submitted.length === 0}
          title={exam.assessment_type_id ? undefined : 'Atur "Masuk ke nilai sebagai" di pengaturan ujian'}
        >
          Kirim ke Nilai (KHS)
        </Button>
      </div>

      <AsyncContent query={attempts}>
        {(items) => (
          <DataTable
            rows={items}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.student?.full_name ?? ''} ${row.student?.identity_number ?? ''}`}
            searchPlaceholder="Cari siswa..."
            emptyTitle="Belum ada siswa yang mengerjakan"
            columns={[
              {
                header: 'Siswa',
                cell: (row) => (
                  <div>
                    <p className="font-medium text-slate-900">{row.student?.full_name ?? '-'}</p>
                    <p className="text-xs text-slate-500">NIS {row.student?.identity_number ?? '-'}</p>
                  </div>
                ),
              },
              {
                header: 'Status',
                cell: (row) =>
                  row.status === 'in_progress' ? (
                    <Badge tone="warning">Mengerjakan</Badge>
                  ) : row.needs_review ? (
                    <Badge tone="info">Perlu koreksi</Badge>
                  ) : (
                    <Badge tone="success">Selesai</Badge>
                  ),
              },
              { header: 'Nilai', cell: (row) => <span className="text-base font-bold text-slate-900">{row.score ?? '-'}</span> },
              {
                header: 'Pelanggaran',
                cell: (row) => <Badge tone={row.violations === 0 ? 'neutral' : row.violations >= exam.max_violations ? 'danger' : 'warning'}>{row.violations}x</Badge>,
              },
              { header: 'Dikumpulkan', className: 'hidden md:table-cell', cell: (row) => (row.submitted_at ? formatDateTime(row.submitted_at) : '-') },
            ]}
            actions={(row) => (
              <div className="inline-flex items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => setSelected(row)}>
                  {row.needs_review ? 'Koreksi' : 'Lihat'}
                </Button>
                <button
                  type="button"
                  title="Reset sesi (izinkan mengulang)"
                  aria-label={`Reset sesi ${row.student?.full_name ?? ''}`}
                  onClick={() => confirmAction(`Reset sesi ${row.student?.full_name}? Jawabannya akan dihapus dan siswa bisa mengerjakan ulang.`) && reset.mutate(row.id)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                >
                  <RotateCcw className="size-4" />
                </button>
              </div>
            )}
          />
        )}
      </AsyncContent>

      <AttemptReviewModal attempt={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
