'use client';

import {
  PAYMENT_METHOD_LABELS,
  ROLE_LABELS,
  formatDate,
  formatPeriod,
  getInvoiceRemaining,
  type InvoiceWithRelations,
  type Payment,
  type PayrollWithEmployee,
  type SalaryProfile,
} from '@sekolah/shared';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { AmountRow } from './finance-ui';

function PrintHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const { settings } = useSchoolSettings();
  return (
    <header className="border-b-2 border-slate-800 pb-3 text-center">
      <p className="text-lg font-bold uppercase text-slate-900">{settings?.school_name ?? ''}</p>
      {settings?.address && <p className="text-xs text-slate-600">{settings.address}</p>}
      <p className="mt-3 text-base font-bold tracking-wide text-slate-900">{title}</p>
      <p className="text-xs text-slate-500">{subtitle}</p>
    </header>
  );
}

function Signature({ label, name }: { label: string; name?: string | null }) {
  return (
    <div className="mt-8 flex justify-end">
      <div className="w-48 text-center text-sm text-slate-700">
        <p>{label}</p>
        <div className="h-16" />
        <p className="border-t border-slate-400 pt-1 font-medium">{name ?? '(.................................)'}</p>
      </div>
    </div>
  );
}

/** Kuitansi pembayaran siswa (bisa dicetak / disimpan PDF). */
export function PaymentReceipt({ invoice, payment, receiverName }: { invoice: InvoiceWithRelations; payment: Payment; receiverName?: string | null }) {
  return (
    <article className="print-area mx-auto max-w-xl space-y-4 bg-white p-6 text-sm">
      <PrintHeader title="KUITANSI PEMBAYARAN" subtitle={`No. ${payment.receipt_no}`} />
      <dl className="grid grid-cols-[9rem_1fr] gap-y-1 text-slate-700">
        <dt>Tanggal bayar</dt>
        <dd>: {formatDate(payment.paid_at)}</dd>
        <dt>Nama siswa</dt>
        <dd>: {invoice.student?.full_name}</dd>
        <dt>NIS / Kelas</dt>
        <dd>
          : {invoice.student?.identity_number ?? '-'} / {invoice.student?.class?.name ?? '-'}
        </dd>
        <dt>Untuk pembayaran</dt>
        <dd>: {invoice.title}</dd>
        <dt>Metode</dt>
        <dd>: {PAYMENT_METHOD_LABELS[payment.method]}</dd>
        {payment.note && (
          <>
            <dt>Catatan</dt>
            <dd>: {payment.note}</dd>
          </>
        )}
      </dl>
      <div className="space-y-1 rounded-lg border border-slate-200 p-3">
        <AmountRow label="Jumlah dibayar" value={Number(payment.amount)} strong />
        <AmountRow label="Sisa tagihan saat ini" value={getInvoiceRemaining(invoice)} />
      </div>
      <Signature label="Penerima," name={receiverName} />
    </article>
  );
}

/** Slip gaji pegawai. */
export function Payslip({ payroll, salary }: { payroll: PayrollWithEmployee; salary?: SalaryProfile | null }) {
  const gross = Number(payroll.base_salary) + Number(payroll.allowance) + Number(payroll.bonus);
  return (
    <article className="print-area mx-auto max-w-xl space-y-4 bg-white p-6 text-sm">
      <PrintHeader title="SLIP GAJI" subtitle={`Periode ${formatPeriod(payroll.period)}`} />
      <dl className="grid grid-cols-[9rem_1fr] gap-y-1 text-slate-700">
        <dt>Nama</dt>
        <dd>: {payroll.employee?.full_name}</dd>
        <dt>NIP</dt>
        <dd>: {payroll.employee?.identity_number ?? '-'}</dd>
        <dt>Jabatan / role</dt>
        <dd>: {payroll.employee ? ROLE_LABELS[payroll.employee.role] : '-'}</dd>
        {salary?.bank_name && (
          <>
            <dt>Rekening</dt>
            <dd>
              : {salary.bank_name} {salary.bank_account}
            </dd>
          </>
        )}
        <dt>Tanggal bayar</dt>
        <dd>: {payroll.paid_at ? formatDate(payroll.paid_at) : 'Belum dibayar'}</dd>
      </dl>
      <div className="space-y-1 rounded-lg border border-slate-200 p-3">
        <p className="pb-1 text-xs font-semibold uppercase text-slate-500">Pendapatan</p>
        <AmountRow label="Gaji pokok" value={Number(payroll.base_salary)} />
        <AmountRow label="Tunjangan" value={Number(payroll.allowance)} />
        <AmountRow label="Bonus / lembur" value={Number(payroll.bonus)} />
        <AmountRow label="Total pendapatan" value={gross} strong />
        <p className="pb-1 pt-3 text-xs font-semibold uppercase text-slate-500">Potongan</p>
        <AmountRow label="Potongan" value={Number(payroll.deduction)} negative />
        <AmountRow label="Gaji bersih diterima" value={Number(payroll.net_amount)} strong />
      </div>
      {payroll.note && <p className="text-xs text-slate-500">Catatan: {payroll.note}</p>}
      <Signature label="Bendahara," />
    </article>
  );
}
