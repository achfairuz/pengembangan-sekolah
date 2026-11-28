import type { SchoolApi } from './services';
import type {
  AcademicPeriod,
  AssessmentFilter,
  AssignmentFilter,
  DateRange,
  ExamAttempt,
  GradeFilter,
  InvoiceFilter,
  ScheduleFilter,
  TicketStatus,
  UserRole,
} from './types/domain';

/**
 * Query key terpusat (format TanStack Query). Dipakai bersama oleh web & mobile
 * agar invalidasi cache konsisten.
 */
export const queryKeys = {
  settings: () => ['school-settings'] as const,
  profile: (id: string) => ['profile', id] as const,
  classes: { all: ['classes'] as const, detailed: ['classes', 'detailed'] as const },
  subjects: () => ['subjects'] as const,
  teacherSubjects: () => ['teacher-subjects'] as const,
  assessmentTypes: () => ['assessment-types'] as const,
  gradePredicates: () => ['grade-predicates'] as const,
  students: { all: ['students'] as const, byClass: (classId: string) => ['students', classId] as const },
  accounts: {
    all: ['accounts'] as const,
    byRole: (role: UserRole) => ['accounts', role] as const,
    everyone: ['accounts', 'everyone'] as const,
  },
  finance: {
    all: ['finance'] as const,
    feeTypes: () => ['finance', 'fee-types'] as const,
    invoices: (filter: InvoiceFilter) => ['finance', 'invoices', filter] as const,
    invoice: (id: string) => ['finance', 'invoice', id] as const,
    payments: (invoiceId: string) => ['finance', 'payments', invoiceId] as const,
    salaryProfiles: () => ['finance', 'salary-profiles'] as const,
    payrolls: (period: string) => ['finance', 'payrolls', period] as const,
    myPayrolls: (employeeId: string) => ['finance', 'my-payrolls', employeeId] as const,
    cash: (range: DateRange) => ['finance', 'cash', range] as const,
    ledger: (range: DateRange) => ['finance', 'ledger', range] as const,
    summary: (range: DateRange) => ['finance', 'summary', range] as const,
  },
  system: {
    auditLogs: () => ['system', 'audit-logs'] as const,
  },
  tickets: {
    all: ['tickets'] as const,
    mine: (userId: string) => ['tickets', 'mine', userId] as const,
    list: (status?: TicketStatus) => ['tickets', 'list', status ?? 'all'] as const,
  },
  parentLinks: () => ['parent-links'] as const,
  positions: () => ['positions'] as const,
  events: { all: ['events'] as const, range: (range?: DateRange) => ['events', range ?? 'all'] as const },
  reportCards: {
    all: ['report-cards'] as const,
    one: (studentId: string, period: AcademicPeriod) => ['report-cards', studentId, period] as const,
    many: (studentIds: string[], period: AcademicPeriod) => ['report-cards', 'many', studentIds, period] as const,
  },
  exams: {
    all: ['exams'] as const,
    list: (filter: AssessmentFilter) => ['exams', 'list', filter] as const,
    detail: (id: string) => ['exams', 'detail', id] as const,
    questions: (id: string) => ['exams', 'questions', id] as const,
    myAttempts: (studentId: string) => ['exams', 'my-attempts', studentId] as const,
    myAttempt: (assessmentId: string, studentId: string) => ['exams', 'my-attempt', assessmentId, studentId] as const,
    attempts: (id: string) => ['exams', 'attempts', id] as const,
    review: (attemptId: string) => ['exams', 'review', attemptId] as const,
  },
  schedules: {
    all: ['schedules'] as const,
    list: (filter: ScheduleFilter) => ['schedules', filter] as const,
  },
  announcements: {
    all: ['announcements'] as const,
    list: (limit?: number) => ['announcements', 'list', limit ?? 'all'] as const,
    detail: (id: string) => ['announcements', 'detail', id] as const,
  },
  assignments: {
    all: ['assignments'] as const,
    list: (filter: AssignmentFilter) => ['assignments', filter] as const,
  },
  attendances: {
    all: ['attendances'] as const,
    byStudent: (studentId: string) => ['attendances', 'student', studentId] as const,
    byStudentRange: (studentId: string, range: DateRange) => ['attendances', 'student', studentId, range] as const,
    byClassDate: (classId: string, date: string) => ['attendances', 'class', classId, date] as const,
  },
  grades: {
    all: ['grades'] as const,
    byStudent: (studentId: string, filter: GradeFilter) => ['grades', studentId, filter] as const,
  },
};

const RARELY_CHANGES = 10 * 60 * 1000;

/**
 * Pabrik query options `{ queryKey, queryFn }` — langsung bisa dipakai di `useQuery(...)`.
 * Parameter opsional yang kosong otomatis menonaktifkan query (`enabled: false`).
 */
export function createQueries(api: SchoolApi) {
  return {
    settings: () => ({ queryKey: queryKeys.settings(), queryFn: () => api.settings.get(), staleTime: RARELY_CHANGES }),

    classes: () => ({ queryKey: queryKeys.classes.all, queryFn: () => api.academic.listClasses() }),
    classesDetailed: () => ({ queryKey: queryKeys.classes.detailed, queryFn: () => api.academic.listClassesDetailed() }),
    subjects: () => ({ queryKey: queryKeys.subjects(), queryFn: () => api.academic.listSubjects() }),
    teacherSubjects: () => ({ queryKey: queryKeys.teacherSubjects(), queryFn: () => api.academic.listTeacherSubjects() }),
    assessmentTypes: () => ({
      queryKey: queryKeys.assessmentTypes(),
      queryFn: () => api.academic.listAssessmentTypes(),
      staleTime: RARELY_CHANGES,
    }),
    gradePredicates: () => ({
      queryKey: queryKeys.gradePredicates(),
      queryFn: () => api.academic.listGradePredicates(),
      staleTime: RARELY_CHANGES,
    }),

    students: (classId: string | null) => ({
      queryKey: queryKeys.students.byClass(classId ?? ''),
      queryFn: () => api.profiles.listStudentsByClass(classId ?? ''),
      enabled: Boolean(classId),
    }),

    accounts: (role: UserRole) => ({ queryKey: queryKeys.accounts.byRole(role), queryFn: () => api.admin.listAccounts(role) }),
    allAccounts: () => ({ queryKey: queryKeys.accounts.everyone, queryFn: () => api.admin.listAccounts() }),

    feeTypes: () => ({ queryKey: queryKeys.finance.feeTypes(), queryFn: () => api.finance.listFeeTypes() }),
    invoices: (filter: InvoiceFilter, enabled = true) => ({
      queryKey: queryKeys.finance.invoices(filter),
      queryFn: () => api.finance.listInvoices(filter),
      enabled,
    }),
    invoice: (id: string | null) => ({
      queryKey: queryKeys.finance.invoice(id ?? ''),
      queryFn: () => api.finance.getInvoice(id ?? ''),
      enabled: Boolean(id),
    }),
    payments: (invoiceId: string | null) => ({
      queryKey: queryKeys.finance.payments(invoiceId ?? ''),
      queryFn: () => api.finance.listPayments(invoiceId ?? ''),
      enabled: Boolean(invoiceId),
    }),
    salaryProfiles: () => ({ queryKey: queryKeys.finance.salaryProfiles(), queryFn: () => api.finance.listSalaryProfiles() }),
    payrolls: (period: string) => ({ queryKey: queryKeys.finance.payrolls(period), queryFn: () => api.finance.listPayrolls(period) }),
    myPayrolls: (employeeId: string | null) => ({
      queryKey: queryKeys.finance.myPayrolls(employeeId ?? ''),
      queryFn: () => api.finance.listMyPayrolls(employeeId ?? ''),
      enabled: Boolean(employeeId),
    }),
    cashTransactions: (range: DateRange) => ({ queryKey: queryKeys.finance.cash(range), queryFn: () => api.finance.listCashTransactions(range) }),
    ledger: (range: DateRange) => ({ queryKey: queryKeys.finance.ledger(range), queryFn: () => api.finance.listLedger(range) }),
    financeSummary: (range: DateRange) => ({ queryKey: queryKeys.finance.summary(range), queryFn: () => api.finance.getSummary(range) }),

    auditLogs: () => ({ queryKey: queryKeys.system.auditLogs(), queryFn: () => api.system.listAuditLogs() }),
    myTickets: (userId: string | null) => ({
      queryKey: queryKeys.tickets.mine(userId ?? ''),
      queryFn: () => api.system.listMyTickets(userId ?? ''),
      enabled: Boolean(userId),
    }),
    tickets: (status?: TicketStatus) => ({ queryKey: queryKeys.tickets.list(status), queryFn: () => api.system.listTickets(status) }),
    parentLinks: () => ({ queryKey: queryKeys.parentLinks(), queryFn: () => api.admin.listParentLinks() }),

    positions: () => ({ queryKey: queryKeys.positions(), queryFn: () => api.school.listPositions() }),
    events: (range?: DateRange) => ({ queryKey: queryKeys.events.range(range), queryFn: () => api.school.listEvents(range) }),
    reportCard: (studentId: string | null, period: AcademicPeriod) => ({
      queryKey: queryKeys.reportCards.one(studentId ?? '', period),
      queryFn: () => api.school.getReportCard(studentId ?? '', period.academicYear, period.semester),
      enabled: Boolean(studentId),
    }),

    reportCards: (studentIds: string[], period: AcademicPeriod) => ({
      queryKey: queryKeys.reportCards.many(studentIds, period),
      queryFn: () => api.school.listReportCards(studentIds, period.academicYear, period.semester),
      enabled: studentIds.length > 0,
    }),

    exams: (filter: AssessmentFilter, enabled = true) => ({
      queryKey: queryKeys.exams.list(filter),
      queryFn: () => api.exams.listAssessments(filter),
      enabled,
    }),
    exam: (id: string) => ({ queryKey: queryKeys.exams.detail(id), queryFn: () => api.exams.getAssessment(id), enabled: Boolean(id) }),
    examQuestions: (id: string) => ({
      queryKey: queryKeys.exams.questions(id),
      queryFn: () => api.exams.listQuestions(id),
      enabled: Boolean(id),
    }),
    myAttempts: (studentId: string | null) => ({
      queryKey: queryKeys.exams.myAttempts(studentId ?? ''),
      queryFn: () => api.exams.listMyAttempts(studentId ?? ''),
      enabled: Boolean(studentId),
    }),
    myAttempt: (assessmentId: string, studentId: string | null) => ({
      queryKey: queryKeys.exams.myAttempt(assessmentId, studentId ?? ''),
      queryFn: () => api.exams.getMyAttempt(assessmentId, studentId ?? ''),
      enabled: Boolean(assessmentId && studentId),
    }),
    examAttempts: (id: string) => ({
      queryKey: queryKeys.exams.attempts(id),
      queryFn: () => api.exams.listAttempts(id),
      enabled: Boolean(id),
    }),
    attemptReview: (attempt: ExamAttempt | null) => ({
      queryKey: queryKeys.exams.review(attempt?.id ?? ''),
      queryFn: () => (attempt ? api.exams.getAttemptReview(attempt) : Promise.resolve([])),
      enabled: Boolean(attempt),
    }),

    schedules: (filter: ScheduleFilter, enabled = true) => ({
      queryKey: queryKeys.schedules.list(filter),
      queryFn: () => api.academic.listSchedules(filter),
      enabled,
    }),

    announcements: (limit?: number) => ({
      queryKey: queryKeys.announcements.list(limit),
      queryFn: () => api.announcements.list({ limit }),
    }),

    announcement: (id: string) => ({
      queryKey: queryKeys.announcements.detail(id),
      queryFn: () => api.announcements.getById(id),
      enabled: Boolean(id),
    }),

    assignments: (filter: AssignmentFilter, enabled = true) => ({
      queryKey: queryKeys.assignments.list(filter),
      queryFn: () => api.assignments.list(filter),
      enabled,
    }),

    studentAttendances: (studentId: string | null) => ({
      queryKey: queryKeys.attendances.byStudent(studentId ?? ''),
      queryFn: () => api.attendances.listByStudent(studentId ?? ''),
      enabled: Boolean(studentId),
    }),

    studentAttendancesInRange: (studentId: string | null, range: DateRange) => ({
      queryKey: queryKeys.attendances.byStudentRange(studentId ?? '', range),
      queryFn: () => api.attendances.listByStudentInRange(studentId ?? '', range),
      enabled: Boolean(studentId),
    }),

    classAttendances: (classId: string | null, date: string) => ({
      queryKey: queryKeys.attendances.byClassDate(classId ?? '', date),
      queryFn: () => api.attendances.listByClassAndDate(classId ?? '', date),
      enabled: Boolean(classId),
    }),

    studentGrades: (studentId: string | null, filter: GradeFilter = {}) => ({
      queryKey: queryKeys.grades.byStudent(studentId ?? '', filter),
      queryFn: () => api.grades.listByStudent(studentId ?? '', filter),
      enabled: Boolean(studentId),
    }),
  };
}

export type SchoolQueries = ReturnType<typeof createQueries>;
