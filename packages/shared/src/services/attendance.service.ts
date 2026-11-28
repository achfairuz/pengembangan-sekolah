import type { SchoolClient } from '../client';
import type { Attendance, AttendanceBatchInput, DateRange } from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';

export function createAttendanceService(db: SchoolClient) {
  return {
    async listByStudent(studentId: string, options: { limit?: number } = {}): Promise<Attendance[]> {
      return unwrap(
        await db
          .from('attendances')
          .select('*')
          .eq('student_id', studentId)
          .order('date', { ascending: false })
          .limit(options.limit ?? 60),
      );
    },

    /** Absensi seorang siswa dalam rentang tanggal (mis. satu semester untuk rapor). */
    async listByStudentInRange(studentId: string, range: DateRange): Promise<Attendance[]> {
      return unwrap(
        await db
          .from('attendances')
          .select('*')
          .eq('student_id', studentId)
          .gte('date', range.from)
          .lte('date', range.to)
          .order('date', { ascending: false }),
      );
    },

    async listByClassAndDate(classId: string, date: string): Promise<Attendance[]> {
      return unwrap(await db.from('attendances').select('*').eq('class_id', classId).eq('date', date));
    },

    /** Simpan absensi satu kelas sekaligus; data di tanggal yang sama akan diperbarui. */
    async saveBatch(input: AttendanceBatchInput, recordedBy: string): Promise<void> {
      if (input.entries.length === 0) return;
      const rows = input.entries.map((entry) => ({
        student_id: entry.studentId,
        class_id: input.classId,
        date: input.date,
        status: entry.status,
        note: entry.note?.trim() || null,
        recorded_by: recordedBy,
      }));
      assertOk(await db.from('attendances').upsert(rows, { onConflict: 'student_id,date' }));
    },
  };
}

export type AttendanceService = ReturnType<typeof createAttendanceService>;
