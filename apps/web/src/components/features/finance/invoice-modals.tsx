'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BILLING_CYCLE_LABELS,
  buildInvoicePeriods,
  currentMonth,
  formatCurrency,
  queryKeys,
  validateInvoice,
  type FieldErrors,
  type InvoiceInput,
  type InvoiceWithRelations,
} from '@sekolah/shared';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { useToast } from '@/providers/toast-provider';
import { Button } from '@/components/ui/button';
import { CheckboxList } from '@/components/ui/checkbox-list';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { MoneyField } from './finance-ui';

interface BatchForm {
  feeTypeId: string;
  amount: number;
  classId: string;
  studentIds: string[];
  fromMonth: string;
  toMonth: string;
  dueDay: number;
  dueDate: string;
}

const emptyBatch = (): BatchForm => ({
  feeTypeId: '',
  amount: Number.NaN,
  classId: '',
  studentIds: [],
  fromMonth: currentMonth(),
  toMonth: currentMonth(),
  dueDay: 10,
  dueDate: '',
});

/** Buat tagihan untuk banyak siswa sekaligus (mis. SPP Juli–Desember satu kelas). */
export function InvoiceBatchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queries = useSchoolQueries();
  const toast = useToast();
  const period = useAcademicPeriod();
  const feeTypes = useQuery({ ...queries.feeTypes(), enabled: open });
  const classes = useQuery({ ...queries.classes(), enabled: open });
  const students = useQuery({ ...queries.accounts('student'), enabled: open });
  const [form, setForm] = useState<BatchForm>(emptyBatch);
  const [error, setError] = useState<string>();

  // Saat dibuka: form kosong dengan semua siswa terpilih.
  // (data siswa memakai structural sharing, jadi refetch tanpa perubahan tidak mereset form)
  useEffect(() => {
    if (!open) return;
    setForm({ ...emptyBatch(), studentIds: (students.data ?? []).map((student) => student.id) });
    setError(undefined);
  }, [open, students.data]);

  const feeType = feeTypes.data?.find((item) => item.id === form.feeTypeId);
  const classStudents = useMemo(
    () => (students.data ?? []).filter((student) => !form.classId || student.class_id === form.classId),
    [students.data, form.classId],
  );

  const periods = feeType
    ? buildInvoicePeriods({
        cycle: feeType.billing_cycle,
        feeName: feeType.name,
        fromMonth: form.fromMonth,
        toMonth: form.toMonth,
        academicYear: period.academicYear,
        semester: period.semester,
        dueDay: form.dueDay,
        dueDate: form.dueDate || null,
      })
    : [];
  const total = form.studentIds.length * periods.length;

  const save = useSchoolMutation<void>({
    mutationFn: async () => {
      const result = await getApi().finance.createInvoices({
        feeTypeId: form.feeTypeId,
        studentIds: form.studentIds,
        periods,
        amount: form.amount,
      });
      toast.success(
        result.skipped > 0
          ? `${result.created} tagihan dibuat, ${result.skipped} dilewati karena sudah ada.`
          : `${result.created} tagihan dibuat.`,
      );
    },
    invalidate: [queryKeys.finance.all],
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!feeType) return setError('Pilih jenis biaya.');
    if (!(form.amount > 0)) return setError('Nominal harus lebih dari 0.');
    if (form.studentIds.length === 0) return setError('Pilih minimal satu siswa.');
    if (periods.length === 0) return setError('Rentang bulan tidak valid.');
    setError(undefined);
    save.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buat Tagihan"
      description="Tagihan yang sama (siswa, jenis biaya, periode) tidak akan dibuat dua kali."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="invoice-batch-form" loading={save.isPending} disabled={total === 0}>
            Buat {total > 0 ? `${total} Tagihan` : 'Tagihan'}
          </Button>
        </>
      }
    >
      <form id="invoice-batch-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Jenis biaya"
            required
            placeholder="Pilih jenis biaya"
            value={form.feeTypeId}
            onChange={(event) => {
              const next = feeTypes.data?.find((item) => item.id === event.target.value);
              setForm({ ...form, feeTypeId: event.target.value, amount: next ? Number(next.default_amount) : Number.NaN });
            }}
            options={(feeTypes.data ?? [])
              .filter((item) => item.is_active)
              .map((item) => ({ value: item.id, label: `${item.name} (${BILLING_CYCLE_LABELS[item.billing_cycle]})` }))}
          />
          <MoneyField label="Nominal per tagihan" required value={form.amount} onChange={(amount) => setForm({ ...form, amount })} />
        </div>

        {feeType?.billing_cycle === 'monthly' ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Dari bulan" type="month" value={form.fromMonth} onChange={(e) => setForm({ ...form, fromMonth: e.target.value })} />
            <TextField label="Sampai bulan" type="month" value={form.toMonth} onChange={(e) => setForm({ ...form, toMonth: e.target.value })} />
            <TextField
              label="Jatuh tempo tanggal"
              type="number"
              min={1}
              max={28}
              value={form.dueDay}
              onChange={(e) => setForm({ ...form, dueDay: Number(e.target.value) })}
              hint="Setiap bulan"
            />
          </div>
        ) : (
          feeType && (
            <TextField
              label="Jatuh tempo"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              hint={periods[0] ? `Judul tagihan: ${periods[0].title}` : undefined}
            />
          )
        )}

        <SelectField
          label="Kelas"
          placeholder="Semua kelas"
          value={form.classId}
          onChange={(e) => {
            // Ganti kelas = pilih semua siswa di kelas tersebut.
            const classId = e.target.value;
            const ids = (students.data ?? []).filter((student) => !classId || student.class_id === classId).map((student) => student.id);
            setForm({ ...form, classId, studentIds: ids });
          }}
          options={(classes.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
        />
        <CheckboxList
          label={`Siswa (${form.studentIds.length} dipilih)`}
          options={classStudents.map((student) => ({
            value: student.id,
            label: student.full_name,
            hint: [student.identity_number, student.class?.name].filter(Boolean).join(' · '),
          }))}
          value={form.studentIds}
          onChange={(studentIds) => setForm({ ...form, studentIds })}
          emptyText="Tidak ada siswa di kelas ini"
        />

        {total > 0 && Number.isFinite(form.amount) && (
          <p className="rounded-xl bg-primary-50 p-3 text-sm text-primary-800">
            {form.studentIds.length} siswa × {periods.length} periode = <strong>{total} tagihan</strong>, total{' '}
            <strong>{formatCurrency(total * form.amount)}</strong>.
          </p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}

/** Ubah nominal / potongan / jatuh tempo satu tagihan. */
export function InvoiceEditModal({ invoice, onClose }: { invoice: InvoiceWithRelations | null; onClose: () => void }) {
  const [form, setForm] = useState<InvoiceInput | null>(null);
  const [errors, setErrors] = useState<FieldErrors<InvoiceInput>>({});

  useEffect(() => {
    setErrors({});
    setForm(
      invoice
        ? {
            studentId: invoice.student_id,
            feeTypeId: invoice.fee_type_id,
            period: invoice.period,
            title: invoice.title,
            amount: Number(invoice.amount),
            discount: Number(invoice.discount),
            dueDate: invoice.due_date,
            note: invoice.note ?? '',
          }
        : null,
    );
  }, [invoice]);

  const save = useSchoolMutation<InvoiceInput>({
    mutationFn: (input) => getApi().finance.updateInvoice(invoice?.id ?? '', input),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Tagihan diperbarui.',
    onSuccess: onClose,
  });

  if (!invoice || !form) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateInvoice(form, Number(invoice.paid_amount));
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Ubah Tagihan"
      description={`${invoice.student?.full_name ?? ''} · sudah dibayar ${formatCurrency(Number(invoice.paid_amount))}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="invoice-edit-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="invoice-edit-form" onSubmit={submit} className="space-y-4" noValidate>
        <TextField label="Judul tagihan" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={errors.title} />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Nominal" required value={form.amount} onChange={(amount) => setForm({ ...form, amount })} error={errors.amount} />
          <MoneyField
            label="Potongan / beasiswa"
            value={form.discount}
            onChange={(discount) => setForm({ ...form, discount: Number.isFinite(discount) ? discount : 0 })}
            error={errors.discount}
          />
          <TextField label="Jatuh tempo" type="date" value={form.dueDate ?? ''} onChange={(e) => setForm({ ...form, dueDate: e.target.value || null })} error={errors.dueDate} />
        </div>
        <TextAreaField label="Catatan" rows={2} value={form.note ?? ''} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Mis. alasan potongan" />
      </form>
    </Modal>
  );
}
