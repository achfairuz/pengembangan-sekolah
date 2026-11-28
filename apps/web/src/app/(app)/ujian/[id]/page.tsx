'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Eye, EyeOff, Settings } from 'lucide-react';
import {
  ASSESSMENT_KIND_LABELS,
  ASSESSMENT_STATUS_LABELS,
  ASSESSMENT_STATUS_TONES,
  can,
  formatDateTime,
  getErrorMessage,
  queryKeys,
  type AssessmentStatus,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { EXAM_ROUTES, ROUTES } from '@/lib/routes';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { ErrorState, SkeletonList } from '@/components/ui/feedback';
import { ExamFormModal } from '@/components/features/exams/exam-form-modal';
import { QuestionsPanel } from '@/components/features/exams/questions-panel';
import { ResultsPanel } from '@/components/features/exams/results-panel';

type Tab = 'questions' | 'results';

export default function ExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const profile = useProfile();
  const queries = useSchoolQueries();
  const exam = useQuery(queries.exam(id));
  const settings = useCrudModal<NonNullable<typeof exam.data>>();
  const [tab, setTab] = useState<Tab>('questions');
  const isStaff = can(profile.role, 'exam:create');

  // Siswa langsung diarahkan ke halaman mengerjakan.
  useEffect(() => {
    if (!isStaff) router.replace(EXAM_ROUTES.take(id));
  }, [isStaff, router, id]);

  const setStatus = useSchoolMutation<AssessmentStatus>({
    mutationFn: (status) => getApi().exams.setStatus(id, status),
    invalidate: [queryKeys.exams.all],
    successMessage: 'Status diperbarui.',
  });

  if (!isStaff || exam.isPending) return <SkeletonList rows={5} />;
  if (exam.isError) return <ErrorState message={getErrorMessage(exam.error)} onRetry={() => void exam.refetch()} />;

  const data = exam.data;
  const canManageSettings = can(profile.role, 'exam:official') || data.created_by === profile.id;

  return (
    <>
      <Link href={ROUTES.exams} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-primary-700">
        <ArrowLeft className="size-4" /> Kuis & Ujian
      </Link>

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div className="flex-1">
          <div className="mb-1 flex flex-wrap gap-1.5">
            <Badge tone={data.kind === 'exam' ? 'danger' : data.kind === 'daily_test' ? 'warning' : 'info'}>{ASSESSMENT_KIND_LABELS[data.kind]}</Badge>
            <Badge tone={ASSESSMENT_STATUS_TONES[data.status]}>{ASSESSMENT_STATUS_LABELS[data.status]}</Badge>
          </div>
          <h1 className="text-xl font-bold text-slate-900">{data.title}</h1>
          <p className="text-sm text-slate-500">
            {data.class?.name} · {data.subject?.name} · Penyusun: {data.author?.full_name ?? '-'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatDateTime(data.start_at)} – {formatDateTime(data.end_at)} · {data.duration_minutes} menit · maks. {data.max_violations} pelanggaran ·{' '}
            {data.shuffle_questions ? 'soal diacak' : 'soal berurutan'}
          </p>
        </div>
        {canManageSettings && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" icon={<Settings className="size-4" />} onClick={() => settings.openEdit(data)}>
              Pengaturan
            </Button>
            {data.status === 'published' ? (
              <Button variant="secondary" size="sm" icon={<EyeOff className="size-4" />} onClick={() => setStatus.mutate('draft')} loading={setStatus.isPending}>
                Jadikan draft
              </Button>
            ) : (
              <Button size="sm" icon={<Eye className="size-4" />} onClick={() => setStatus.mutate('published')} loading={setStatus.isPending}>
                Terbitkan ke siswa
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="mb-4">
        <ChipGroup
          label="Bagian"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'questions', label: 'Soal & Kunci Jawaban' },
            { value: 'results', label: 'Hasil Siswa' },
          ]}
        />
      </div>

      {tab === 'questions' ? <QuestionsPanel exam={data} /> : <ResultsPanel exam={data} />}
      <ExamFormModal open={settings.open} item={settings.editing} onClose={settings.close} />
    </>
  );
}
