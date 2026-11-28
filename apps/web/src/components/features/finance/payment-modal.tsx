'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer, Trash2 } from 'lucide-react';
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  formatCurrency,
  formatDate,
  getInvoiceDue,
  getInvoiceRemaining,
  queryKeys,
  toISODate,
  validatePayment,
  type FieldErrors,
  type InvoiceWithRelations,
  type Payment,
  type PaymentInput,
  type PaymentWithReceiver,
} from '@sekolah/shared';
import { confirmAction } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { AmountRow, InvoiceStatusBadge, MoneyField } from './finance-ui';
import { PaymentReceipt } from './printables';

interface PaymentModalProps {
  /** Tagihan dimuat ulang sendiri agar sisa selalu akurat (tetap terbuka walau tersaring dari daftar). */
  invoiceId: string | null;
  /** false = hanya lihat riwayat (siswa / orang tua). */
  canManage?: boolean;
  onClose: () => void;
}

const newPayment = (invoice: InvoiceWithRelations | null): PaymentInput => ({
  invoiceId: invoice?.id ?? '',
  amount: invoice ? getInvoiceRemaining(invoice) : Number.NaN,
  paidAt: toISODate(),
  method: 'cash',
  note: '',
});

/** Detail tagihan: riwayat pembayaran, catat cicilan / pelunasan, cetak kuitansi. Beri `key={invoice.id}` agar form reset per tagihan. */
export function PaymentModal({ invoiceId, canManage = true, onClose }: PaymentModalProps) {
  const queries = useSchoolQueries();
  const invoiceQuery = useQuery(queries.invoice(invoiceId));
  const invoice = invoiceQuery.data ?? null;
  const payments = useQuery(queries.payments(invoiceId));
  const [form, setForm] = useState<PaymentInput>(() => newPayment(null));
  const [formReady, setFormReady] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<PaymentInput>>({});
  const [printing, setPrinting] = useState<PaymentWithReceiver | Payment | null>(null);
  const [lastPayment, setLastPayment] = useState<Payment | null>(null);

  const print = (payment: PaymentWithReceiver | Payment) => {
    setPrinting(payment);
    setTimeout(() => window.print(), 50);
  };

  const record = useSchoolMutation<PaymentInput>({
    mutationFn: async (input) => {
      const payment = await getApi().finance.recordPayment(input);
      setForm({ ...newPayment(null), invoiceId: input.invoiceId, amount: Number.NaN });
      setLastPayment(payment);
    },
    invalidate: [queryKeys.finance.all],
    successMessage: 'Pembayaran dicatat.',
  });

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().finance.removePayment(id),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Pembayaran dibatalkan.',
  });

  if (!invoiceId) return null;
  if (!invoice) {
    return (
      <Modal open onClose={onClose} title="Detail Tagihan">
        <p className="text-sm text-slate-500">{invoiceQuery.isError ? 'Tagihan tidak ditemukan.' : 'Memuat tagihan...'}</p>
      </Modal>
    );
  }
  // Isi nominal default (= sisa) sekali setelah tagihan termuat.
  if (!formReady) {
    setFormReady(true);
    setForm(newPayment(invoice));
  }

  const remaining = getInvoiceRemaining(invoice);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validatePayment(form, remaining);
    setErrors(validation.errors);
    if (validation.isValid) record.mutate({ ...form, invoiceId: invoice.id });
  };

  const receiverName = printing && 'received_by_profile' in printing ? printing.received_by_profile?.full_name : null;

  return (
    <Modal open onClose={onClose} title={invoice.title} description={`${invoice.student?.full_name ?? ''} · ${invoice.student?.class?.name ?? ''}`}>
      <div className="space-y-5">
        <section className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="mb-2 flex items-center justify-between">
            <InvoiceStatusBadge invoice={invoice} />
            {invoice.due_date && <span className="text-xs text-slate-500">Jatuh tempo {formatDate(invoice.due_date)}</span>}
          </div>
          <AmountRow label="Nominal" value={Number(invoice.amount)} />
          {Number(invoice.discount) > 0 && <AmountRow label="Potongan" value={Number(invoice.discount)} negative />}
          <AmountRow label="Harus dibayar" value={getInvoiceDue(invoice)} />
          <AmountRow label="Sudah dibayar" value={Number(invoice.paid_amount)} />
          <AmountRow label="Sisa" value={remaining} strong />
          {invoice.note && <p className="pt-1 text-xs text-slate-500">Catatan: {invoice.note}</p>}
        </section>

        {lastPayment && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            <span>Tersimpan dengan kuitansi {lastPayment.receipt_no}.</span>
            <Button size="sm" variant="secondary" icon={<Printer className="size-4" />} onClick={() => print(lastPayment)}>
              Cetak
            </Button>
          </div>
        )}

        {canManage && remaining > 0 && (
          <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 p-4" noValidate>
            <p className="text-sm font-semibold text-slate-900">Catat pembayaran</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <MoneyField
                label="Jumlah dibayar"
                required
                value={form.amount}
                onChange={(amount) => setForm({ ...form, amount })}
                error={errors.amount}
                hint={`Sisa ${formatCurrency(remaining)} — isi lebih kecil untuk cicilan.`}
              />
              <TextField label="Tanggal bayar" type="date" required value={form.paidAt} onChange={(e) => setForm({ ...form, paidAt: e.target.value })} error={errors.paidAt} />
            </div>
            <ChipGroup label="Metode" size="sm" value={form.method} onChange={(method) => setForm({ ...form, method })} options={PAYMENT_METHOD_OPTIONS} />
            <TextField label="Catatan" value={form.note ?? ''} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Opsional, mis. cicilan ke-2" />
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setForm({ ...form, amount: remaining })}>
                Isi lunas
              </Button>
              <Button type="submit" loading={record.isPending}>
                Simpan Pembayaran
              </Button>
            </div>
          </form>
        )}

        <section className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">Riwayat pembayaran</p>
          {payments.isPending ? (
            <p className="text-sm text-slate-500">Memuat...</p>
          ) : (payments.data ?? []).length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">Belum ada pembayaran.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {(payments.data ?? []).map((payment) => (
                <li key={payment.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold tabular-nums text-slate-900">{formatCurrency(Number(payment.amount))}</p>
                    <p className="truncate text-xs text-slate-500">
                      {formatDate(payment.paid_at)} · {PAYMENT_METHOD_LABELS[payment.method]} · {payment.receipt_no}
                      {payment.received_by_profile ? ` · diterima ${payment.received_by_profile.full_name}` : ''}
                    </p>
                    {payment.note && <p className="text-xs text-slate-500">{payment.note}</p>}
                  </div>
                  <button type="button" onClick={() => print(payment)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Cetak kuitansi" aria-label={`Cetak kuitansi ${payment.receipt_no}`}>
                    <Printer className="size-4" />
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => confirmAction(`Batalkan pembayaran ${payment.receipt_no} sebesar ${formatCurrency(Number(payment.amount))}?`) && remove.mutate(payment.id)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title="Batalkan pembayaran"
                      aria-label={`Batalkan pembayaran ${payment.receipt_no}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {printing && (
        <div className="hidden print:block">
          <PaymentReceipt invoice={invoice} payment={printing} receiverName={receiverName} />
        </div>
      )}
    </Modal>
  );
}
