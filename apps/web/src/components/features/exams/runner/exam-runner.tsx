'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ChevronLeft, ChevronRight, Clock, Flag, Loader2, Maximize, Send } from 'lucide-react';
import {
  QUESTION_TYPE_LABELS,
  formatCountdown,
  getErrorMessage,
  getRemainingSeconds,
  isAnswered,
  type ExamAttempt,
  type OnlineAssessmentWithRelations,
  type ViolationResult,
} from '@sekolah/shared';
import { getApi } from '@/hooks/use-school-query';
import { useExamLockdown } from '@/hooks/use-exam-lockdown';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/modal';
import { QuestionAnswer } from './question-answer';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
const TEXT_SAVE_DELAY_MS = 700;

interface ExamRunnerProps {
  exam: OnlineAssessmentWithRelations;
  attempt: ExamAttempt;
  onFinished: () => void;
}

/** Layar pengerjaan ujian (mode terkunci). */
export function ExamRunner({ exam, attempt, onFinished }: ExamRunnerProps) {
  const questions = useQuery({
    queryKey: ['exam-run', attempt.id],
    queryFn: () => getApi().exams.getAttemptQuestions(attempt.id),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [remaining, setRemaining] = useState(() => getRemainingSeconds(attempt.deadline_at));
  const [violation, setViolation] = useState<ViolationResult | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const finishedRef = useRef(false);

  // Isi jawaban tersimpan (bila melanjutkan).
  useEffect(() => {
    if (questions.data) setAnswers(Object.fromEntries(questions.data.map((question) => [question.id, question.answer])));
  }, [questions.data]);

  const finish = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setSubmitting(true);
    timers.current.forEach((timer) => clearTimeout(timer));
    try {
      await getApi().exams.submitAttempt(attempt.id);
    } finally {
      onFinished();
    }
  }, [attempt.id, onFinished]);

  const lockdown = useExamLockdown({
    active: !submitting,
    onViolation: (reason) => {
      void getApi()
        .exams.recordViolation(attempt.id, reason)
        .then((result) => {
          if (result.submitted) {
            finishedRef.current = true;
            onFinished();
          } else {
            setViolation(result);
          }
        })
        .catch(() => setViolation((current) => current ?? { violations: 0, max: exam.max_violations, submitted: false }));
    },
  });

  // Timer berdasarkan batas waktu dari server.
  useEffect(() => {
    const tick = setInterval(() => {
      const seconds = getRemainingSeconds(attempt.deadline_at);
      setRemaining(seconds);
      if (seconds === 0) void finish();
    }, 1000);
    return () => clearInterval(tick);
  }, [attempt.deadline_at, finish]);

  const persist = useCallback(
    (questionId: string, value: string[]) => {
      setSaveState('saving');
      getApi()
        .exams.saveAnswer(attempt.id, questionId, value)
        .then(() => setSaveState('saved'))
        .catch((error: unknown) => {
          setSaveState('error');
          // Waktu habis di server → selesai.
          if (getErrorMessage(error).includes('Waktu habis')) void finish();
        });
    },
    [attempt.id, finish],
  );

  const changeAnswer = (questionId: string, value: string[], typed: boolean) => {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    const existing = timers.current.get(questionId);
    if (existing) clearTimeout(existing);
    if (!typed) return persist(questionId, value);
    timers.current.set(
      questionId,
      setTimeout(() => persist(questionId, value), TEXT_SAVE_DELAY_MS),
    );
  };

  const list = questions.data ?? [];
  const current = list[index];
  const unanswered = useMemo(() => list.filter((question) => !isAnswered(answers[question.id] ?? [])).length, [list, answers]);

  if (questions.isPending) return <Spinner label="Menyiapkan soal..." />;
  if (questions.isError) return <ErrorState message={getErrorMessage(questions.error)} onRetry={() => void questions.refetch()} />;
  if (!current) return <ErrorState message="Soal tidak ditemukan." />;

  const toggleFlag = () =>
    setFlagged((currentFlags) => {
      const next = new Set(currentFlags);
      if (next.has(current.id)) next.delete(current.id);
      else next.add(current.id);
      return next;
    });

  return (
    <div className="flex min-h-screen flex-col">
      {/* Bilah atas */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{exam.title}</p>
          <p className="text-xs text-slate-500">
            {saveState === 'saving' && (
              <span className="inline-flex items-center gap-1">
                <Loader2 className="size-3 animate-spin" /> Menyimpan...
              </span>
            )}
            {saveState === 'saved' && 'Jawaban tersimpan'}
            {saveState === 'error' && <span className="text-red-600">Gagal menyimpan — periksa koneksi</span>}
            {saveState === 'idle' && `${list.length} soal`}
          </p>
        </div>
        {violation && (
          <span className="hidden items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 sm:flex">
            <AlertTriangle className="size-3.5" /> {violation.violations}/{violation.max}
          </span>
        )}
        <span
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-bold',
            remaining <= 300 ? 'bg-red-100 text-red-700' : 'bg-primary-50 text-primary-700',
          )}
          aria-live="polite"
        >
          <Clock className="size-4" /> {formatCountdown(remaining)}
        </span>
        <Button size="sm" icon={<Send className="size-4" />} onClick={() => setConfirmOpen(true)}>
          Kumpulkan
        </Button>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4 lg:flex-row">
        {/* Soal */}
        <main className="flex-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-lg bg-primary-700 px-2.5 py-1 font-bold text-white">Soal {index + 1}</span>
            <span className="text-slate-500">
              {QUESTION_TYPE_LABELS[current.type]} · {current.points} poin
            </span>
            <button
              type="button"
              onClick={toggleFlag}
              className={cn(
                'ml-auto flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold',
                flagged.has(current.id) ? 'bg-amber-100 text-amber-800' : 'text-slate-500 hover:bg-slate-100',
              )}
            >
              <Flag className="size-3.5" /> Ragu-ragu
            </button>
          </div>
          <p className="mb-5 whitespace-pre-line text-lg leading-relaxed text-slate-900">{current.prompt}</p>
          <QuestionAnswer
            question={current}
            value={answers[current.id] ?? []}
            onChange={(value) => changeAnswer(current.id, value, current.type === 'short_answer' || current.type === 'essay')}
          />
          <div className="mt-6 flex justify-between gap-3">
            <Button variant="secondary" icon={<ChevronLeft className="size-4" />} disabled={index === 0} onClick={() => setIndex(index - 1)}>
              Sebelumnya
            </Button>
            {index < list.length - 1 ? (
              <Button onClick={() => setIndex(index + 1)}>
                Berikutnya <ChevronRight className="size-4" />
              </Button>
            ) : (
              <Button icon={<Send className="size-4" />} onClick={() => setConfirmOpen(true)}>
                Selesai
              </Button>
            )}
          </div>
        </main>

        {/* Navigasi nomor soal */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:w-64">
          <p className="mb-2 text-sm font-semibold text-slate-900">Nomor soal</p>
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
            {list.map((question, position) => {
              const answered = isAnswered(answers[question.id] ?? []);
              return (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => setIndex(position)}
                  aria-current={position === index}
                  aria-label={`Soal ${position + 1}${answered ? ', sudah dijawab' : ''}${flagged.has(question.id) ? ', ragu-ragu' : ''}`}
                  className={cn(
                    'h-9 rounded-lg text-sm font-semibold transition',
                    flagged.has(question.id)
                      ? 'bg-amber-400 text-white'
                      : answered
                        ? 'bg-primary-700 text-white'
                        : 'border border-slate-300 bg-white text-slate-600',
                    position === index && 'ring-2 ring-primary-300 ring-offset-1',
                  )}
                >
                  {position + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-3 space-y-1 text-xs text-slate-500">
            <p className="flex items-center gap-2">
              <span className="size-3 rounded bg-primary-700" /> Sudah dijawab
            </p>
            <p className="flex items-center gap-2">
              <span className="size-3 rounded bg-amber-400" /> Ragu-ragu
            </p>
            <p className="flex items-center gap-2">
              <span className="size-3 rounded border border-slate-300" /> Belum dijawab ({unanswered})
            </p>
          </div>
        </aside>
      </div>

      {/* Peringatan pelanggaran / bukan layar penuh */}
      {(violation || (lockdown.fullscreenSupported && !lockdown.isFullscreen)) && !submitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl" role="alertdialog" aria-labelledby="violation-title">
            <AlertTriangle className="mx-auto size-10 text-red-600" />
            <h2 id="violation-title" className="mt-2 text-lg font-bold text-slate-900">
              {violation ? 'Peringatan pelanggaran' : 'Kembali ke layar penuh'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {violation
                ? `Anda terdeteksi keluar dari halaman ujian (${violation.violations} dari ${violation.max}). Bila mencapai batas, jawaban otomatis dikumpulkan.`
                : 'Ujian harus dikerjakan dalam layar penuh.'}
            </p>
            <Button
              className="mt-5"
              fullWidth
              icon={<Maximize className="size-4" />}
              onClick={() => {
                setViolation(null);
                void lockdown.enterFullscreen();
              }}
            >
              Kembali ke ujian
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Kumpulkan jawaban?"
        description="Setelah dikumpulkan, jawaban tidak bisa diubah."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Periksa lagi
            </Button>
            <Button loading={submitting} onClick={() => void finish()}>
              Ya, kumpulkan
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-700">
          {unanswered > 0 ? (
            <>
              Masih ada <b className="text-red-600">{unanswered} soal belum dijawab</b>
              {flagged.size > 0 ? ` dan ${flagged.size} soal ditandai ragu-ragu` : ''}.
            </>
          ) : (
            'Semua soal sudah dijawab.'
          )}
        </p>
      </Modal>
    </div>
  );
}
