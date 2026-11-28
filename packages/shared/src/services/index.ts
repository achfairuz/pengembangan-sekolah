import type { SchoolClient } from '../client';
import { createAcademicService } from './academic.service';
import { createAdminService } from './admin.service';
import { createAnnouncementService } from './announcement.service';
import { createAssignmentService } from './assignment.service';
import { createAttendanceService } from './attendance.service';
import { createAuthService } from './auth.service';
import { createExamService } from './exam.service';
import { createFinanceService } from './finance.service';
import { createGradeService } from './grade.service';
import { createProfileService } from './profile.service';
import { createSchoolService } from './school.service';
import { createSettingsService } from './settings.service';
import { createSystemService } from './system.service';

/**
 * Titik masuk tunggal akses data. Setiap platform cukup menyuntikkan
 * Supabase client-nya sendiri (browser cookie / AsyncStorage).
 */
export function createSchoolApi(db: SchoolClient) {
  return {
    auth: createAuthService(db),
    settings: createSettingsService(db),
    profiles: createProfileService(db),
    admin: createAdminService(db),
    academic: createAcademicService(db),
    school: createSchoolService(db),
    announcements: createAnnouncementService(db),
    assignments: createAssignmentService(db),
    attendances: createAttendanceService(db),
    grades: createGradeService(db),
    exams: createExamService(db),
    finance: createFinanceService(db),
    system: createSystemService(db),
  };
}

export type SchoolApi = ReturnType<typeof createSchoolApi>;

export * from './academic.service';
export * from './admin.service';
export * from './announcement.service';
export * from './assignment.service';
export * from './attendance.service';
export * from './auth.service';
export * from './exam.service';
export * from './finance.service';
export * from './grade.service';
export * from './profile.service';
export * from './school.service';
export * from './settings.service';
export * from './system.service';
