import type {
  AnnouncementInput,
  AssessmentTypeInput,
  AssignmentInput,
  CalendarEventInput,
  CashTransactionInput,
  FeeTypeInput,
  InvoiceInput,
  PaymentInput,
  PayrollInput,
  SalaryProfileInput,
  SupportTicketInput,
  ClassInput,
  CreateAccountInput,
  OnlineAssessmentInput,
  PositionInput,
  ProfileUpdateInput,
  ScheduleInput,
  SchoolSettingsInput,
  SignInInput,
  SubjectInput,
} from './types/domain';

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export interface ValidationResult<T> {
  isValid: boolean;
  errors: FieldErrors<T>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s]{8,16}$/;
const ACADEMIC_YEAR_PATTERN = /^\d{4}\/\d{4}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const MIN_PASSWORD_LENGTH = 8;

function toResult<T>(errors: FieldErrors<T>): ValidationResult<T> {
  return { isValid: Object.keys(errors).length === 0, errors };
}

const isBlank = (value: string | undefined | null) => !value || value.trim() === '';
const isValidPhone = (value?: string) => isBlank(value) || PHONE_PATTERN.test((value ?? '').trim());
const isScore = (value: number) => Number.isFinite(value) && value >= 0 && value <= 100;

export function validateSignIn(input: SignInInput): ValidationResult<SignInInput> {
  const errors: FieldErrors<SignInInput> = {};
  if (isBlank(input.email)) errors.email = 'Email wajib diisi.';
  else if (!EMAIL_PATTERN.test(input.email.trim())) errors.email = 'Format email tidak valid.';
  if (isBlank(input.password)) errors.password = 'Kata sandi wajib diisi.';
  return toResult(errors);
}

export function validateAnnouncement(input: AnnouncementInput): ValidationResult<AnnouncementInput> {
  const errors: FieldErrors<AnnouncementInput> = {};
  if (input.title.trim().length < 3) errors.title = 'Judul minimal 3 karakter.';
  if (input.title.trim().length > 200) errors.title = 'Judul maksimal 200 karakter.';
  if (input.content.trim().length < 10) errors.content = 'Isi pengumuman minimal 10 karakter.';
  if (input.category === 'holiday') {
    const { startDate = '', endDate = '' } = input.holiday ?? {};
    if (!DATE_PATTERN.test(startDate) || !DATE_PATTERN.test(endDate)) errors.holiday = 'Isi tanggal mulai dan selesai libur.';
    else if (endDate < startDate) errors.holiday = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
  }
  return toResult(errors);
}

export function validateAssignment(input: AssignmentInput): ValidationResult<AssignmentInput> {
  const errors: FieldErrors<AssignmentInput> = {};
  if (isBlank(input.classId)) errors.classId = 'Pilih kelas.';
  if (isBlank(input.subjectId)) errors.subjectId = 'Pilih mata pelajaran.';
  if (input.title.trim().length < 3) errors.title = 'Judul minimal 3 karakter.';
  if (isBlank(input.dueAt) || Number.isNaN(new Date(input.dueAt).getTime())) errors.dueAt = 'Tentukan tenggat.';
  return toResult(errors);
}

export function validateProfileUpdate(input: ProfileUpdateInput): ValidationResult<ProfileUpdateInput> {
  const errors: FieldErrors<ProfileUpdateInput> = {};
  if (input.fullName.trim().length < 3) errors.fullName = 'Nama minimal 3 karakter.';
  if (!isValidPhone(input.phone)) errors.phone = 'Nomor telepon tidak valid.';
  return toResult(errors);
}

export interface PasswordInput {
  password: string;
  confirmPassword: string;
}

export function validatePassword(input: PasswordInput): ValidationResult<PasswordInput> {
  const errors: FieldErrors<PasswordInput> = {};
  if (input.password.length < MIN_PASSWORD_LENGTH) errors.password = `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
  if (input.password !== input.confirmPassword) errors.confirmPassword = 'Konfirmasi kata sandi tidak sama.';
  return toResult(errors);
}

/** `requirePassword` false saat mengedit akun yang sudah ada. */
export function validateAccount(input: CreateAccountInput, requirePassword = true): ValidationResult<CreateAccountInput> {
  const errors: FieldErrors<CreateAccountInput> = {};
  if (input.fullName.trim().length < 3) errors.fullName = 'Nama minimal 3 karakter.';
  if (requirePassword) {
    if (!EMAIL_PATTERN.test(input.email.trim())) errors.email = 'Format email tidak valid.';
    if (input.password.length < MIN_PASSWORD_LENGTH) errors.password = `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
  }
  if (input.role === 'student' && isBlank(input.classId)) errors.classId = 'Pilih kelas siswa.';
  if (!isValidPhone(input.phone)) errors.phone = 'Nomor telepon tidak valid.';
  return toResult(errors);
}

export function validateClass(input: ClassInput): ValidationResult<ClassInput> {
  const errors: FieldErrors<ClassInput> = {};
  if (input.name.trim().length < 2) errors.name = 'Nama kelas wajib diisi.';
  if (!Number.isInteger(input.gradeLevel) || input.gradeLevel < 1 || input.gradeLevel > 12) errors.gradeLevel = 'Tingkat 1 - 12.';
  if (!ACADEMIC_YEAR_PATTERN.test(input.academicYear.trim())) errors.academicYear = 'Format tahun ajaran: 2026/2027.';
  return toResult(errors);
}

export function validateSubject(input: SubjectInput): ValidationResult<SubjectInput> {
  const errors: FieldErrors<SubjectInput> = {};
  if (input.code.trim().length < 2) errors.code = 'Kode minimal 2 karakter.';
  if (input.name.trim().length < 3) errors.name = 'Nama mapel minimal 3 karakter.';
  if (isBlank(input.category)) errors.category = 'Kelompok mapel wajib diisi.';
  if (!isScore(input.kkm)) errors.kkm = 'KKM 0 - 100.';
  return toResult(errors);
}

export function validateAssessmentType(input: AssessmentTypeInput): ValidationResult<AssessmentTypeInput> {
  const errors: FieldErrors<AssessmentTypeInput> = {};
  if (input.code.trim().length < 2) errors.code = 'Kode minimal 2 karakter.';
  if (input.name.trim().length < 3) errors.name = 'Nama minimal 3 karakter.';
  if (!Number.isFinite(input.weight) || input.weight < 0) errors.weight = 'Bobot tidak boleh negatif.';
  return toResult(errors);
}

export function validateSchedule(input: ScheduleInput): ValidationResult<ScheduleInput> {
  const errors: FieldErrors<ScheduleInput> = {};
  if (isBlank(input.classId)) errors.classId = 'Pilih kelas.';
  if (isBlank(input.subjectId)) errors.subjectId = 'Pilih mata pelajaran.';
  if (!TIME_PATTERN.test(input.startTime)) errors.startTime = 'Format jam HH:MM.';
  if (!TIME_PATTERN.test(input.endTime)) errors.endTime = 'Format jam HH:MM.';
  else if (input.endTime <= input.startTime) errors.endTime = 'Jam selesai harus setelah jam mulai.';
  return toResult(errors);
}

export function validateCalendarEvent(input: CalendarEventInput): ValidationResult<CalendarEventInput> {
  const errors: FieldErrors<CalendarEventInput> = {};
  if (input.title.trim().length < 3) errors.title = 'Judul minimal 3 karakter.';
  if (!DATE_PATTERN.test(input.startDate)) errors.startDate = 'Tanggal mulai wajib diisi.';
  if (!DATE_PATTERN.test(input.endDate)) errors.endDate = 'Tanggal selesai wajib diisi.';
  else if (input.endDate < input.startDate) errors.endDate = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
  return toResult(errors);
}

export function validatePosition(input: PositionInput): ValidationResult<PositionInput> {
  const errors: FieldErrors<PositionInput> = {};
  if (input.name.trim().length < 3) errors.name = 'Nama jabatan minimal 3 karakter.';
  return toResult(errors);
}

export function validateOnlineAssessment(input: OnlineAssessmentInput): ValidationResult<OnlineAssessmentInput> {
  const errors: FieldErrors<OnlineAssessmentInput> = {};
  if (input.title.trim().length < 3) errors.title = 'Judul minimal 3 karakter.';
  if (isBlank(input.classId)) errors.classId = 'Pilih kelas.';
  if (isBlank(input.subjectId)) errors.subjectId = 'Pilih mata pelajaran.';
  if (input.kind === 'exam' && isBlank(input.authorId)) errors.authorId = 'Pilih guru penyusun soal.';
  const start = new Date(input.startAt).getTime();
  const end = new Date(input.endAt).getTime();
  if (Number.isNaN(start)) errors.startAt = 'Tentukan waktu mulai.';
  if (Number.isNaN(end)) errors.endAt = 'Tentukan waktu selesai.';
  else if (end <= start) errors.endAt = 'Waktu selesai harus setelah waktu mulai.';
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 1 || input.durationMinutes > 600)
    errors.durationMinutes = 'Durasi 1 - 600 menit.';
  if (input.questionsPerAttempt !== null && input.questionsPerAttempt !== undefined && input.questionsPerAttempt < 1)
    errors.questionsPerAttempt = 'Minimal 1 soal.';
  if (!Number.isInteger(input.maxViolations) || input.maxViolations < 1 || input.maxViolations > 20)
    errors.maxViolations = 'Batas pelanggaran 1 - 20.';
  return toResult(errors);
}

export function validateSchoolSettings(input: SchoolSettingsInput): ValidationResult<SchoolSettingsInput> {
  const errors: FieldErrors<SchoolSettingsInput> = {};
  if (input.appName.trim().length < 2) errors.appName = 'Nama aplikasi wajib diisi.';
  if (input.schoolName.trim().length < 3) errors.schoolName = 'Nama sekolah wajib diisi.';
  if (!ACADEMIC_YEAR_PATTERN.test(input.academicYear.trim())) errors.academicYear = 'Format tahun ajaran: 2026/2027.';
  if (!isValidPhone(input.phone)) errors.phone = 'Nomor telepon tidak valid.';
  if (!isBlank(input.email) && !EMAIL_PATTERN.test((input.email ?? '').trim())) errors.email = 'Format email tidak valid.';
  return toResult(errors);
}

// ---------- Keuangan ----------
const isMoney = (value: number) => Number.isFinite(value) && value >= 0;
const isPositiveMoney = (value: number) => Number.isFinite(value) && value > 0;

export function validateFeeType(input: FeeTypeInput): ValidationResult<FeeTypeInput> {
  const errors: FieldErrors<FeeTypeInput> = {};
  if (!/^[A-Za-z0-9_-]{2,12}$/.test(input.code.trim())) errors.code = 'Kode 2-12 huruf/angka, tanpa spasi.';
  if (input.name.trim().length < 3) errors.name = 'Nama biaya minimal 3 karakter.';
  if (!isMoney(input.defaultAmount)) errors.defaultAmount = 'Nominal tidak valid.';
  return toResult(errors);
}

export function validateInvoice(input: InvoiceInput, paidAmount = 0): ValidationResult<InvoiceInput> {
  const errors: FieldErrors<InvoiceInput> = {};
  if (isBlank(input.studentId)) errors.studentId = 'Pilih siswa.';
  if (isBlank(input.feeTypeId)) errors.feeTypeId = 'Pilih jenis biaya.';
  if (input.title.trim().length < 3) errors.title = 'Judul tagihan minimal 3 karakter.';
  if (!isPositiveMoney(input.amount)) errors.amount = 'Nominal harus lebih dari 0.';
  if (!isMoney(input.discount)) errors.discount = 'Potongan tidak valid.';
  else if (input.discount > input.amount) errors.discount = 'Potongan melebihi nominal.';
  else if (input.amount - input.discount < paidAmount) errors.amount = 'Nominal lebih kecil dari yang sudah dibayar.';
  if (input.dueDate && !DATE_PATTERN.test(input.dueDate)) errors.dueDate = 'Tanggal tidak valid.';
  return toResult(errors);
}

export function validatePayment(input: PaymentInput, remaining: number): ValidationResult<PaymentInput> {
  const errors: FieldErrors<PaymentInput> = {};
  if (!isPositiveMoney(input.amount)) errors.amount = 'Nominal harus lebih dari 0.';
  else if (input.amount > remaining) errors.amount = 'Melebihi sisa tagihan.';
  if (!DATE_PATTERN.test(input.paidAt)) errors.paidAt = 'Tanggal bayar wajib diisi.';
  return toResult(errors);
}

export function validateSalaryProfile(input: SalaryProfileInput): ValidationResult<SalaryProfileInput> {
  const errors: FieldErrors<SalaryProfileInput> = {};
  if (isBlank(input.employeeId)) errors.employeeId = 'Pilih pegawai.';
  if (!isMoney(input.baseSalary)) errors.baseSalary = 'Gaji pokok tidak valid.';
  if (!isMoney(input.allowance)) errors.allowance = 'Tunjangan tidak valid.';
  return toResult(errors);
}

export function validatePayroll(input: PayrollInput): ValidationResult<PayrollInput> {
  const errors: FieldErrors<PayrollInput> = {};
  (['baseSalary', 'allowance', 'bonus', 'deduction'] as const).forEach((key) => {
    if (!isMoney(input[key])) errors[key] = 'Nominal tidak valid.';
  });
  if (!errors.deduction && input.deduction > input.baseSalary + input.allowance + input.bonus) {
    errors.deduction = 'Potongan melebihi total pendapatan.';
  }
  return toResult(errors);
}

export function validateCashTransaction(input: CashTransactionInput): ValidationResult<CashTransactionInput> {
  const errors: FieldErrors<CashTransactionInput> = {};
  if (isBlank(input.category)) errors.category = 'Kategori wajib diisi.';
  if (!isPositiveMoney(input.amount)) errors.amount = 'Nominal harus lebih dari 0.';
  if (!DATE_PATTERN.test(input.transactionDate)) errors.transactionDate = 'Tanggal wajib diisi.';
  if (input.description.trim().length < 3) errors.description = 'Keterangan minimal 3 karakter.';
  return toResult(errors);
}

export function validateTicket(input: SupportTicketInput): ValidationResult<SupportTicketInput> {
  const errors: FieldErrors<SupportTicketInput> = {};
  if (input.subject.trim().length < 3) errors.subject = 'Judul minimal 3 karakter.';
  if (input.description.trim().length < 10) errors.description = 'Jelaskan kendala minimal 10 karakter.';
  return toResult(errors);
}
