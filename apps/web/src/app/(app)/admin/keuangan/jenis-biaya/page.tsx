'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import {
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_OPTIONS,
  formatCurrency,
  queryKeys,
  validateFeeType,
  type FeeType,
  type FeeTypeInput,
  type FieldErrors,
} from '@sekolah/shared';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { MoneyField } from '@/components/features/finance/finance-ui';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, RowActions, type Column } from '@/components/ui/data-table';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';

const EMPTY: FeeTypeInput = { code: '', name: '', billingCycle: 'monthly', defaultAmount: Number.NaN, description: '', isActive: true };

const toInput = (item: FeeType | null): FeeTypeInput =>
  item
    ? {
        code: item.code,
        name: item.name,
        billingCycle: item.billing_cycle,
        defaultAmount: Number(item.default_amount),
        description: item.description ?? '',
        isActive: item.is_active,
      }
    : EMPTY;

function FeeTypeModal({ open, item, onClose }: { open: boolean; item: FeeType | null; onClose: () => void }) {
  const [form, setForm] = useState<FeeTypeInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<FeeTypeInput>>({});

  useEffect(() => {
    if (!open) return;
    setForm(toInput(item));
    setErrors({});
  }, [open, item]);

  const save = useSchoolMutation<FeeTypeInput>({
    mutationFn: (input) => getApi().finance.saveFeeType(item?.id ?? null, input),
    invalidate: [queryKeys.finance.feeTypes()],
    successMessage: 'Jenis biaya disimpan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateFeeType(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Jenis Biaya' : 'Tambah Jenis Biaya'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="fee-type-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="fee-type-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <TextField label="Kode" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} error={errors.code} placeholder="SPP" />
          <TextField label="Nama biaya" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} placeholder="Uang Pembangunan" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Siklus tagihan"
            value={form.billingCycle}
            onChange={(e) => setForm({ ...form, billingCycle: e.target.value as FeeTypeInput['billingCycle'] })}
            options={BILLING_CYCLE_OPTIONS}
          />
          <MoneyField label="Nominal default" required value={form.defaultAmount} onChange={(defaultAmount) => setForm({ ...form, defaultAmount })} error={errors.defaultAmount} />
        </div>
        <TextAreaField label="Keterangan" rows={2} value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="size-4 rounded border-slate-300" />
          Aktif (bisa dipakai saat membuat tagihan)
        </label>
      </form>
    </Modal>
  );
}

const COLUMNS: Column<FeeType>[] = [
  {
    header: 'Nama',
    cell: (row) => (
      <div>
        <p className="font-medium text-slate-900">{row.name}</p>
        <p className="text-xs text-slate-500">{row.code}</p>
      </div>
    ),
  },
  { header: 'Siklus', cell: (row) => BILLING_CYCLE_LABELS[row.billing_cycle] },
  { header: 'Nominal default', className: 'tabular-nums', cell: (row) => formatCurrency(Number(row.default_amount)) },
  { header: 'Keterangan', className: 'hidden lg:table-cell', cell: (row) => <span className="text-slate-500">{row.description ?? '-'}</span> },
  { header: 'Status', cell: (row) => (row.is_active ? <Badge tone="success">Aktif</Badge> : <Badge>Nonaktif</Badge>) },
];

function FeeTypesContent() {
  const queries = useSchoolQueries();
  const feeTypes = useQuery(queries.feeTypes());
  const modal = useCrudModal<FeeType>();
  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().finance.removeFeeType(id),
    invalidate: [queryKeys.finance.feeTypes()],
    successMessage: 'Jenis biaya dihapus.',
  });

  return (
    <>
      <PageHeader
        title="Jenis Biaya"
        description="Daftar biaya sekolah beserta nominal default. Jenis biaya yang sudah dipakai di tagihan tidak bisa dihapus — nonaktifkan saja."
        action={
          <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
            Tambah Biaya
          </Button>
        }
      />
      <AsyncContent query={feeTypes}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            emptyTitle="Belum ada jenis biaya"
            actions={(row) => (
              <RowActions
                label={row.name}
                onEdit={() => modal.openEdit(row)}
                onDelete={() => confirmAction(`Hapus jenis biaya ${row.name}?`) && remove.mutate(row.id)}
              />
            )}
          />
        )}
      </AsyncContent>
      <FeeTypeModal open={modal.open} item={modal.editing} onClose={modal.close} />
    </>
  );
}

export default function FeeTypesPage() {
  return (
    <RequirePermission permission="finance:manage">
      <FeeTypesContent />
    </RequirePermission>
  );
}
