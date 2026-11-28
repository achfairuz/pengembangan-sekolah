const LOCALE = 'id-ID';
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (value: number) => String(value).padStart(2, '0');

/** Tanggal lokal dalam format `YYYY-MM-DD` (bukan UTC). */
export function toISODate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Hari dalam format ISO: 1 = Senin ... 7 = Minggu. */
export function getIsoDayOfWeek(date: Date = new Date()): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

/** Tanggal untuk hari ISO tertentu (1 = Senin) di minggu yang sama dengan `reference`. */
export function getDateOfWeekday(isoDay: number, reference: Date = new Date()): string {
  return toISODate(addDays(reference, isoDay - getIsoDayOfWeek(reference)));
}

function toDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  // `YYYY-MM-DD` diparse sebagai tanggal lokal agar tidak bergeser zona waktu.
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
}

export function formatDate(value: string | Date, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, options ?? { day: 'numeric', month: 'long', year: 'numeric' }).format(
    toDate(value),
  );
}

export function formatShortDate(value: string | Date): string {
  return formatDate(value, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatDateTime(value: string | Date): string {
  return formatDate(value, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** `07:00:00` -> `07.00` (format jam Indonesia). */
export function formatTime(time: string): string {
  return time.slice(0, 5).replace(':', '.');
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} - ${formatTime(end)}`;
}

/** "Hari ini", "Kemarin", "3 hari lalu", atau tanggal lengkap. */
export function formatRelativeDate(value: string | Date, now: Date = new Date()): string {
  const target = toDate(value);
  const diffDays = Math.round(
    (new Date(toISODate(now)).getTime() - new Date(toISODate(target)).getTime()) / DAY_MS,
  );
  if (diffDays === 0) return 'Hari ini';
  if (diffDays === 1) return 'Kemarin';
  if (diffDays > 1 && diffDays < 7) return `${diffDays} hari lalu`;
  return formatDate(target, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

/** Tahun ajaran dimulai bulan Juli. */
export function getCurrentAcademicYear(date: Date = new Date()): string {
  const year = date.getFullYear();
  return date.getMonth() >= 6 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
}

/** Semester 1 (ganjil): Juli - Desember, Semester 2 (genap): Januari - Juni. */
export function getCurrentSemester(date: Date = new Date()): 1 | 2 {
  return date.getMonth() >= 6 ? 1 : 2;
}

/**
 * Rentang tanggal sebuah semester dari tahun ajaran "2026/2027":
 * ganjil = 1 Juli - 31 Desember 2026, genap = 1 Januari - 30 Juni 2027.
 */
export function getSemesterDateRange(academicYear: string, semester: number): { from: string; to: string } {
  const [startYear = new Date().getFullYear()] = academicYear.split('/').map(Number);
  return semester === 1
    ? { from: `${startYear}-07-01`, to: `${startYear}-12-31` }
    : { from: `${startYear + 1}-01-01`, to: `${startYear + 1}-06-30` };
}

export type DueStatus = 'overdue' | 'today' | 'soon' | 'upcoming';

export function getDueStatus(dueAt: string, now: Date = new Date()): DueStatus {
  const due = new Date(dueAt);
  if (due.getTime() < now.getTime()) return 'overdue';
  if (toISODate(due) === toISODate(now)) return 'today';
  if (due.getTime() - now.getTime() <= 3 * DAY_MS) return 'soon';
  return 'upcoming';
}

/** Daftar tanggal mundur dari hari ini, untuk pilihan cepat (mis. absensi). */
export function getRecentDates(count: number, from: Date = new Date()): string[] {
  return Array.from({ length: count }, (_, index) => toISODate(addDays(from, -index)));
}
