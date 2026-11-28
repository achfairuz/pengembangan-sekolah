'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCheck } from 'lucide-react';
import {
  ATTENDANCE_OPTIONS,
  buildAttendanceDraft,
  queryKeys,
  summarizeAttendance,
  toISODate,
  type AttendanceDraft,
  type AttendanceBatchInput,
  type AttendanceStatus,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, SkeletonList } from '@/components/ui/feedback';
import { TextField } from '@/components/ui/form-field';
import { ClassPicker } from '@/components/features/shared/class-picker';

const ACTIVE_STYLE: Record<AttendanceStatus, string> = {
  present: 'bg-green-600 text-white border-green-600',
  permit: 'bg-sky-600 text-white border-sky-600',
  sick: 'bg-amber-500 text-white border-amber-500',
  absent: 'bg-red-600 text-white border-red-600',
};

/** Input absensi satu kelas per tanggal (guru / admin). */
export function AttendanceRecorder() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const [classId, setClassId] = useState<string | null>(null);
  const [date, setDate] = useState(() => toISODate());
  const [draft, setDraft] = useState<AttendanceDraft>({});

  const students = useQuery(queries.students(classId));
  const existing = useQuery(queries.classAttendances(classId, date));

  // Isi ulang form setiap kali kelas/tanggal berganti dan data sudah siap.
  useEffect(() => {
    if (students.data && existing.data) setDraft(buildAttendanceDraft(students.data, existing.data));
  }, [students.data, existing.data]);

  const save = useSchoolMutation<AttendanceBatchInput>({
    mutationFn: (input) => getApi().attendances.saveBatch(input, profile.id),
    invalidate: [queryKeys.attendances.all],
    successMessage: 'Absensi berhasil disimpan.',
  });

  const setStatus = (studentId: string, status: AttendanceStatus) => setDraft((current) => ({ ...current, [studentId]: status }));
  const markAllPresent = () =>
    setDraft((current) => Object.fromEntries(Object.keys(current).map((id): [string, AttendanceStatus] => [id, 'present'])));

  const handleSave = () => {
    if (!classId) return;
    const entries = Object.entries(draft).map(([studentId, status]) => ({ studentId, status }));
    save.mutate({ classId, date, entries });
  };

  const summary = summarizeAttendance(Object.values(draft).map((status) => ({ status })));
  const alreadySaved = (existing.data?.length ?? 0) > 0;

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="grid gap-4 md:grid-cols-[1fr_220px] md:items-end">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-slate-700">Kelas</p>
            <ClassPicker value={classId} onChange={setClassId} />
          </div>
          <TextField label="Tanggal" type="date" value={date} max={toISODate()} onChange={(event) => setDate(event.target.value)} />
        </CardBody>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Daftar Siswa</h2>
            <p className="text-sm text-slate-500">
              {alreadySaved ? 'Sudah diisi — perubahan akan memperbarui data.' : 'Belum diisi untuk tanggal ini.'} · Hadir{' '}
              {summary.present}/{summary.total}
            </p>
          </div>
          <Button variant="secondary" size="sm" icon={<CheckCheck className="size-4" />} onClick={markAllPresent}>
            Tandai semua hadir
          </Button>
        </div>

        {students.isPending || existing.isPending ? (
          <div className="p-5">
            <SkeletonList rows={4} />
          </div>
        ) : (students.data ?? []).length === 0 ? (
          <EmptyState title="Belum ada siswa di kelas ini" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {(students.data ?? []).map((student, index) => (
              <li key={student.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 text-right text-sm text-slate-400">{index + 1}</span>
                  <Avatar name={student.full_name} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{student.full_name}</p>
                    <p className="text-xs text-slate-500">NIS {student.identity_number ?? '-'}</p>
                  </div>
                </div>
                <div role="radiogroup" aria-label={`Status ${student.full_name}`} className="flex gap-1.5 pl-9 sm:pl-0">
                  {ATTENDANCE_OPTIONS.map((option) => {
                    const active = draft[student.id] === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setStatus(student.id, option.value)}
                        className={cn(
                          'min-w-16 rounded-lg border px-3 py-1.5 text-xs font-semibold transition',
                          active ? ACTIVE_STYLE[option.value] : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="flex justify-end border-t border-slate-100 px-5 py-4">
          <Button onClick={handleSave} loading={save.isPending} disabled={!classId || Object.keys(draft).length === 0}>
            Simpan Absensi
          </Button>
        </div>
      </Card>
    </div>
  );
}
