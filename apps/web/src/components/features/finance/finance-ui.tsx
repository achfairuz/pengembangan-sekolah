'use client';

import {
  INVOICE_STATUS_META,
  PAYROLL_STATUS_META,
  formatCurrency,
  getInvoiceDisplayStatus,
  parseAmount,
  type Invoice,
  type PayrollStatus,
} from '@sekolah/shared';
import { Badge } from '@/components/ui/badge';
import { TextField } from '@/components/ui/form-field';

const groupFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

interface MoneyFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
}

/** Input nominal rupiah: tampil "1.500.000", nilai tetap angka. Kosong = NaN. */
export function MoneyField({ label, value, onChange, error, hint, required, disabled }: MoneyFieldProps) {
  return (
    <TextField
      label={label}
      required={required}
      disabled={disabled}
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      value={Number.isFinite(value) ? groupFormatter.format(value) : ''}
      onChange={(event) => onChange(parseAmount(event.target.value))}
      error={error}
      hint={hint ?? (Number.isFinite(value) && value > 0 ? formatCurrency(value) : undefined)}
    />
  );
}

export function InvoiceStatusBadge({ invoice }: { invoice: Pick<Invoice, 'status' | 'due_date'> }) {
  const meta = INVOICE_STATUS_META[getInvoiceDisplayStatus(invoice)];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function PayrollStatusBadge({ status }: { status: PayrollStatus }) {
  const meta = PAYROLL_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

/** Baris label–nilai untuk kuitansi & slip gaji. */
export function AmountRow({ label, value, strong, negative }: { label: string; value: number; strong?: boolean; negative?: boolean }) {
  return (
    <div className={strong ? 'flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900' : 'flex justify-between text-slate-700'}>
      <span>{label}</span>
      <span className="tabular-nums">
        {negative && value > 0 ? '− ' : ''}
        {formatCurrency(value)}
      </span>
    </div>
  );
}

/** Kartu ringkasan kecil (total tagihan / terbayar / sisa). */
export function MoneyStat({ label, value, tone = 'slate' }: { label: string; value: number; tone?: 'slate' | 'green' | 'red' | 'amber' }) {
  const colors = { slate: 'text-slate-900', green: 'text-green-700', red: 'text-red-700', amber: 'text-amber-700' };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold tabular-nums ${colors[tone]}`}>{formatCurrency(value)}</p>
    </div>
  );
}
