'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import {
  CASH_CATEGORY_SUGGESTIONS,
  CASH_FLOW_LABELS,
  CASH_FLOW_OPTIONS,
  formatCurrency,
  formatDate,
  queryKeys,
  toISODate,
  validateCashTransaction,
  type CashFlowType,
  type CashTransaction,
  type CashTransactionInput,
  type FieldErrors,
} from '@sekolah/shared';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { MoneyField, MoneyStat } from '@/components/features/finance/finance-ui';
import { MonthRangePicker, useMonthRange } from '@/components/features/finance/month-range';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { DataTable, RowActions, type Column } from '@/components/ui/data-table';
import { TextAreaField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';

const emptyForm = (type: CashFlowType = 'expense'): CashTransactionInput => ({
  type,
  category: '',
  amount: Number.NaN,
  transactionDate: toISODate(),
  description: '',
  reference: '',
});

function CashModal({ open, item, onClose }: { open: boolean; item: CashTransaction | null; onClose: () => void }) {
  const listId = useId();
  const [form, setForm] = useState<CashTransactionInput>(emptyForm());
  const [errors, setErrors] = useState<FieldErrors<CashTransactionInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      item
        ? {
            type: item.type,
            category: item.category,
            amount: Number(item.amount),
            transactionDate: item.transaction_date,
            description: item.description,
            reference: item.reference ?? '',
          }
        : emptyForm(),
    );
  }, [open, item]);

  const save = useSchoolMutation<CashTransactionInput>({
    mutationFn: (input) => getApi().finance.saveCashTransaction(item?.id ?? null, input),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Transaksi kas disimpan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateCashTransaction(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Transaksi Kas' : 'Catat Transaksi Kas'}
      description="Untuk pemasukan/pengeluaran di luar SPP & gaji (keduanya tercatat otomatis)."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="cash-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="cash-form" onSubmit={submit} className="space-y-4" noValidate>
        <ChipGroup label="Jenis" value={form.type} onChange={(type) => setForm({ ...form, type })} options={CASH_FLOW_OPTIONS} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Kategori"
            required
            list={listId}
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            error={errors.category}
            placeholder={form.type === 'income' ? 'Dana BOS' : 'Pembangunan'}
          />
          <datalist id={listId}>
            {CASH_CATEGORY_SUGGESTIONS[form.type].map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
          <MoneyField label="Nominal" required value={form.amount} onChange={(amount) => setForm({ ...form, amount })} error={errors.amount} />
          <TextField
            label="Tanggal"
            type="date"
            required
            value={form.transactionDate}
            onChange={(e) => setForm({ ...form, transactionDate: e.target.value })}
            error={errors.transactionDate}
          />
          <TextField label="No. bukti / referensi" value={form.reference ?? ''} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Opsional" />
        </div>
        <TextAreaField label="Keterangan" required rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} error={errors.description} />
      </form>
    </Modal>
  );
}

const COLUMNS: Column<CashTransaction>[] = [
  { header: 'Tanggal', className: 'whitespace-nowrap', cell: (row) => formatDate(row.transaction_date) },
  {
    header: 'Keterangan',
    cell: (row) => (
      <div>
        <p className="text-slate-900">{row.description}</p>
        <p className="text-xs text-slate-500">
          {row.category}
          {row.reference ? ` · ${row.reference}` : ''}
        </p>
      </div>
    ),
  },
  { header: 'Jenis', cell: (row) => <Badge tone={row.type === 'income' ? 'success' : 'danger'}>{CASH_FLOW_LABELS[row.type]}</Badge> },
  {
    header: 'Nominal',
    className: 'tabular-nums text-right',
    cell: (row) => (
      <span className={row.type === 'income' ? 'font-semibold text-green-700' : 'font-semibold text-red-700'}>
        {row.type === 'income' ? '+' : '−'} {formatCurrency(Number(row.amount))}
      </span>
    ),
  },
];

function CashContent() {
  const queries = useSchoolQueries();
  const range = useMonthRange();
  const transactions = useQuery(queries.cashTransactions(range.range));
  const modal = useCrudModal<CashTransaction>();
  const [type, setType] = useState<CashFlowType | 'all'>('all');

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().finance.removeCashTransaction(id),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Transaksi dihapus.',
  });

  const totals = useMemo(() => {
    const rows = transactions.data ?? [];
    const sum = (t: CashFlowType) => rows.filter((row) => row.type === t).reduce((total, row) => total + Number(row.amount), 0);
    return { income: sum('income'), expense: sum('expense') };
  }, [transactions.data]);

  return (
    <>
      <PageHeader
        title="Kas Masuk / Keluar"
        description="Dana BOS, sumbangan, biaya pembangunan, listrik, ATK, dan operasional lain."
        action={
          <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
            Catat Transaksi
          </Button>
        }
      />
      <div className="mb-4">
        <MonthRangePicker state={range} />
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <MoneyStat label={`Pemasukan lain · ${range.label}`} value={totals.income} tone="green" />
        <MoneyStat label="Pengeluaran" value={totals.expense} tone="red" />
        <MoneyStat label="Selisih" value={totals.income - totals.expense} />
      </div>
      <AsyncContent query={transactions}>
        {(rows) => (
          <DataTable
            rows={type === 'all' ? rows : rows.filter((row) => row.type === type)}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.description} ${row.category} ${row.reference ?? ''}`}
            searchPlaceholder="Cari keterangan / kategori..."
            toolbar={
              <ChipGroup
                label="Jenis"
                size="sm"
                value={type}
                onChange={setType}
                options={[{ value: 'all' as const, label: 'Semua' }, ...CASH_FLOW_OPTIONS]}
              />
            }
            emptyTitle="Belum ada transaksi di periode ini"
            actions={(row) => (
              <RowActions
                label={row.description}
                onEdit={() => modal.openEdit(row)}
                onDelete={() => confirmAction(`Hapus transaksi "${row.description}"?`) && remove.mutate(row.id)}
              />
            )}
          />
        )}
      </AsyncContent>
      <CashModal open={modal.open} item={modal.editing} onClose={modal.close} />
    </>
  );
}

export default function CashPage() {
  return (
    <RequirePermission permission="finance:manage">
      <CashContent />
    </RequirePermission>
  );
}
