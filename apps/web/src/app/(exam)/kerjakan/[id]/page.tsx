'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock4 } from 'lucide-react';
import {
  EXAM_AVAILABILITY_META,
  formatDateTime,
  getErrorMessage,
  getExamAvailability,
  queryKeys,
  type ExamAttempt,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { getApi, useSchoolQueries } from '@/hooks/use-school-query';
import { ROUTES } from '@/lib/routes';
import { useToast } from '@/providers/toast-provider';
import { Button } from '@/components/ui/button';
import { ErrorState, FullPageLoader } from '@/components/ui/feedback';
import { ExamIntro } from '@/components/features/exams/runner/exam-intro';
import { ExamRunner } from '@/components/features/exams/runner/exam-runner';

function CenteredCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">{children}</div>
    </div>
  );
}

export default function TakeExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const profile = useProfile();
  const queryClient = useQueryClient();
  const queries = useSchoolQueries();
  const exam = useQuery(queries.exam(id));
  const myAttempt = useQuery(queries.myAttempt(id, profile.id));
  const [activeAttempt, setActiveAttempt] = useState<ExamAttempt | null>(null);
  const [starting, setStarting] = useState(false);

  const back = () => router.replace(ROUTES.exams);

  if (exam.isPending || myAttempt.isPending) return <FullPageLoader />;
  if (exam.isError) return <ErrorState message={getErrorMessage(exam.error)} onRetry={() => void exam.refetch()} />;
  if (profile.role !== 'student') {
    return (
      <CenteredCard>
        <p className="font-semibold text-slate-900">Halaman ini khusus siswa.</p>
        <Button className="mt-4" onClick={back}>
          Kembali
        </Button>
      </CenteredCard>
    );
  }

  const attempt = activeAttempt ?? myAttempt.data ?? null;
  const availability = getExamAvailability(exam.data, attempt);

  const start = async () => {
    setStarting(true);
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
      const started = await getApi().exams.startAttempt(id);
      if (started.status === 'submitted') {
        await myAttempt.refetch();
      } else {
        setActiveAttempt(started);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setStarting(false);
    }
  };

  const onFinished = () => {
    setActiveAttempt(null);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    void queryClient.invalidateQueries({ queryKey: queryKeys.exams.all });
  };

  if (activeAttempt && activeAttempt.status === 'in_progress') {
    return <ExamRunner exam={exam.data} attempt={activeAttempt} onFinished={onFinished} />;
  }

  if (availability === 'submitted' && attempt) {
    return (
      <CenteredCard>
        <CheckCircle2 className="mx-auto size-12 text-green-600" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Jawaban sudah dikumpulkan</h1>
        <p className="mt-1 text-sm text-slate-500">{exam.data.title}</p>
        {exam.data.show_score && (
          <div className="mt-5 rounded-2xl bg-primary-50 p-5">
            {attempt.needs_review ? (
              <p className="text-sm text-primary-800">Nilai akhir menunggu koreksi esai oleh guru.</p>
            ) : (
              <>
                <p className="text-sm text-primary-700">Nilai Anda</p>
                <p className="text-4xl font-bold text-primary-800">{attempt.score ?? 0}</p>
              </>
            )}
          </div>
        )}
        {attempt.violations > 0 && <p className="mt-3 text-xs text-red-600">Tercatat {attempt.violations} pelanggaran selama ujian.</p>}
        <Button className="mt-6" fullWidth onClick={back}>
          Kembali ke daftar
        </Button>
      </CenteredCard>
    );
  }

  if (availability === 'open' || availability === 'in_progress') {
    return <ExamIntro exam={exam.data} resuming={availability === 'in_progress'} starting={starting} onStart={() => void start()} onBack={back} />;
  }

  return (
    <CenteredCard>
      <Clock4 className="mx-auto size-12 text-slate-400" />
      <h1 className="mt-3 text-xl font-bold text-slate-900">{EXAM_AVAILABILITY_META[availability].label}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {exam.data.title}
        <br />
        {formatDateTime(exam.data.start_at)} – {formatDateTime(exam.data.end_at)}
      </p>
      <Button className="mt-6" fullWidth onClick={back}>
        Kembali
      </Button>
    </CenteredCard>
  );
}
