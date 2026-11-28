import type { SchoolClient } from '../client';
import type { AssignmentFilter, AssignmentInput, AssignmentWithRelations } from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';

const ASSIGNMENT_SELECT =
  '*, subject:subjects!assignments_subject_id_fkey(id, name), class:classes!assignments_class_id_fkey(id, name), teacher:profiles!assignments_teacher_id_fkey(id, full_name)';

export function createAssignmentService(db: SchoolClient) {
  return {
    async list(filter: AssignmentFilter = {}): Promise<AssignmentWithRelations[]> {
      let query = db.from('assignments').select(ASSIGNMENT_SELECT);
      if (filter.classId) query = query.eq('class_id', filter.classId);
      if (filter.teacherId) query = query.eq('teacher_id', filter.teacherId);
      query = query.order('due_at', { ascending: true });
      if (filter.limit) query = query.limit(filter.limit);
      return unwrap(await query);
    },

    async create(input: AssignmentInput, teacherId: string): Promise<void> {
      assertOk(
        await db.from('assignments').insert({
          class_id: input.classId,
          subject_id: input.subjectId,
          title: input.title.trim(),
          description: input.description?.trim() || null,
          due_at: input.dueAt,
          teacher_id: teacherId,
        }),
      );
    },

    async remove(id: string): Promise<void> {
      assertOk(await db.from('assignments').delete().eq('id', id));
    },
  };
}

export type AssignmentService = ReturnType<typeof createAssignmentService>;
