'use client';

import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import {
  SEMESTER_OPTIONS,
  buildPositionTree,
  formatDate,
  getErrorMessage,
  getPredicateTone,
  getSemesterDateRange,
  summarizeAttendance,
  type AcademicPeriod,
  type ReportCard,
  type StudentSummary,
} from '@sekolah/shared';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { useStudyResults } from '@/hooks/use-study-results';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, SkeletonList } from '@/components/ui/feedback';

interface ReportCardViewProps {
  student: Pick<StudentSummary, 'id' | 'full_name' | 'identity_number' | 'class_id' | 'class'>;
  period: AcademicPeriod;
  reportCard: ReportCard | null;
}

/** Dokumen rapor semester: nilai akhir, predikat, ketuntasan, absensi, catatan wali kelas. */
export function ReportCardView({ student, period, reportCard }: ReportCardViewProps) {
  const queries = useSchoolQueries();
  const { settings } = useSchoolSettings();
  const results = useStudyResults(student.id, period);
  const attendances = useQuery(queries.studentAttendancesInRange(student.id, getSemesterDateRange(period.academicYear, period.semester)));
  const classes = useQuery(queries.classesDetailed());
  const positions = useQuery(queries.positions());

  if (results.isPending) return <SkeletonList rows={6} />;
  if (results.error) return <ErrorState message={getErrorMessage(results.error)} onRetry={() => void results.refetch()} />;

  const attendance = summarizeAttendance(attendances.data ?? []);
  const homeroom = (classes.data ?? []).find((item) => item.id === student.class_id)?.homeroom_teacher;
  const principal = buildPositionTree(positions.data ?? [])[0]?.holder;
  const semesterLabel = SEMESTER_OPTIONS.find((option) => option.value === period.semester)?.label ?? `Semester ${period.semester}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        {reportCard?.published_at ? (
          <Badge tone="success">Diterbitkan {formatDate(reportCard.published_at)}</Badge>
        ) : (
          <Badge tone="warning">Draft — belum terlihat oleh siswa & orang tua</Badge>
        )}
        <Button variant="secondary" size="sm" icon={<Printer className="size-4" />} onClick={() => window.print()}>
          Cetak / Simpan PDF
        </Button>
      </div>

      <article className="print-area rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 print:border-0 print:p-0">
        <header className="border-b-2 border-slate-800 pb-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Laporan Hasil Belajar Peserta Didik</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">{settings?.school_name ?? '-'}</h2>
          {settings?.address && <p className="text-sm text-slate-500">{settings.address}</p>}
        </header>

        <dl className="mt-5 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
          {[
            ['Nama', student.full_name],
            ['NIS', student.identity_number ?? '-'],
            ['Kelas', student.class?.name ?? '-'],
            ['Tahun ajaran', `${period.academicYear} · ${semesterLabel}`],
          ].map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <dt className="w-28 shrink-0 text-slate-500">{label}</dt>
              <dd className="font-medium text-slate-900">: {value}</dd>
            </div>
          ))}
        </dl>

        {results.summary.rows.length === 0 ? (
          <EmptyState title="Belum ada nilai pada semester ini" />
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full border border-slate-300 text-sm">
              <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                <tr>
                  <th className="border border-slate-300 px-2 py-2">No</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Mata pelajaran</th>
                  <th className="border border-slate-300 px-2 py-2">KKM</th>
                  <th className="border border-slate-300 px-2 py-2">Nilai</th>
                  <th className="border border-slate-300 px-2 py-2">Predikat</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {results.summary.rows.map((row, index) => (
                  <tr key={row.subjectId}>
                    <td className="border border-slate-300 px-2 py-2 text-center">{index + 1}</td>
                    <td className="border border-slate-300 px-3 py-2">
                      {row.subjectName}
                      <span className="block text-xs text-slate-400">{row.category}</span>
                    </td>
                    <td className="border border-slate-300 px-2 py-2 text-center">{row.kkm}</td>
                    <td className={cn('border border-slate-300 px-2 py-2 text-center font-semibold', !row.passed && 'text-red-600')}>{row.finalScore}</td>
                    <td className="border border-slate-300 px-2 py-2 text-center">
                      <Badge tone={getPredicateTone(row.predicate, results.predicates)}>{row.predicate?.letter ?? '-'}</Badge>
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-600">
                      {row.predicate?.description ?? '-'} · {row.passed ? 'Tuntas' : 'Belum tuntas'}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={3} className="border border-slate-300 px-3 py-2 text-right">
                    Rata-rata
                  </td>
                  <td className="border border-slate-300 px-2 py-2 text-center">{results.summary.overallAverage}</td>
                  <td className="border border-slate-300 px-2 py-2 text-center">{results.summary.overallPredicate?.letter ?? '-'}</td>
                  <td className="border border-slate-300 px-3 py-2">
                    Tuntas {results.summary.passedCount} dari {results.summary.rows.length} mapel
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Ketidakhadiran</h3>
            <table className="w-full border border-slate-300 text-sm">
              <tbody>
                {[
                  ['Sakit', attendance.sick],
                  ['Izin', attendance.permit],
                  ['Tanpa keterangan', attendance.absent],
                ].map(([label, value]) => (
                  <tr key={label}>
                    <td className="border border-slate-300 px-3 py-1.5">{label}</td>
                    <td className="w-24 border border-slate-300 px-3 py-1.5 text-center">{value} hari</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs text-slate-500">Kehadiran {attendance.presentRate}% dari {attendance.total} hari tercatat.</p>
          </section>
          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Catatan Wali Kelas</h3>
            <p className="min-h-20 whitespace-pre-line rounded-lg border border-slate-300 p-3 text-sm text-slate-700">
              {reportCard?.homeroom_note || <span className="italic text-slate-400">Belum ada catatan.</span>}
            </p>
          </section>
        </div>

        <footer className="mt-10 grid grid-cols-2 gap-6 text-center text-sm">
          <div>
            <p className="text-slate-500">Wali Kelas</p>
            <p className="mt-14 font-semibold text-slate-900 underline">{homeroom?.full_name ?? '........................'}</p>
          </div>
          <div>
            <p className="text-slate-500">Kepala Sekolah</p>
            <p className="mt-14 font-semibold text-slate-900 underline">{principal?.full_name ?? '........................'}</p>
            {principal?.identity_number && <p className="text-xs text-slate-500">NIP {principal.identity_number}</p>}
          </div>
        </footer>
      </article>
    </div>
  );
}
