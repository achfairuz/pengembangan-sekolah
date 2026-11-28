'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import {
  QUESTION_TYPE_LABELS,
  TRUE_FALSE_OPTIONS,
  describeKey,
  formatDateTime,
  queryKeys,
  type AttemptAnswerReview,
  type ExamAttemptWithStudent,
} from '@sekolah/shared';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SkeletonList } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/modal';

function describeAnswer(item: AttemptAnswerReview): string {
  if (item.answer.length === 0 || item.answer.every((value) => value.trim() === '')) return '(tidak dijawab)';
  if (item.question.type === 'true_false') return TRUE_FALSE_OPTIONS.find((option) => option.id === item.answer[0])?.text ?? '-';
  if (item.question.type === 'single_choice' || item.question.type === 'multiple_choice') {
    return item.answer.map((id) => `${id}. ${item.question.options.find((option) => option.id === id)?.text ?? ''}`).join('; ');
  }
  return item.answer[0] ?? '';
}

function EssayGrader({ attemptId, assessmentId, item }: { attemptId: string; assessmentId: string; item: AttemptAnswerReview }) {
  const [points, setPoints] = useState(item.pointsAwarded === null ? '' : String(item.pointsAwarded));
  const save = useSchoolMutation<number>({
    mutationFn: (value) => getApi().exams.gradeEssay(attemptId, item.question.id, value),
    invalidate: [queryKeys.exams.review(attemptId), queryKeys.exams.attempts(assessmentId)],
    successMessage: 'Nilai esai disimpan.',
  });

  return (
    <div className="mt-2 flex items-center gap-2">
      <label className="text-xs font-medium text-slate-600" htmlFor={`essay-${item.question.id}`}>
        Poin (0 - {item.question.points})
      </label>
      <input
        id={`essay-${item.question.id}`}
        type="number"
        min={0}
        max={item.question.points}
        step="0.5"
        value={points}
        onChange={(event) => setPoints(event.target.value)}
        className="h-9 w-24 rounded-lg border border-slate-300 px-2 text-sm"
      />
      <Button size="sm" onClick={() => save.mutate(Number(points))} loading={save.isPending} disabled={points === ''}>
        Simpan
      </Button>
    </div>
  );
}

/** Detail jawaban seorang siswa + koreksi esai. */
export function AttemptReviewModal({ attempt, onClose }: { attempt: ExamAttemptWithStudent | null; onClose: () => void }) {
  const queries = useSchoolQueries();
  const review = useQuery(queries.attemptReview(attempt));

  return (
    <Modal
      open={attempt !== null}
      onClose={onClose}
      title={attempt?.student?.full_name ?? 'Jawaban siswa'}
      description={
        attempt
          ? `Nilai ${attempt.score ?? '-'} · ${attempt.earned_points ?? 0}/${attempt.total_points} poin · ${attempt.violations} pelanggaran${attempt.submitted_at ? ` · ${formatDateTime(attempt.submitted_at)}` : ''}`
          : undefined
      }
    >
      {review.isPending ? (
        <SkeletonList rows={4} />
      ) : (
        <ol className="space-y-3">
          {(review.data ?? []).map((item, index) => {
            const Icon = item.isCorrect === true ? CheckCircle2 : item.isCorrect === false ? XCircle : CircleDashed;
            const color = item.isCorrect === true ? 'text-green-600' : item.isCorrect === false ? 'text-red-600' : 'text-amber-500';
            return (
              <li key={item.question.id} className="rounded-xl border border-slate-200 p-3">
                <div className="mb-1 flex items-center gap-2">
                  <Icon className={`size-4 ${color}`} />
                  <span className="text-sm font-semibold text-slate-900">No. {index + 1}</span>
                  <Badge>{QUESTION_TYPE_LABELS[item.question.type]}</Badge>
                  <span className="ml-auto text-xs text-slate-500">
                    {item.pointsAwarded ?? '–'}/{item.question.points} poin
                  </span>
                </div>
                <p className="whitespace-pre-line text-sm text-slate-700">{item.question.prompt}</p>
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-semibold text-slate-600">Jawaban: </span>
                  <span className="whitespace-pre-line text-slate-900">{describeAnswer(item)}</span>
                </p>
                {item.question.type !== 'essay' && (
                  <p className="mt-1 text-xs text-green-800">Kunci: {describeKey(item.question.type, item.question.answer)}</p>
                )}
                {item.question.type === 'essay' && attempt && (
                  <>
                    {item.question.explanation && <p className="mt-1 text-xs text-slate-500">Pedoman: {item.question.explanation}</p>}
                    <EssayGrader key={`${item.question.id}-${item.pointsAwarded}`} attemptId={attempt.id} assessmentId={attempt.assessment_id} item={item} />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Modal>
  );
}
