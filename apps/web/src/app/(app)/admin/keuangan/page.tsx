'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Download, Scale, TriangleAlert } from 'lucide-react';
import {
  CASH_FLOW_LABELS,
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  getNavItemsForRole,
  type FinanceSummary,
  type LedgerEntry,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { getNavHref } from '@/lib/routes';
import { downloadXlsx } from '@/lib/spreadsheet';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { MonthRangePicker, useMonthRange } from '@/components/features/finance/month-range';
import { NAV_ICONS } from '@/components/layout/nav-icons';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';

const SOURCE_LABELS: Record<LedgerEntry['source'], string> = { payment: 'Pembayaran siswa', payroll: 'Gaji', manual: 'Kas' };

const LEDGER_COLUMNS: Column<LedgerEntry>[] = [
  { header: 'Tanggal', className: 'whitespace-nowrap', cell: (row) => formatDate(row.transaction_date) },
  {
    header: 'Keterangan',
    cell: (row) => (
      <div>
        <p className="text-slate-900">{row.description}</p>
        <p className="text-xs text-slate-500">
          {row.category} · {SOURCE_LABELS[row.source]}
          {row.reference ? ` · ${row.reference}` : ''}
        </p>
      </div>
    ),
  },
  {
    header: 'Nominal',
    className: 'tabular-nums text-right whitespace-nowrap',
    cell: (row) => (
      <span className={row.type === 'income' ? 'font-semibold text-green-700' : 'font-semibold text-red-700'}>
        {row.type === 'income' ? '+' : '−'} {formatCurrency(Number(row.amount))}
      </span>
    ),
  },
];

function CategoryBars({ summary, type }: { summary: FinanceSummary; type: 'income' | 'expense' }) {
  const items = summary.byCategory.filter((item) => item.type === type);
  const max = Math.max(...items.map((item) => item.amount), 1);
  const bar = type === 'income' ? 'bg-green-500' : 'bg-red-500';
  return (
    <Card>
      <CardHeader title={`${CASH_FLOW_LABELS[type]} per kategori`} />
      <CardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada data.</p>
        ) : (
          items.map((item) => (
            <div key={item.category} className="space-y-1">
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate text-slate-700">{item.category}</span>
                <span className="font-medium tabular-nums text-slate-900">{formatCurrency(item.amount)}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className={`h-2 rounded-full ${bar}`} style={{ width: `${(item.amount / max) * 100}%` }} />
              </div>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );
}

function OverviewContent() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const range = useMonthRange();
  const summary = useQuery(queries.financeSummary(range.range));
  const ledger = useQuery(queries.ledger(range.range));
  const shortcuts = getNavItemsForRole(profile.role, 'finance').filter((item) => item.key !== 'financeOverview');

  const exportLedger = (rows: LedgerEntry[]) =>
    downloadXlsx(
      [
        ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Referensi', 'Sumber', 'Nominal'],
        ...[...rows]
          .reverse()
          .map((row) => [row.transaction_date, CASH_FLOW_LABELS[row.type], row.category, row.description, row.reference ?? '', SOURCE_LABELS[row.source], String(row.amount)]),
      ],
      `buku-kas-${range.from}_${range.to}.xlsx`,
      'Buku Kas',
    );

  return (
    <>
      <PageHeader title="Ringkasan Keuangan" description="Pemasukan (SPP & biaya siswa, BOS, sumbangan) dan pengeluaran (gaji, pembangunan, operasional)." />

      <div className="mb-5 flex flex-wrap gap-2">
        {shortcuts.map((item) => {
          const Icon = NAV_ICONS[item.key];
          return (
            <Link
              key={item.key}
              href={getNavHref(item.key)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-primary-200 hover:text-primary-700"
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="mb-4">
        <MonthRangePicker state={range} />
      </div>

      <AsyncContent query={summary}>
        {(data) => (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Pemasukan" value={formatCurrencyCompact(data.income)} hint={formatCurrency(data.income)} icon={<ArrowDownLeft className="size-5" />} tone="success" />
              <StatCard label="Pengeluaran" value={formatCurrencyCompact(data.expense)} hint={formatCurrency(data.expense)} icon={<ArrowUpRight className="size-5" />} tone="danger" />
              <StatCard
                label="Saldo periode"
                value={formatCurrencyCompact(data.balance)}
                hint={range.label}
                icon={<Scale className="size-5" />}
                tone={data.balance >= 0 ? 'primary' : 'danger'}
              />
              <StatCard label="Tunggakan siswa" value={formatCurrencyCompact(data.outstanding)} hint="Semua tagihan belum lunas" icon={<TriangleAlert className="size-5" />} tone="warning" />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <CategoryBars summary={data} type="income" />
              <CategoryBars summary={data} type="expense" />
            </div>
          </div>
        )}
      </AsyncContent>

      <div className="mb-3 mt-6 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Buku Kas</h2>
          <p className="text-sm text-slate-500">
            {range.label} · <Badge tone="info">otomatis dari pembayaran, gaji, dan kas</Badge>
          </p>
        </div>
        <Button variant="secondary" icon={<Download className="size-4" />} disabled={!ledger.data?.length} onClick={() => ledger.data && exportLedger(ledger.data)}>
          Excel
        </Button>
      </div>
      <AsyncContent query={ledger}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={LEDGER_COLUMNS}
            rowKey={(row) => `${row.source}-${row.id}`}
            searchText={(row) => `${row.description} ${row.category} ${row.reference ?? ''}`}
            searchPlaceholder="Cari transaksi..."
            emptyTitle="Belum ada transaksi di periode ini"
          />
        )}
      </AsyncContent>
    </>
  );
}

export default function FinanceOverviewPage() {
  return (
    <RequirePermission permission="finance:manage">
      <OverviewContent />
    </RequirePermission>
  );
}
