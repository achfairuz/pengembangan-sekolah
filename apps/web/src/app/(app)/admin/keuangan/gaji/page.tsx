'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCheck, FilePlus2, Plus, Printer } from 'lucide-react';
import {
  ROLE_LABELS,
  currentMonth,
  formatCurrency,
  formatPeriod,
  isStaffRole,
  queryKeys,
  validatePayroll,
  validateSalaryProfile,
  type FieldErrors,
  type PayrollInput,
  type PayrollWithEmployee,
  type SalaryProfileInput,
  type SalaryProfileWithEmployee,
} from '@sekolah/shared';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { useToast } from '@/providers/toast-provider';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { MoneyField, MoneyStat, PayrollStatusBadge } from '@/components/features/finance/finance-ui';
import { Payslip } from '@/components/features/finance/printables';
import { AsyncContent } from '@/components/ui/async-content';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { DataTable, RowActions, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';

type Tab = 'payroll' | 'salary';

// ---------- Ubah gaji satu bulan ----------
function PayrollModal({ payroll, onClose }: { payroll: PayrollWithEmployee | null; onClose: () => void }) {
  const [form, setForm] = useState<PayrollInput | null>(null);
  const [errors, setErrors] = useState<FieldErrors<PayrollInput>>({});

  useEffect(() => {
    setErrors({});
    setForm(
      payroll
        ? {
            baseSalary: Number(payroll.base_salary),
            allowance: Number(payroll.allowance),
            bonus: Number(payroll.bonus),
            deduction: Number(payroll.deduction),
            note: payroll.note ?? '',
          }
        : null,
    );
  }, [payroll]);

  const save = useSchoolMutation<PayrollInput>({
    mutationFn: (input) => getApi().finance.updatePayroll(payroll?.id ?? '', input),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Gaji diperbarui.',
    onSuccess: onClose,
  });

  if (!payroll || !form) return null;
  const net = form.baseSalary + form.allowance + form.bonus - form.deduction;
  const money = (key: keyof Omit<PayrollInput, 'note'>) => (value: number) => setForm({ ...form, [key]: Number.isFinite(value) ? value : 0 });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validatePayroll(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Gaji ${payroll.employee?.full_name ?? ''}`}
      description={formatPeriod(payroll.period)}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="payroll-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="payroll-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Gaji pokok" value={form.baseSalary} onChange={money('baseSalary')} error={errors.baseSalary} />
          <MoneyField label="Tunjangan" value={form.allowance} onChange={money('allowance')} error={errors.allowance} />
          <MoneyField label="Bonus / lembur" value={form.bonus} onChange={money('bonus')} error={errors.bonus} />
          <MoneyField label="Potongan" value={form.deduction} onChange={money('deduction')} error={errors.deduction} hint="BPJS, kasbon, absen, dll" />
        </div>
        <TextField label="Catatan" value={form.note ?? ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <p className="rounded-xl bg-primary-50 p-3 text-sm text-primary-800">
          Gaji bersih: <strong>{formatCurrency(net)}</strong>
        </p>
      </form>
    </Modal>
  );
}

// ---------- Data gaji tetap ----------
const EMPTY_SALARY: SalaryProfileInput = { employeeId: '', baseSalary: Number.NaN, allowance: 0, bankName: '', bankAccount: '' };

function SalaryProfileModal({ open, item, onClose }: { open: boolean; item: SalaryProfileWithEmployee | null; onClose: () => void }) {
  const queries = useSchoolQueries();
  const accounts = useQuery({ ...queries.allAccounts(), enabled: open });
  const profiles = useQuery({ ...queries.salaryProfiles(), enabled: open });
  const [form, setForm] = useState<SalaryProfileInput>(EMPTY_SALARY);
  const [errors, setErrors] = useState<FieldErrors<SalaryProfileInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      item
        ? {
            employeeId: item.employee_id,
            baseSalary: Number(item.base_salary),
            allowance: Number(item.allowance),
            bankName: item.bank_name ?? '',
            bankAccount: item.bank_account ?? '',
          }
        : EMPTY_SALARY,
    );
  }, [open, item]);

  const registered = new Set((profiles.data ?? []).map((profile) => profile.employee_id));
  const employees = (accounts.data ?? []).filter(
    (account) => isStaffRole(account.role) && (account.id === item?.employee_id || !registered.has(account.id)),
  );

  const save = useSchoolMutation<SalaryProfileInput>({
    mutationFn: (input) => getApi().finance.saveSalaryProfile(input),
    invalidate: [queryKeys.finance.salaryProfiles()],
    successMessage: 'Data gaji disimpan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateSalaryProfile(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Data Gaji' : 'Tambah Data Gaji'}
      description="Dipakai sebagai nilai awal setiap kali membuat penggajian bulanan."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="salary-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="salary-form" onSubmit={submit} className="space-y-4" noValidate>
        <SelectField
          label="Pegawai"
          required
          disabled={Boolean(item)}
          placeholder="Pilih guru / staf"
          value={form.employeeId}
          onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
          options={employees.map((account) => ({ value: account.id, label: `${account.full_name} (${ROLE_LABELS[account.role]})` }))}
          error={errors.employeeId}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Gaji pokok" required value={form.baseSalary} onChange={(baseSalary) => setForm({ ...form, baseSalary })} error={errors.baseSalary} />
          <MoneyField
            label="Tunjangan tetap"
            value={form.allowance}
            onChange={(allowance) => setForm({ ...form, allowance: Number.isFinite(allowance) ? allowance : 0 })}
            error={errors.allowance}
          />
          <TextField label="Bank" value={form.bankName ?? ''} onChange={(e) => setForm({ ...form, bankName: e.target.value })} placeholder="BRI" />
          <TextField label="No. rekening" value={form.bankAccount ?? ''} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} />
        </div>
      </form>
    </Modal>
  );
}

// ---------- Tab: penggajian bulanan ----------
function PayrollTab() {
  const queries = useSchoolQueries();
  const toast = useToast();
  const [period, setPeriod] = useState(currentMonth());
  const payrolls = useQuery(queries.payrolls(period));
  const salaryProfiles = useQuery(queries.salaryProfiles());
  const [editing, setEditing] = useState<PayrollWithEmployee | null>(null);
  const [printing, setPrinting] = useState<PayrollWithEmployee | null>(null);

  const rows = payrolls.data ?? [];
  const drafts = rows.filter((row) => row.status === 'draft');
  const total = rows.reduce((sum, row) => sum + Number(row.net_amount), 0);
  const paid = rows.filter((row) => row.status === 'paid').reduce((sum, row) => sum + Number(row.net_amount), 0);

  const generate = useSchoolMutation<void>({
    mutationFn: async () => {
      const result = await getApi().finance.generatePayrolls(period);
      if (result.created === 0 && result.skipped === 0) toast.error('Belum ada data gaji pegawai. Isi dulu di tab "Data Gaji".');
      else toast.success(`${result.created} draf gaji dibuat${result.skipped ? `, ${result.skipped} sudah ada` : ''}.`);
    },
    invalidate: [queryKeys.finance.all],
  });
  const setStatus = useSchoolMutation<{ ids: string[]; status: 'draft' | 'paid' }>({
    mutationFn: ({ ids, status }) => getApi().finance.setPayrollStatus(ids, status),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Status gaji diperbarui.',
  });
  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().finance.removePayroll(id),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Data gaji bulan ini dihapus.',
  });

  const print = (row: PayrollWithEmployee) => {
    setPrinting(row);
    setTimeout(() => window.print(), 50);
  };

  const columns = useMemo<Column<PayrollWithEmployee>[]>(
    () => [
      {
        header: 'Pegawai',
        cell: (row) => (
          <div>
            <p className="font-medium text-slate-900">{row.employee?.full_name}</p>
            <p className="text-xs text-slate-500">{row.employee ? ROLE_LABELS[row.employee.role] : ''}</p>
          </div>
        ),
      },
      { header: 'Pokok + tunjangan', className: 'hidden md:table-cell tabular-nums', cell: (row) => formatCurrency(Number(row.base_salary) + Number(row.allowance)) },
      { header: 'Bonus', className: 'hidden lg:table-cell tabular-nums', cell: (row) => formatCurrency(Number(row.bonus)) },
      { header: 'Potongan', className: 'hidden lg:table-cell tabular-nums', cell: (row) => formatCurrency(Number(row.deduction)) },
      { header: 'Gaji bersih', className: 'tabular-nums font-semibold', cell: (row) => formatCurrency(Number(row.net_amount)) },
      { header: 'Status', cell: (row) => <PayrollStatusBadge status={row.status} /> },
    ],
    [],
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <TextField label="Bulan" type="month" value={period} onChange={(e) => e.target.value && setPeriod(e.target.value)} />
        <Button variant="secondary" icon={<FilePlus2 className="size-4" />} loading={generate.isPending} onClick={() => generate.mutate()}>
          Buat Draf dari Data Gaji
        </Button>
        {drafts.length > 0 && (
          <Button
            icon={<CheckCheck className="size-4" />}
            loading={setStatus.isPending}
            onClick={() =>
              confirmAction(`Tandai ${drafts.length} gaji ${formatPeriod(period)} sudah dibayar (${formatCurrency(drafts.reduce((s, r) => s + Number(r.net_amount), 0))})?`) &&
              setStatus.mutate({ ids: drafts.map((row) => row.id), status: 'paid' })
            }
          >
            Bayar Semua ({drafts.length})
          </Button>
        )}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <MoneyStat label={`Total gaji ${formatPeriod(period)}`} value={total} />
        <MoneyStat label="Sudah dibayar" value={paid} tone="green" />
        <MoneyStat label="Belum dibayar" value={total - paid} tone="amber" />
      </div>

      <AsyncContent query={payrolls}>
        {(data) =>
          data.length === 0 ? (
            <EmptyState
              title={`Belum ada penggajian ${formatPeriod(period)}`}
              description={
                salaryProfiles.data?.length
                  ? 'Klik "Buat Draf dari Data Gaji" untuk menyiapkan gaji semua pegawai bulan ini.'
                  : 'Isi dulu gaji pokok pegawai di tab "Data Gaji".'
              }
            />
          ) : (
            <DataTable
              rows={data}
              columns={columns}
              rowKey={(row) => row.id}
              searchText={(row) => row.employee?.full_name ?? ''}
              searchPlaceholder="Cari pegawai..."
              actions={(row) => (
                <RowActions
                  label={row.employee?.full_name ?? ''}
                  onEdit={row.status === 'draft' ? () => setEditing(row) : undefined}
                  onDelete={() => confirmAction(`Hapus gaji ${row.employee?.full_name} ${formatPeriod(row.period)}?`) && remove.mutate(row.id)}
                >
                  <button type="button" onClick={() => print(row)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Cetak slip gaji" aria-label={`Cetak slip ${row.employee?.full_name}`}>
                    <Printer className="size-4" />
                  </button>
                  <Button
                    size="sm"
                    variant={row.status === 'paid' ? 'ghost' : 'secondary'}
                    onClick={() => setStatus.mutate({ ids: [row.id], status: row.status === 'paid' ? 'draft' : 'paid' })}
                  >
                    {row.status === 'paid' ? 'Batalkan' : 'Bayar'}
                  </Button>
                </RowActions>
              )}
            />
          )
        }
      </AsyncContent>

      <PayrollModal payroll={editing} onClose={() => setEditing(null)} />
      {printing && (
        <div className="hidden print:block">
          <Payslip payroll={printing} salary={salaryProfiles.data?.find((item) => item.employee_id === printing.employee_id)} />
        </div>
      )}
    </>
  );
}

// ---------- Tab: data gaji pegawai ----------
function SalaryTab() {
  const queries = useSchoolQueries();
  const profiles = useQuery(queries.salaryProfiles());
  const modal = useCrudModal<SalaryProfileWithEmployee>();
  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().finance.removeSalaryProfile(id),
    invalidate: [queryKeys.finance.salaryProfiles()],
    successMessage: 'Data gaji dihapus.',
  });

  const columns: Column<SalaryProfileWithEmployee>[] = [
    {
      header: 'Pegawai',
      cell: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.employee?.full_name}</p>
          <p className="text-xs text-slate-500">{row.employee?.identity_number ?? '-'}</p>
        </div>
      ),
    },
    { header: 'Gaji pokok', className: 'tabular-nums', cell: (row) => formatCurrency(Number(row.base_salary)) },
    { header: 'Tunjangan', className: 'tabular-nums', cell: (row) => formatCurrency(Number(row.allowance)) },
    { header: 'Rekening', className: 'hidden md:table-cell', cell: (row) => (row.bank_name ? `${row.bank_name} ${row.bank_account ?? ''}` : '-') },
  ];

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
          Tambah Data Gaji
        </Button>
      </div>
      <AsyncContent query={profiles}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(row) => row.employee_id}
            searchText={(row) => row.employee?.full_name ?? ''}
            emptyTitle="Belum ada data gaji pegawai"
            actions={(row) => (
              <RowActions
                label={row.employee?.full_name ?? ''}
                onEdit={() => modal.openEdit(row)}
                onDelete={() => confirmAction(`Hapus data gaji ${row.employee?.full_name}? Riwayat gaji bulanan tetap tersimpan.`) && remove.mutate(row.employee_id)}
              />
            )}
          />
        )}
      </AsyncContent>
      <SalaryProfileModal open={modal.open} item={modal.editing} onClose={modal.close} />
    </>
  );
}

function PayrollContent() {
  const [tab, setTab] = useState<Tab>('payroll');
  return (
    <>
      <PageHeader title="Gaji Pegawai" description="Penggajian bulanan guru & staf, slip gaji, dan data gaji tetap. Gaji yang dibayar otomatis tercatat di buku kas." />
      <div className="mb-4">
        <ChipGroup
          label="Tampilan"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'payroll', label: 'Penggajian Bulanan' },
            { value: 'salary', label: 'Data Gaji' },
          ]}
        />
      </div>
      {tab === 'payroll' ? <PayrollTab /> : <SalaryTab />}
    </>
  );
}

export default function PayrollPage() {
  return (
    <RequirePermission permission="finance:manage">
      <PayrollContent />
    </RequirePermission>
  );
}
