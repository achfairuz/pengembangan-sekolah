import type {
  AssessmentKind,
  AssessmentStatus,
  QuestionType,
  AnnouncementAudience,
  AnnouncementCategory,
  AttendanceStatus,
  CalendarEventType,
  UserRole,
} from '../types/domain';

/** Judul umum saat pengaturan sekolah belum dimuat / belum diisi admin. */
export const GENERIC_APP_TITLE = 'Sistem Informasi Sekolah';

/** Nada warna semantik — dipetakan ke warna di masing-masing platform. */
export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface Option<T extends string | number> {
  value: T;
  label: string;
}

const toOptions = <T extends string>(values: readonly T[], labels: Record<T, string>): Option<T>[] =>
  values.map((value) => ({ value, label: labels[value] }));

export const ROLE_LABELS: Record<UserRole, string> = {
  superadmin: 'Super Admin',
  admin: 'Admin',
  teacher: 'Guru',
  student: 'Siswa',
  parent: 'Orang Tua',
};

export const ROLE_OPTIONS: Option<UserRole>[] = (['superadmin', 'admin', 'teacher', 'student', 'parent'] as const).map((value) => ({
  value,
  label: ROLE_LABELS[value],
}));

export const ROLE_TONES: Record<UserRole, Tone> = {
  superadmin: 'danger',
  admin: 'primary',
  teacher: 'info',
  student: 'success',
  parent: 'warning',
};

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: 'Hadir',
  permit: 'Izin',
  sick: 'Sakit',
  absent: 'Alpa',
};

export const ATTENDANCE_TONES: Record<AttendanceStatus, Tone> = {
  present: 'success',
  permit: 'info',
  sick: 'warning',
  absent: 'danger',
};

export const ATTENDANCE_OPTIONS = toOptions(['present', 'permit', 'sick', 'absent'] as const, ATTENDANCE_LABELS);

export const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  all: 'Semua',
  teacher: 'Guru',
  student: 'Siswa',
  parent: 'Orang Tua',
};

export const AUDIENCE_OPTIONS = toOptions(['all', 'student', 'parent', 'teacher'] as const, AUDIENCE_LABELS);

export const ANNOUNCEMENT_CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  general: 'Umum',
  academic: 'Akademik',
  holiday: 'Libur',
  event: 'Kegiatan',
  urgent: 'Penting',
};

export const ANNOUNCEMENT_CATEGORY_TONES: Record<AnnouncementCategory, Tone> = {
  general: 'neutral',
  academic: 'info',
  holiday: 'success',
  event: 'primary',
  urgent: 'danger',
};

export const ANNOUNCEMENT_CATEGORY_OPTIONS = toOptions(
  ['general', 'academic', 'event', 'urgent', 'holiday'] as const,
  ANNOUNCEMENT_CATEGORY_LABELS,
);

export const CALENDAR_EVENT_LABELS: Record<CalendarEventType, string> = {
  holiday: 'Libur',
  exam: 'Ujian',
  event: 'Kegiatan',
  other: 'Lainnya',
};

export const CALENDAR_EVENT_TONES: Record<CalendarEventType, Tone> = {
  holiday: 'danger',
  exam: 'warning',
  event: 'primary',
  other: 'neutral',
};

export const CALENDAR_EVENT_OPTIONS = toOptions(['holiday', 'exam', 'event', 'other'] as const, CALENDAR_EVENT_LABELS);

export const ASSESSMENT_KIND_LABELS: Record<AssessmentKind, string> = {
  quiz: 'Kuis',
  daily_test: 'Ulangan Harian',
  exam: 'Ujian',
};

export const ASSESSMENT_STATUS_LABELS: Record<AssessmentStatus, string> = {
  draft: 'Draft',
  published: 'Terbit',
  closed: 'Ditutup',
};

export const ASSESSMENT_STATUS_TONES: Record<AssessmentStatus, Tone> = { draft: 'neutral', published: 'success', closed: 'danger' };

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: 'Pilihan ganda',
  multiple_choice: 'Pilihan ganda kompleks',
  true_false: 'Benar / Salah',
  short_answer: 'Isian singkat',
  essay: 'Esai',
};

export const QUESTION_TYPE_OPTIONS = toOptions(
  ['single_choice', 'multiple_choice', 'true_false', 'short_answer', 'essay'] as const,
  QUESTION_TYPE_LABELS,
);

/** Indeks 1-7 mengikuti ISO (1 = Senin). */
export const DAY_LABELS: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

export const SCHOOL_DAY_OPTIONS: Option<number>[] = [1, 2, 3, 4, 5, 6].map((value) => ({
  value,
  label: DAY_LABELS[value] ?? '',
}));

export const SEMESTER_OPTIONS: Option<number>[] = [
  { value: 1, label: 'Semester Ganjil' },
  { value: 2, label: 'Semester Genap' },
];

export const DUE_STATUS_META = {
  overdue: { label: 'Lewat tenggat', tone: 'danger' },
  today: { label: 'Hari ini', tone: 'warning' },
  soon: { label: 'Segera', tone: 'warning' },
  upcoming: { label: 'Mendatang', tone: 'info' },
} as const satisfies Record<string, { label: string; tone: Tone }>;
