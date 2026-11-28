import type { Database } from './database';

type PublicSchema = Database['public'];

// ---------- Helper generik ----------
export type TableName = keyof PublicSchema['Tables'];
export type TableRow<T extends TableName> = PublicSchema['Tables'][T]['Row'];
export type TableInsert<T extends TableName> = PublicSchema['Tables'][T]['Insert'];
export type TableUpdate<T extends TableName> = PublicSchema['Tables'][T]['Update'];
export type EnumValue<E extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][E];

// ---------- Enum ----------
export type UserRole = EnumValue<'user_role'>;
export type AttendanceStatus = EnumValue<'attendance_status'>;
export type AnnouncementAudience = EnumValue<'announcement_audience'>;
export type AnnouncementCategory = EnumValue<'announcement_category'>;
export type CalendarEventType = EnumValue<'calendar_event_type'>;

// ---------- Entitas ----------
export type Profile = TableRow<'profiles'>;
export type SchoolClass = TableRow<'classes'>;
export type Subject = TableRow<'subjects'>;
export type Schedule = TableRow<'schedules'>;
export type Announcement = TableRow<'announcements'>;
export type Assignment = TableRow<'assignments'>;
export type Attendance = TableRow<'attendances'>;
export type Grade = TableRow<'grades'>;
export type SchoolSettings = TableRow<'school_settings'>;
export type AssessmentType = TableRow<'assessment_types'>;
export type GradePredicate = TableRow<'grade_predicates'>;
export type Position = TableRow<'positions'>;
export type CalendarEvent = TableRow<'calendar_events'>;
export type ReportCard = TableRow<'report_cards'>;
export type TeacherSubject = TableRow<'teacher_subjects'>;
export type FeeType = TableRow<'fee_types'>;
export type Invoice = TableRow<'invoices'>;
export type Payment = TableRow<'payments'>;
export type SalaryProfile = TableRow<'salary_profiles'>;
export type Payroll = TableRow<'payrolls'>;
export type CashTransaction = TableRow<'cash_transactions'>;
export type LedgerEntry = PublicSchema['Views']['finance_ledger']['Row'];
export type SupportTicket = TableRow<'support_tickets'>;
export type AuditLog = TableRow<'audit_logs'>;

export type BillingCycle = FeeType['billing_cycle'];
export type InvoiceStatus = Invoice['status'];
export type PaymentMethod = Payment['method'];
export type PayrollStatus = Payroll['status'];
export type CashFlowType = CashTransaction['type'];
export type TicketCategory = SupportTicket['category'];
export type TicketStatus = SupportTicket['status'];

/** Periode akademik aktif (dari pengaturan sekolah). */
export interface AcademicPeriod {
  academicYear: string;
  semester: number;
}

// ---------- Referensi ringkas (hasil join) ----------
export type PersonRef = Pick<Profile, 'id' | 'full_name'>;
export type ClassRef = Pick<SchoolClass, 'id' | 'name'>;
export type SubjectRef = Pick<Subject, 'id' | 'name' | 'code'>;
export type AssessmentTypeRef = Pick<AssessmentType, 'id' | 'code' | 'name' | 'weight'>;

export type ProfileWithClass = Profile & { class: ClassRef | null };

export type StudentSummary = Pick<Profile, 'id' | 'full_name' | 'identity_number' | 'class_id'> & {
  class: ClassRef | null;
};

export type ClassWithHomeroom = SchoolClass & { homeroom_teacher: PersonRef | null };

export type ScheduleWithRelations = Schedule & {
  subject: SubjectRef | null;
  class: ClassRef | null;
  teacher: PersonRef | null;
};

export type AnnouncementWithAuthor = Announcement & { author: PersonRef | null };

export type AssignmentWithRelations = Assignment & {
  subject: Pick<Subject, 'id' | 'name'> | null;
  class: ClassRef | null;
  teacher: PersonRef | null;
};

export type GradeWithRelations = Grade & {
  subject: SubjectRef | null;
  assessment_type: AssessmentTypeRef | null;
};

export type PositionWithHolder = Position & { holder: (PersonRef & Pick<Profile, 'identity_number'>) | null };

/** Akun lengkap untuk halaman admin (profil + email dari auth). */
export type AccountSummary = ProfileWithClass & { email: string | null; last_sign_in_at: string | null };

// ---------- Keuangan ----------
export type StudentRef = PersonRef & Pick<Profile, 'identity_number' | 'class_id'> & { class: ClassRef | null };
export type InvoiceWithRelations = Invoice & {
  student: StudentRef | null;
  fee_type: Pick<FeeType, 'id' | 'code' | 'name' | 'billing_cycle'> | null;
};
export type PaymentWithReceiver = Payment & { received_by_profile: PersonRef | null };
export type PayrollWithEmployee = Payroll & { employee: (PersonRef & Pick<Profile, 'identity_number' | 'role'>) | null };
export type SalaryProfileWithEmployee = SalaryProfile & { employee: (PersonRef & Pick<Profile, 'identity_number' | 'role'>) | null };
export type SupportTicketWithPeople = SupportTicket & {
  reporter: (PersonRef & Pick<Profile, 'role'>) | null;
  handler: PersonRef | null;
};
export type AuditLogWithActor = AuditLog & { actor: (PersonRef & Pick<Profile, 'role'>) | null };

export interface InvoiceFilter {
  studentId?: string;
  classId?: string;
  feeTypeId?: string;
  status?: InvoiceStatus | 'outstanding';
}

export interface FinanceSummary {
  income: number;
  expense: number;
  balance: number;
  /** Total tagihan yang belum dibayar (semua periode). */
  outstanding: number;
  /** Pemasukan & pengeluaran per kategori pada rentang terpilih. */
  byCategory: { type: CashFlowType; category: string; amount: number }[];
}

export interface FeeTypeInput {
  code: string;
  name: string;
  billingCycle: BillingCycle;
  defaultAmount: number;
  description?: string;
  isActive: boolean;
}

export interface InvoiceInput {
  studentId: string;
  feeTypeId: string;
  period: string;
  title: string;
  amount: number;
  discount: number;
  dueDate: string | null;
  note?: string;
}

/** Buat tagihan massal: satu jenis biaya untuk banyak siswa dan (opsional) beberapa periode. */
export interface InvoiceBatchInput {
  feeTypeId: string;
  studentIds: string[];
  periods: { period: string; title: string; dueDate: string | null }[];
  amount: number;
}

export interface PaymentInput {
  invoiceId: string;
  amount: number;
  paidAt: string;
  method: PaymentMethod;
  note?: string;
}

export interface SalaryProfileInput {
  employeeId: string;
  baseSalary: number;
  allowance: number;
  bankName?: string;
  bankAccount?: string;
}

export interface PayrollInput {
  baseSalary: number;
  allowance: number;
  bonus: number;
  deduction: number;
  note?: string;
}

export interface CashTransactionInput {
  type: CashFlowType;
  category: string;
  amount: number;
  transactionDate: string;
  description: string;
  reference?: string;
}

// ---------- Super admin & kendala ----------
export interface SupportTicketInput {
  category: TicketCategory;
  subject: string;
  description: string;
}

export interface TicketResponseInput {
  status: TicketStatus;
  response: string;
}

// ---------- Input (camelCase, dipakai oleh form di aplikasi) ----------
export interface SignInInput {
  email: string;
  password: string;
}

export interface ProfileUpdateInput {
  fullName: string;
  phone?: string;
}

export interface AnnouncementInput {
  title: string;
  content: string;
  audience: AnnouncementAudience;
  category: AnnouncementCategory;
  isPinned?: boolean;
  /** Wajib untuk kategori "holiday": rentang libur, otomatis masuk kalender. */
  holiday?: { startDate: string; endDate: string };
}

export interface AssignmentInput {
  classId: string;
  subjectId: string;
  title: string;
  description?: string;
  dueAt: string; // ISO string
}

export interface AttendanceEntry {
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

export interface AttendanceBatchInput {
  classId: string;
  date: string; // YYYY-MM-DD
  entries: AttendanceEntry[];
}

export interface GradeEntry {
  studentId: string;
  score: number;
}

export interface GradeBatchInput {
  subjectId: string;
  assessmentTypeId: string;
  semester: number;
  academicYear: string;
  description?: string;
  entries: GradeEntry[];
}

export interface CreateAccountInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  identityNumber?: string;
  classId?: string | null;
  phone?: string;
}

export interface AccountProfileInput {
  fullName: string;
  identityNumber?: string;
  classId?: string | null;
  phone?: string;
}

export interface ClassInput {
  name: string;
  gradeLevel: number;
  academicYear: string;
  homeroomTeacherId?: string | null;
}

export interface SubjectInput {
  code: string;
  name: string;
  category: string;
  kkm: number;
}

export interface AssessmentTypeInput {
  code: string;
  name: string;
  weight: number;
  sortOrder: number;
}

export interface ScheduleInput {
  classId: string;
  subjectId: string;
  teacherId?: string | null;
  dayOfWeek: number;
  startTime: string; // HH:MM
  endTime: string;
  room?: string;
}

export interface CalendarEventInput {
  title: string;
  description?: string;
  type: CalendarEventType;
  startDate: string;
  endDate: string;
}

export interface PositionInput {
  name: string;
  parentId?: string | null;
  holderId?: string | null;
  sortOrder?: number;
}

export interface ReportCardInput {
  studentId: string;
  academicYear: string;
  semester: number;
  homeroomNote?: string;
  publish: boolean;
}

export interface SchoolSettingsInput {
  appName: string;
  schoolName: string;
  address?: string;
  phone?: string;
  email?: string;
  academicYear: string;
  semester: number;
  /** Petunjuk pembayaran (rekening, jam loket TU) yang tampil di halaman tagihan. */
  paymentInfo?: string;
}

// ---------- Filter ----------
export interface ScheduleFilter {
  classId?: string | null;
  teacherId?: string | null;
  dayOfWeek?: number;
}

export interface AssignmentFilter {
  classId?: string | null;
  teacherId?: string | null;
  limit?: number;
}

export interface GradeFilter {
  semester?: number;
  academicYear?: string;
}

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string;
}

// =====================================================================
// Kuis, ulangan & ujian online
// =====================================================================
export type AssessmentKind = EnumValue<'assessment_kind'>;
export type AssessmentStatus = EnumValue<'assessment_status'>;
export type QuestionType = EnumValue<'question_type'>;
export type AttemptStatus = EnumValue<'attempt_status'>;
export type OnlineAssessment = TableRow<'online_assessments'>;
export type ExamAttempt = TableRow<'exam_attempts'>;

export interface QuestionOption {
  id: string; // "A", "B", ...
  text: string;
}

/** Soal lengkap untuk guru/admin, termasuk kunci jawaban. */
export interface QuestionWithKey {
  id: string;
  assessmentId: string;
  type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  points: number;
  sortOrder: number;
  /** Kunci: ["A"], ["A","C"], ["TRUE"], ["jawaban", "alternatif"], [] untuk esai. */
  answer: string[];
  explanation: string | null;
}

/** Soal yang diterima siswa saat ujian (tanpa kunci, sudah diacak). */
export interface AttemptQuestion {
  no: number;
  id: string;
  type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  points: number;
  answer: string[];
}

export type OnlineAssessmentWithRelations = OnlineAssessment & {
  class: ClassRef | null;
  subject: SubjectRef | null;
  author: PersonRef | null;
};

export type ExamAttemptWithStudent = ExamAttempt & {
  student: (PersonRef & Pick<Profile, 'identity_number'>) | null;
};

/** Jawaban satu soal pada sesi siswa, untuk halaman koreksi guru. */
export interface AttemptAnswerReview {
  question: QuestionWithKey;
  answer: string[];
  isCorrect: boolean | null;
  pointsAwarded: number | null;
}

export interface ViolationResult {
  violations: number;
  max: number;
  submitted: boolean;
}

export interface OnlineAssessmentInput {
  kind: AssessmentKind;
  status: AssessmentStatus;
  title: string;
  instructions?: string;
  classId: string;
  subjectId: string;
  authorId?: string | null;
  assessmentTypeId?: string | null;
  academicYear: string;
  semester: number;
  startAt: string; // ISO
  endAt: string; // ISO
  durationMinutes: number;
  questionsPerAttempt?: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  maxViolations: number;
  showScore: boolean;
}

export interface QuestionInput {
  type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  points: number;
  answer: string[];
  explanation?: string;
  sortOrder?: number;
}

export interface AssessmentFilter {
  classId?: string | null;
  /** Ujian yang dibuat atau disusun soalnya oleh guru ini. */
  teacherId?: string | null;
}
