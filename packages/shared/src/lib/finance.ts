import type { Tone } from '../constants/labels';
import type {
  BillingCycle,
  CashFlowType,
  Invoice,
  InvoiceStatus,
  PaymentMethod,
  PayrollStatus,
  TicketCategory,
  TicketStatus,
} from '../types/domain';
import { toISODate } from './date';

// ---------- Format uang ----------
const currencyFormatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const compactFormatter = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });

/** 1500000 -> "Rp 1.500.000" */
export function formatCurrency(value: number | null | undefined): string {
  return currencyFormatter.format(Number(value ?? 0)).replace(/ /g, ' ');
}

/** 1500000 -> "Rp 1,5 jt" (untuk kartu statistik). */
export function formatCurrencyCompact(value: number): string {
  return `Rp ${compactFormatter.format(value)}`;
}

/** "1.500.000" / "1500000" / "Rp 1.500.000" -> 1500000. Mengembalikan NaN bila tidak valid. */
export function parseAmount(text: string): number {
  const digits = text.replace(/[^\d]/g, '');
  return digits ? Number(digits) : Number.NaN;
}

// ---------- Periode ----------
export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

/** Bulan berjalan dalam format 'YYYY-MM'. */
export function currentMonth(date: Date = new Date()): string {
  return toISODate(date).slice(0, 7);
}

/** '2026-07' -> 'Juli 2026'. Periode lain dikembalikan apa adanya. */
export function formatPeriod(period: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(period);
  if (!match) return period;
  return `${MONTH_NAMES[Number(match[2]) - 1]} ${match[1]}`;
}

/** Daftar bulan 'YYYY-MM' dari `from` s.d. `to` (inklusif), maksimal 24 bulan. */
export function listMonths(from: string, to: string): string[] {
  const [fromYear, fromMonth] = from.split('-').map(Number);
  const [toYear, toMonth] = to.split('-').map(Number);
  if (!fromYear || !fromMonth || !toYear || !toMonth) return [];
  const months: string[] = [];
  let year = fromYear;
  let month = fromMonth;
  while ((year < toYear || (year === toYear && month <= toMonth)) && months.length < 24) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

/** Rentang tanggal satu bulan: '2026-07' -> { from: '2026-07-01', to: '2026-07-31' }. */
export function getMonthRange(period: string): { from: string; to: string } {
  const [year, month] = period.split('-').map(Number);
  const last = new Date(Date.UTC(year!, month!, 0)).getUTCDate();
  return { from: `${period}-01`, to: `${period}-${String(last).padStart(2, '0')}` };
}

/**
 * Periode tagihan sesuai siklus jenis biaya.
 *  - bulanan: satu tagihan per bulan (jatuh tempo tanggal `dueDay`)
 *  - semester / tahunan: satu tagihan per tahun ajaran (+ semester)
 *  - sekali: tanpa periode
 */
export function buildInvoicePeriods(params: {
  cycle: BillingCycle;
  feeName: string;
  fromMonth: string;
  toMonth: string;
  academicYear: string;
  semester: number;
  dueDay: number;
  dueDate: string | null;
}): { period: string; title: string; dueDate: string | null }[] {
  const { cycle, feeName, academicYear, semester } = params;
  switch (cycle) {
    case 'monthly':
      return listMonths(params.fromMonth, params.toMonth).map((month) => {
        const day = Math.min(Math.max(params.dueDay, 1), 28);
        return { period: month, title: `${feeName} ${formatPeriod(month)}`, dueDate: `${month}-${String(day).padStart(2, '0')}` };
      });
    case 'semester':
      return [{ period: `${academicYear}-${semester}`, title: `${feeName} Semester ${semester} ${academicYear}`, dueDate: params.dueDate }];
    case 'yearly':
      return [{ period: academicYear, title: `${feeName} ${academicYear}`, dueDate: params.dueDate }];
    case 'once':
      return [{ period: '', title: feeName, dueDate: params.dueDate }];
  }
}

// ---------- Tagihan ----------
export type InvoiceMoney = Pick<Invoice, 'amount' | 'discount' | 'paid_amount'>;

export function getInvoiceDue(invoice: InvoiceMoney): number {
  return Number(invoice.amount) - Number(invoice.discount);
}

export function getInvoiceRemaining(invoice: InvoiceMoney): number {
  return Math.max(getInvoiceDue(invoice) - Number(invoice.paid_amount), 0);
}

export function isInvoiceOverdue(invoice: Pick<Invoice, 'status' | 'due_date'>, today: string = toISODate()): boolean {
  return invoice.status !== 'paid' && Boolean(invoice.due_date) && invoice.due_date! < today;
}

export interface InvoiceTotals {
  billed: number;
  paid: number;
  remaining: number;
  overdueCount: number;
  unpaidCount: number;
}

export function summarizeInvoices(invoices: (InvoiceMoney & Pick<Invoice, 'status' | 'due_date'>)[], today = toISODate()): InvoiceTotals {
  return invoices.reduce<InvoiceTotals>(
    (totals, invoice) => ({
      billed: totals.billed + getInvoiceDue(invoice),
      paid: totals.paid + Number(invoice.paid_amount),
      remaining: totals.remaining + getInvoiceRemaining(invoice),
      overdueCount: totals.overdueCount + (isInvoiceOverdue(invoice, today) ? 1 : 0),
      unpaidCount: totals.unpaidCount + (invoice.status === 'paid' ? 0 : 1),
    }),
    { billed: 0, paid: 0, remaining: 0, overdueCount: 0, unpaidCount: 0 },
  );
}

/** Status tampilan: belum lunas + lewat jatuh tempo = "Terlambat". */
export type InvoiceDisplayStatus = InvoiceStatus | 'overdue';

export function getInvoiceDisplayStatus(invoice: Pick<Invoice, 'status' | 'due_date'>, today = toISODate()): InvoiceDisplayStatus {
  return isInvoiceOverdue(invoice, today) ? 'overdue' : invoice.status;
}

// ---------- Label & warna ----------
const toOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: 'Bulanan',
  semester: 'Per semester',
  yearly: 'Tahunan',
  once: 'Sekali bayar',
};
export const BILLING_CYCLE_OPTIONS = toOptions(BILLING_CYCLE_LABELS);

export const INVOICE_STATUS_META: Record<InvoiceDisplayStatus, { label: string; tone: Tone }> = {
  unpaid: { label: 'Belum bayar', tone: 'warning' },
  partial: { label: 'Dicicil', tone: 'info' },
  paid: { label: 'Lunas', tone: 'success' },
  overdue: { label: 'Terlambat', tone: 'danger' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  transfer: 'Transfer bank',
  qris: 'QRIS',
  other: 'Lainnya',
};
export const PAYMENT_METHOD_OPTIONS = toOptions(PAYMENT_METHOD_LABELS);

export const PAYROLL_STATUS_META: Record<PayrollStatus, { label: string; tone: Tone }> = {
  draft: { label: 'Belum dibayar', tone: 'warning' },
  paid: { label: 'Dibayar', tone: 'success' },
};

export const CASH_FLOW_LABELS: Record<CashFlowType, string> = { income: 'Pemasukan', expense: 'Pengeluaran' };
export const CASH_FLOW_OPTIONS = toOptions(CASH_FLOW_LABELS);

/** Saran kategori kas (tetap bisa diisi bebas). */
export const CASH_CATEGORY_SUGGESTIONS: Record<CashFlowType, readonly string[]> = {
  income: ['Dana BOS', 'Sumbangan', 'Bantuan Pemerintah', 'Sewa Fasilitas', 'Lain-lain'],
  expense: ['Pembangunan', 'Pemeliharaan', 'Listrik & Air', 'ATK', 'Kegiatan Siswa', 'Honor', 'Konsumsi', 'Lain-lain'],
};

export const TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
  account: 'Akun & login',
  data: 'Data salah / hilang',
  bug: 'Aplikasi error',
  request: 'Permintaan fitur',
  other: 'Lainnya',
};
export const TICKET_CATEGORY_OPTIONS = toOptions(TICKET_CATEGORY_LABELS);

export const TICKET_STATUS_META: Record<TicketStatus, { label: string; tone: Tone }> = {
  open: { label: 'Baru', tone: 'danger' },
  in_progress: { label: 'Diproses', tone: 'warning' },
  resolved: { label: 'Selesai', tone: 'success' },
  closed: { label: 'Ditutup', tone: 'neutral' },
};
export const TICKET_STATUS_OPTIONS = (Object.keys(TICKET_STATUS_META) as TicketStatus[]).map((value) => ({
  value,
  label: TICKET_STATUS_META[value].label,
}));

/** Label aksi di log aktivitas. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  create_account: 'Buat akun',
  delete_account: 'Hapus akun',
  reset_password: 'Reset sandi',
  block: 'Blokir akun',
  unblock: 'Buka blokir',
  change_role: 'Ubah role',
  force_sign_out: 'Paksa keluar',
  insert: 'Tambah',
  update: 'Ubah',
  delete: 'Hapus',
};

export const AUDIT_TARGET_LABELS: Record<string, string> = {
  profiles: 'Akun',
  school_settings: 'Pengaturan sekolah',
  fee_types: 'Jenis biaya',
  invoices: 'Tagihan',
  payments: 'Pembayaran',
  salary_profiles: 'Data gaji',
  payrolls: 'Penggajian',
  cash_transactions: 'Kas',
};
