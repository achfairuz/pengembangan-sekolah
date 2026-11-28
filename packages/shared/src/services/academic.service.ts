import type { SchoolClient } from '../client';
import type {
  AssessmentType,
  AssessmentTypeInput,
  ClassInput,
  ClassWithHomeroom,
  GradePredicate,
  ScheduleFilter,
  ScheduleInput,
  ScheduleWithRelations,
  SchoolClass,
  Subject,
  SubjectInput,
  TeacherSubject,
} from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';

const SCHEDULE_SELECT =
  '*, subject:subjects!schedules_subject_id_fkey(id, name, code), class:classes!schedules_class_id_fkey(id, name), teacher:profiles!schedules_teacher_id_fkey(id, full_name)';
const CLASS_SELECT = '*, homeroom_teacher:profiles!classes_homeroom_teacher_id_fkey(id, full_name)';

const toClassRow = (input: ClassInput) => ({
  name: input.name.trim(),
  grade_level: input.gradeLevel,
  academic_year: input.academicYear.trim(),
  homeroom_teacher_id: input.homeroomTeacherId || null,
});

const toSubjectRow = (input: SubjectInput) => ({
  code: input.code.trim().toUpperCase(),
  name: input.name.trim(),
  category: input.category.trim(),
  kkm: input.kkm,
});

const toScheduleRow = (input: ScheduleInput) => ({
  class_id: input.classId,
  subject_id: input.subjectId,
  teacher_id: input.teacherId || null,
  day_of_week: input.dayOfWeek,
  start_time: input.startTime,
  end_time: input.endTime,
  room: input.room?.trim() || null,
});

const toAssessmentRow = (input: AssessmentTypeInput) => ({
  code: input.code.trim().toUpperCase(),
  name: input.name.trim(),
  weight: input.weight,
  sort_order: input.sortOrder,
});

/** Data master akademik: kelas, mapel, jadwal, jenis penilaian, predikat, guru pengampu. */
export function createAcademicService(db: SchoolClient) {
  return {
    // ----- Kelas -----
    async listClasses(): Promise<SchoolClass[]> {
      return unwrap(await db.from('classes').select('*').order('grade_level').order('name'));
    },
    async listClassesDetailed(): Promise<ClassWithHomeroom[]> {
      return unwrap(await db.from('classes').select(CLASS_SELECT).order('grade_level').order('name'));
    },
    async createClass(input: ClassInput): Promise<void> {
      assertOk(await db.from('classes').insert(toClassRow(input)));
    },
    async updateClass(id: string, input: ClassInput): Promise<void> {
      assertOk(await db.from('classes').update(toClassRow(input)).eq('id', id));
    },
    async removeClass(id: string): Promise<void> {
      assertOk(await db.from('classes').delete().eq('id', id));
    },

    // ----- Mata pelajaran -----
    async listSubjects(): Promise<Subject[]> {
      return unwrap(await db.from('subjects').select('*').order('category').order('name'));
    },
    async createSubject(input: SubjectInput): Promise<void> {
      assertOk(await db.from('subjects').insert(toSubjectRow(input)));
    },
    async updateSubject(id: string, input: SubjectInput): Promise<void> {
      assertOk(await db.from('subjects').update(toSubjectRow(input)).eq('id', id));
    },
    async removeSubject(id: string): Promise<void> {
      assertOk(await db.from('subjects').delete().eq('id', id));
    },

    // ----- Guru pengampu -----
    async listTeacherSubjects(): Promise<TeacherSubject[]> {
      return unwrap(await db.from('teacher_subjects').select('*'));
    },
    /** Ganti seluruh mapel yang diampu seorang guru. */
    async setTeacherSubjects(teacherId: string, subjectIds: string[]): Promise<void> {
      assertOk(await db.from('teacher_subjects').delete().eq('teacher_id', teacherId));
      if (subjectIds.length === 0) return;
      assertOk(
        await db.from('teacher_subjects').insert(subjectIds.map((subjectId) => ({ teacher_id: teacherId, subject_id: subjectId }))),
      );
    },

    // ----- Jenis penilaian & predikat -----
    async listAssessmentTypes(): Promise<AssessmentType[]> {
      return unwrap(await db.from('assessment_types').select('*').order('sort_order'));
    },
    async createAssessmentType(input: AssessmentTypeInput): Promise<void> {
      assertOk(await db.from('assessment_types').insert(toAssessmentRow(input)));
    },
    async updateAssessmentType(id: string, input: AssessmentTypeInput): Promise<void> {
      assertOk(await db.from('assessment_types').update(toAssessmentRow(input)).eq('id', id));
    },
    async removeAssessmentType(id: string): Promise<void> {
      assertOk(await db.from('assessment_types').delete().eq('id', id));
    },
    async listGradePredicates(): Promise<GradePredicate[]> {
      return unwrap(await db.from('grade_predicates').select('*').order('min_score', { ascending: false }));
    },

    // ----- Jadwal -----
    async listSchedules(filter: ScheduleFilter = {}): Promise<ScheduleWithRelations[]> {
      let query = db.from('schedules').select(SCHEDULE_SELECT);
      if (filter.classId) query = query.eq('class_id', filter.classId);
      if (filter.teacherId) query = query.eq('teacher_id', filter.teacherId);
      if (filter.dayOfWeek) query = query.eq('day_of_week', filter.dayOfWeek);
      return unwrap(await query.order('day_of_week').order('start_time'));
    },
    async createSchedule(input: ScheduleInput): Promise<void> {
      assertOk(await db.from('schedules').insert(toScheduleRow(input)));
    },
    async updateSchedule(id: string, input: ScheduleInput): Promise<void> {
      assertOk(await db.from('schedules').update(toScheduleRow(input)).eq('id', id));
    },
    async removeSchedule(id: string): Promise<void> {
      assertOk(await db.from('schedules').delete().eq('id', id));
    },
  };
}

export type AcademicService = ReturnType<typeof createAcademicService>;
