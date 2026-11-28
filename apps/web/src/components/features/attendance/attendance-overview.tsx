'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ATTENDANCE_LABELS,
  ATTENDANCE_OPTIONS,
  ATTENDANCE_TONES,
  formatDate,
  summarizeAttendance,
} from '@sekolah/shared';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';

/** Ringkasan & riwayat kehadiran untuk siswa / orang tua. */
export function AttendanceOverview({ studentId }: { studentId: string }) {
  const queries = useSchoolQueries();
  const query = useQuery(queries.studentAttendances(studentId));

  return (
    <AsyncContent
      query={query}
      isEmpty={isEmptyArray}
      empty={<EmptyState title="Belum ada data absensi" description="Data akan muncul setelah guru mengisi absensi." />}
    >
      {(records) => {
        const summary = summarizeAttendance(records);
        return (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-5">
              <div className="rounded-2xl bg-primary-700 p-4 text-white sm:col-span-1">
                <p className="text-sm text-primary-100">Kehadiran</p>
                <p className="text-3xl font-bold">{summary.presentRate}%</p>
                <p className="text-xs text-primary-200">{summary.total} hari tercatat</p>
              </div>
              {ATTENDANCE_OPTIONS.map((option) => (
                <div key={option.value} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <Badge tone={ATTENDANCE_TONES[option.value]}>{option.label}</Badge>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{summary[option.value]}</p>
                  <p className="text-xs text-slate-400">hari</p>
                </div>
              ))}
            </div>

            <Card>
              <CardHeader title="Riwayat Kehadiran" description="60 hari sekolah terakhir" />
              <ul className="divide-y divide-slate-100">
                {records.map((record) => (
                  <li key={record.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {formatDate(record.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      {record.note && <p className="text-xs text-slate-500">{record.note}</p>}
                    </div>
                    <Badge tone={ATTENDANCE_TONES[record.status]}>{ATTENDANCE_LABELS[record.status]}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        );
      }}
    </AsyncContent>
  );
}
