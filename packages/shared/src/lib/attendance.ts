import type { Attendance, AttendanceStatus, StudentSummary } from '../types/domain';

export interface AttendanceSummary {
  total: number;
  present: number;
  permit: number;
  sick: number;
  absent: number;
  /** Persentase kehadiran 0-100. */
  presentRate: number;
}

export function summarizeAttendance(records: Pick<Attendance, 'status'>[]): AttendanceSummary {
  const summary: AttendanceSummary = { total: records.length, present: 0, permit: 0, sick: 0, absent: 0, presentRate: 0 };
  for (const record of records) summary[record.status] += 1;
  summary.presentRate = summary.total === 0 ? 0 : Math.round((summary.present / summary.total) * 100);
  return summary;
}

export type AttendanceDraft = Record<string, AttendanceStatus>;

/** State awal form absensi: pakai data tersimpan, sisanya default "hadir". */
export function buildAttendanceDraft(
  students: Pick<StudentSummary, 'id'>[],
  existing: Pick<Attendance, 'student_id' | 'status'>[],
): AttendanceDraft {
  const saved = new Map(existing.map((record) => [record.student_id, record.status]));
  return Object.fromEntries(
    students.map((student): [string, AttendanceStatus] => [student.id, saved.get(student.id) ?? 'present']),
  );
}
