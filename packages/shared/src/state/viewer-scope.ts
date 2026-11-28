import type { StudentSummary, UserRole } from '../types/domain';
import type { AuthState } from './auth-store';

/** Konteks data yang sedang dilihat pengguna, dipakai sebagai filter query. */
export interface ViewerScope {
  role: UserRole | null;
  classId: string | null;
  studentId: string | null;
  teacherId: string | null;
  activeStudent: StudentSummary | null;
}

const EMPTY_SCOPE: ViewerScope = { role: null, classId: null, studentId: null, teacherId: null, activeStudent: null };

export function resolveViewerScope(state: AuthState): ViewerScope {
  const { profile } = state;
  if (!profile) return EMPTY_SCOPE;

  switch (profile.role) {
    case 'student':
      return { ...EMPTY_SCOPE, role: 'student', classId: profile.class_id, studentId: profile.id };
    case 'parent': {
      const child = state.students.find((student) => student.id === state.activeStudentId) ?? null;
      return {
        ...EMPTY_SCOPE,
        role: 'parent',
        classId: child?.class_id ?? null,
        studentId: child?.id ?? null,
        activeStudent: child,
      };
    }
    case 'teacher':
      return { ...EMPTY_SCOPE, role: 'teacher', teacherId: profile.id };
    case 'admin':
    case 'superadmin':
      return { ...EMPTY_SCOPE, role: profile.role };
  }
}
