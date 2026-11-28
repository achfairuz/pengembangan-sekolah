'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, HandCoins, Plus } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  formatPeriod,
  getInvoiceDue,
  getInvoiceRemaining,
  getInvoiceDisplayStatus,
  INVOICE_STATUS_META,
  queryKeys,
  summarizeInvoices,
  type InvoiceFilter,
  type InvoiceWithRelations,
} from '@sekolah/shared';
import { confirmAction } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { downloadXlsx } from '@/lib/spreadsheet';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { InvoiceBatchModal, InvoiceEditModal } from '@/components/features/finance/invoice-modals';
import { InvoiceStatusBadge, MoneyStat } from '@/components/features/finance/finance-ui';
import { PaymentModal } from '@/components/features/finance/payment-modal';
import { AsyncContent } from '@/components/ui/async-content';
import { Button } from '@/components/ui/button';
import { DataTable, RowActions, type Column } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';

const STATUS_FILTERS: { value: NonNullable<InvoiceFilter['status']> | ''; label: string }[] = [
  { value: 'outstanding', label: 'Belum lunas' },
  { value: 'paid', label: 'Lunas' },
  { value: '', label: 'Semua' },
];

const selectClass = 'h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm';

function InvoicesContent() {
  const queries = useSchoolQueries();
  const [filter, setFilter] = useState<InvoiceFilter>({ status: 'outstanding' });
  const invoices = useQuery(queries.invoices(filter));
  const classes = useQuery(queries.classes());
  const feeTypes = useQuery(queries.feeTypes());
  const [batchOpen, setBatchOpen] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<InvoiceWithRelations | null>(null);

  const totals = useMemo(() => summarizeInvoices(invoices.data ?? []), [invoices.data]);

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().finance.removeInvoice(id),
    invalidate: [queryKeys.finance.all],
    successMessage: 'Tagihan dihapus.',
  });

  const columns = useMemo<Column<InvoiceWithRelations>[]>(
    () => [
      {
        header: 'Siswa',
        cell: (row) => (
          <div>
            <p className="font-medium text-slate-900">{row.student?.full_name}</p>
            <p className="text-xs text-slate-500">
              {row.student?.identity_number ?? '-'} · {row.student?.class?.name ?? 'Tanpa kelas'}
            </p>
          </div>
        ),
      },
      {
        header: 'Tagihan',
        cell: (row) => (
          <div>
            <p className="text-slate-900">{row.title}</p>
            <p className="text-xs text-slate-500">{row.due_date ? `Jatuh tempo ${formatDate(row.due_date)}` : 'Tanpa jatuh tempo'}</p>
          </div>
        ),
      },
      { header: 'Harus dibayar', className: 'hidden md:table-cell tabular-nums', cell: (row) => formatCurrency(getInvoiceDue(row)) },
      {
        header: 'Sisa',
        className: 'tabular-nums',
        cell: (row) => <span className={getInvoiceRemaining(row) > 0 ? 'font-semibold text-slate-900' : 'text-slate-400'}>{formatCurrency(getInvoiceRemaining(row))}</span>,
      },
      { header: 'Status', cell: (row) => <InvoiceStatusBadge invoice={row} /> },
    ],
    [],
  );

  const exportExcel = (rows: InvoiceWithRelations[]) =>
    downloadXlsx(
      [
        ['Nama', 'NIS', 'Kelas', 'Tagihan', 'Periode', 'Jatuh tempo', 'Nominal', 'Potongan', 'Dibayar', 'Sisa', 'Status'],
        ...rows.map((row) => [
          row.student?.full_name ?? '',
          row.student?.identity_number ?? '',
          row.student?.class?.name ?? '',
          row.title,
          formatPeriod(row.period),
          row.due_date ?? '',
          String(row.amount),
          String(row.discount),
          String(row.paid_amount),
          String(getInvoiceRemaining(row)),
          INVOICE_STATUS_META[getInvoiceDisplayStatus(row)].label,
        ]),
      ],
      'tagihan-siswa.xlsx',
      'Tagihan',
    );

  const toolbar = (
    <div className="flex flex-wrap gap-2">
      <select aria-label="Filter kelas" className={selectClass} value={filter.classId ?? ''} onChange={(e) => setFilter({ ...filter, classId: e.target.value || undefined })}>
        <option value="">Semua kelas</option>
        {(classes.data ?? []).map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <select aria-label="Filter jenis biaya" className={selectClass} value={filter.feeTypeId ?? ''} onChange={(e) => setFilter({ ...filter, feeTypeId: e.target.value || undefined })}>
        <option value="">Semua biaya</option>
        {(feeTypes.data ?? []).map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter status"
        className={selectClass}
        value={filter.status ?? ''}
        onChange={(e) => setFilter({ ...filter, status: (e.target.value || undefined) as InvoiceFilter['status'] })}
      >
        {STATUS_FILTERS.map((item) => (
          <option key={item.label} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Tagihan & Pembayaran"
        description="SPP, uang pembangunan, seragam, dan biaya lain per siswa. Catat cicilan / pelunasan dan cetak kuitansi."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" icon={<Download className="size-4" />} disabled={!invoices.data?.length} onClick={() => invoices.data && exportExcel(invoices.data)}>
              Excel
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setBatchOpen(true)}>
              Buat Tagihan
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MoneyStat label="Total tagihan" value={totals.billed} />
        <MoneyStat label="Sudah dibayar" value={totals.paid} tone="green" />
        <MoneyStat label="Belum dibayar" value={totals.remaining} tone="amber" />
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Lewat jatuh tempo</p>
          <p className="mt-1 text-xl font-bold text-red-700">{totals.overdueCount} tagihan</p>
        </div>
      </div>

      <AsyncContent query={invoices}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.student?.full_name ?? ''} ${row.student?.identity_number ?? ''} ${row.title}`}
            searchPlaceholder="Cari nama siswa, NIS, atau tagihan..."
            toolbar={toolbar}
            emptyTitle="Tidak ada tagihan"
            actions={(row) => (
              <RowActions
                label={row.title}
                onEdit={() => setEditing(row)}
                onDelete={() =>
                  confirmAction(
                    Number(row.paid_amount) > 0
                      ? `Tagihan ${row.title} (${row.student?.full_name}) sudah dibayar ${formatCurrency(Number(row.paid_amount))}. Hapus beserta riwayat pembayarannya?`
                      : `Hapus tagihan ${row.title} untuk ${row.student?.full_name}?`,
                  ) && remove.mutate(row.id)
                }
              >
                <Button size="sm" variant={row.status === 'paid' ? 'secondary' : 'primary'} icon={<HandCoins className="size-4" />} onClick={() => setPayingId(row.id)}>
                  {row.status === 'paid' ? 'Detail' : 'Bayar'}
                </Button>
              </RowActions>
            )}
          />
        )}
      </AsyncContent>

      <InvoiceBatchModal open={batchOpen} onClose={() => setBatchOpen(false)} />
      <InvoiceEditModal invoice={editing} onClose={() => setEditing(null)} />
      <PaymentModal key={payingId ?? 'none'} invoiceId={payingId} onClose={() => setPayingId(null)} />
    </>
  );
}

export default function FinanceInvoicesPage() {
  return (
    <RequirePermission permission="finance:manage">
      <InvoicesContent />
    </RequirePermission>
  );
}
