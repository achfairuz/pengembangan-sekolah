'use client';

import { Fragment, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { formatDate, getErrorMessage, getPredicateTone, type AcademicPeriod } from '@sekolah/shared';
import { useStudyResults } from '@/hooks/use-study-results';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorState, SkeletonList } from '@/components/ui/feedback';

/**
 * KHS (Kartu Hasil Studi): rata-rata setiap jenis penilaian (kuis, UH, tugas,
 * PTS, PAS, ...) per mapel beserta nilai akhir berbobot. Baris bisa dibuka untuk rincian.
 */
export function KhsTable({ studentId, period }: { studentId: string; period: AcademicPeriod }) {
  const { summary, assessmentTypes, predicates, isPending, error, refetch } = useStudyResults(studentId, period);
  const [expanded, setExpanded] = useState<string | null>(null);

  if (isPending) return <SkeletonList rows={5} />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  if (summary.rows.length === 0) return <EmptyState title="Belum ada nilai di semester ini" description="Nilai muncul setelah guru menginputnya." />;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-primary-700 p-4 text-white">
          <p className="text-sm text-primary-100">Rata-rata nilai akhir</p>
          <p className="text-3xl font-bold">{summary.overallAverage}</p>
          {summary.overallPredicate && <p className="text-xs text-primary-200">Predikat {summary.overallPredicate.letter} · {summary.overallPredicate.description}</p>}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Mapel tuntas KKM</p>
          <p className="text-3xl font-bold text-slate-900">
            {summary.passedCount}/{summary.rows.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Bobot penilaian</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">{assessmentTypes.map((type) => `${type.code} ${Number(type.weight)}`).join(' · ')}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-semibold">Mata pelajaran</th>
              <th scope="col" className="px-3 py-3 text-center font-semibold">KKM</th>
              {assessmentTypes.map((type) => (
                <th key={type.id} scope="col" className="px-3 py-3 text-center font-semibold" title={type.name}>
                  {type.code}
                </th>
              ))}
              <th scope="col" className="px-3 py-3 text-center font-semibold">Akhir</th>
              <th scope="col" className="px-3 py-3 text-center font-semibold">Predikat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summary.rows.map((row) => {
              const open = expanded === row.subjectId;
              return (
                <Fragment key={row.subjectId}>
                  <tr className="cursor-pointer hover:bg-slate-50" onClick={() => setExpanded(open ? null : row.subjectId)}>
                    <td className="px-4 py-3">
                      <button type="button" aria-expanded={open} className="flex items-center gap-2 text-left">
                        <ChevronDown className={cn('size-4 shrink-0 text-slate-400 transition', open && 'rotate-180')} />
                        <span>
                          <span className="block font-medium text-slate-900">{row.subjectName}</span>
                          <span className="text-xs text-slate-400">{row.category}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center text-slate-500">{row.kkm}</td>
                    {assessmentTypes.map((type) => (
                      <td key={type.id} className="px-3 py-3 text-center text-slate-700">
                        {row.scoresByType[type.id] ?? <span className="text-slate-300">–</span>}
                      </td>
                    ))}
                    <td className={cn('px-3 py-3 text-center font-bold', row.passed ? 'text-slate-900' : 'text-red-600')}>{row.finalScore}</td>
                    <td className="px-3 py-3 text-center">
                      <Badge tone={getPredicateTone(row.predicate, predicates)}>{row.predicate?.letter ?? '-'}</Badge>
                    </td>
                  </tr>
                  {open && (
                    <tr className="bg-slate-50/70">
                      <td colSpan={assessmentTypes.length + 4} className="px-4 py-3">
                        <ul className="grid gap-1.5 sm:grid-cols-2">
                          {row.grades.map((grade) => (
                            <li key={grade.id} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-xs">
                              <Badge tone="info">{grade.assessment_type?.code ?? '-'}</Badge>
                              <span className="flex-1 text-slate-700">{grade.description ?? grade.assessment_type?.name}</span>
                              <span className="text-slate-400">{formatDate(grade.created_at, { day: 'numeric', month: 'short' })}</span>
                              <span className="w-10 text-right font-semibold text-slate-900">{Number(grade.score)}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Nilai akhir = rata-rata tiap jenis penilaian dikali bobotnya. Angka merah berarti belum mencapai KKM.
      </p>
    </div>
  );
}
