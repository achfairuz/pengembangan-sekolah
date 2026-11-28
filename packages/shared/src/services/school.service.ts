import type { SchoolClient } from '../client';
import type {
  CalendarEvent,
  CalendarEventInput,
  DateRange,
  PositionInput,
  PositionWithHolder,
  ReportCard,
  ReportCardInput,
} from '../types/domain';
import { assertOk, unwrap, unwrapMaybe } from '../lib/errors';

const POSITION_SELECT = '*, holder:profiles!positions_holder_id_fkey(id, full_name, identity_number)';

const toEventRow = (input: CalendarEventInput) => ({
  title: input.title.trim(),
  description: input.description?.trim() || null,
  type: input.type,
  start_date: input.startDate,
  end_date: input.endDate,
});

const toPositionRow = (input: PositionInput) => ({
  name: input.name.trim(),
  parent_id: input.parentId || null,
  holder_id: input.holderId || null,
  sort_order: input.sortOrder ?? 0,
});

/** Struktur organisasi, kalender akademik, dan rapor. */
export function createSchoolService(db: SchoolClient) {
  return {
    // ----- Struktur organisasi -----
    async listPositions(): Promise<PositionWithHolder[]> {
      return unwrap(await db.from('positions').select(POSITION_SELECT).order('sort_order').order('name'));
    },
    async createPosition(input: PositionInput): Promise<void> {
      assertOk(await db.from('positions').insert(toPositionRow(input)));
    },
    async updatePosition(id: string, input: PositionInput): Promise<void> {
      assertOk(await db.from('positions').update(toPositionRow(input)).eq('id', id));
    },
    async removePosition(id: string): Promise<void> {
      assertOk(await db.from('positions').delete().eq('id', id));
    },

    // ----- Kalender akademik -----
    /** Agenda yang beririsan dengan rentang tanggal (atau semua bila tanpa rentang). */
    async listEvents(range?: DateRange): Promise<CalendarEvent[]> {
      let query = db.from('calendar_events').select('*');
      if (range) query = query.lte('start_date', range.to).gte('end_date', range.from);
      return unwrap(await query.order('start_date'));
    },
    async createEvent(input: CalendarEventInput, createdBy: string): Promise<void> {
      assertOk(await db.from('calendar_events').insert({ ...toEventRow(input), created_by: createdBy }));
    },
    async updateEvent(id: string, input: CalendarEventInput): Promise<void> {
      assertOk(await db.from('calendar_events').update(toEventRow(input)).eq('id', id));
    },
    async removeEvent(id: string): Promise<void> {
      assertOk(await db.from('calendar_events').delete().eq('id', id));
    },

    // ----- Rapor (catatan wali kelas & status terbit) -----
    async getReportCard(studentId: string, academicYear: string, semester: number): Promise<ReportCard | null> {
      return unwrapMaybe(
        await db
          .from('report_cards')
          .select('*')
          .eq('student_id', studentId)
          .eq('academic_year', academicYear)
          .eq('semester', semester)
          .maybeSingle(),
      );
    },
    /** Status rapor beberapa siswa sekaligus (untuk daftar per kelas). */
    async listReportCards(studentIds: string[], academicYear: string, semester: number): Promise<ReportCard[]> {
      if (studentIds.length === 0) return [];
      return unwrap(
        await db
          .from('report_cards')
          .select('*')
          .in('student_id', studentIds)
          .eq('academic_year', academicYear)
          .eq('semester', semester),
      );
    },
    async saveReportCard(input: ReportCardInput, updatedBy: string): Promise<void> {
      assertOk(
        await db.from('report_cards').upsert(
          {
            student_id: input.studentId,
            academic_year: input.academicYear,
            semester: input.semester,
            homeroom_note: input.homeroomNote?.trim() || null,
            published_at: input.publish ? new Date().toISOString() : null,
            updated_by: updatedBy,
          },
          { onConflict: 'student_id,academic_year,semester' },
        ),
      );
    },
  };
}

export type SchoolService = ReturnType<typeof createSchoolService>;
