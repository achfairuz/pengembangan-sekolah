import type { SchoolClient } from '../client';
import type { GradeBatchInput, GradeFilter, GradeWithRelations } from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';

const GRADE_SELECT =
  '*, subject:subjects!grades_subject_id_fkey(id, name, code), assessment_type:assessment_types!grades_assessment_type_id_fkey(id, code, name, weight)';

export function createGradeService(db: SchoolClient) {
  return {
    async listByStudent(studentId: string, filter: GradeFilter = {}): Promise<GradeWithRelations[]> {
      let query = db.from('grades').select(GRADE_SELECT).eq('student_id', studentId);
      if (filter.semester) query = query.eq('semester', filter.semester);
      if (filter.academicYear) query = query.eq('academic_year', filter.academicYear);
      return unwrap(await query.order('created_at', { ascending: false }));
    },

    async createBatch(input: GradeBatchInput, teacherId: string): Promise<void> {
      if (input.entries.length === 0) return;
      const rows = input.entries.map((entry) => ({
        student_id: entry.studentId,
        score: entry.score,
        subject_id: input.subjectId,
        assessment_type_id: input.assessmentTypeId,
        semester: input.semester,
        academic_year: input.academicYear,
        description: input.description?.trim() || null,
        teacher_id: teacherId,
      }));
      assertOk(await db.from('grades').insert(rows));
    },

    async remove(id: string): Promise<void> {
      assertOk(await db.from('grades').delete().eq('id', id));
    },
  };
}

export type GradeService = ReturnType<typeof createGradeService>;
