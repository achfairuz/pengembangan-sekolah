import type { SchoolClient } from '../client';
import type { ProfileUpdateInput, ProfileWithClass, StudentSummary } from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';

const PROFILE_SELECT = '*, class:classes!profiles_class_id_fkey(id, name)';
const STUDENT_SELECT = 'id, full_name, identity_number, class_id, class:classes!profiles_class_id_fkey(id, name)';
const CHILD_SELECT =
  'student:profiles!parent_students_student_id_fkey(id, full_name, identity_number, class_id, class:classes!profiles_class_id_fkey(id, name))';

export function createProfileService(db: SchoolClient) {
  return {
    async getById(id: string): Promise<ProfileWithClass> {
      return unwrap(await db.from('profiles').select(PROFILE_SELECT).eq('id', id).single());
    },

    async update(id: string, input: ProfileUpdateInput): Promise<void> {
      assertOk(
        await db
          .from('profiles')
          .update({ full_name: input.fullName.trim(), phone: input.phone?.trim() || null })
          .eq('id', id),
      );
    },

    async listStudentsByClass(classId: string): Promise<StudentSummary[]> {
      return unwrap(
        await db
          .from('profiles')
          .select(STUDENT_SELECT)
          .eq('role', 'student')
          .eq('class_id', classId)
          .order('full_name'),
      );
    },

    /** Anak-anak yang terhubung dengan akun orang tua. */
    async listChildren(parentId: string): Promise<StudentSummary[]> {
      const rows = unwrap(await db.from('parent_students').select(CHILD_SELECT).eq('parent_id', parentId));
      return rows.map((row) => row.student).filter((student): student is StudentSummary => student !== null);
    },
  };
}

export type ProfileService = ReturnType<typeof createProfileService>;
