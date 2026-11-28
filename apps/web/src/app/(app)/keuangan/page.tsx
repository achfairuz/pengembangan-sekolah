'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Info, Printer, Wallet } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  formatPeriod,
  getInvoiceRemaining,
  isStaffRole,
  summarizeInvoices,
  type PayrollWithEmployee,
} from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { StudentSwitcher } from '@/components/features/dashboard/student-switcher';
import { InvoiceStatusBadge, MoneyStat, PayrollStatusBadge } from '@/components/features/finance/finance-ui';
import { PaymentModal } from '@/components/features/finance/payment-modal';
import { Payslip } from '@/components/features/finance/printables';
import { StudentNotLinked } from '@/components/features/shared/student-not-linked';
import { AsyncContent } from '@/components/ui/async-content';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page-header';

/** Tagihan siswa (dilihat siswa sendiri / orang tua). */
function StudentBills({ studentId }: { studentId: string }) {
  const queries = useSchoolQueries();
  const { settings } = useSchoolSettings();
  const invoices = useQuery(queries.invoices({ studentId }));
  const [openId, setOpenId] = useState<string | null>(null);
  const totals = useMemo(() => summarizeInvoices(invoices.data ?? []), [invoices.data]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <MoneyStat label="Belum dibayar" value={totals.remaining} tone={totals.remaining > 0 ? 'amber' : 'green'} />
        <MoneyStat label="Sudah dibayar" value={totals.paid} tone="green" />
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Lewat jatuh tempo</p>
          <p className={`mt-1 text-xl font-bold ${totals.overdueCount ? 'text-red-700' : 'text-slate-900'}`}>{totals.overdueCount} tagihan</p>
        </div>
      </div>

      {settings?.payment_info && (
        <div className="flex gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          <Info className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">Cara pembayaran</p>
            <p className="whitespace-pre-line">{settings.payment_info}</p>
          </div>
        </div>
      )}

      <AsyncContent
        query={invoices}
        isEmpty={(rows) => rows.length === 0}
        empty={
          <Card>
            <CardBody>
              <EmptyState icon={<Wallet className="size-6" />} title="Belum ada tagihan" description="Tagihan SPP & biaya sekolah akan tampil di sini." />
            </CardBody>
          </Card>
        }
      >
        {(rows) => (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {[...rows]
              .sort((a, b) => Number(a.status === 'paid') - Number(b.status === 'paid'))
              .map((invoice) => (
                <li key={invoice.id}>
                  <button type="button" onClick={() => setOpenId(invoice.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{invoice.title}</p>
                      <p className="text-xs text-slate-500">{invoice.due_date ? `Jatuh tempo ${formatDate(invoice.due_date)}` : 'Tanpa jatuh tempo'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums text-slate-900">
                        {invoice.status === 'paid' ? formatCurrency(Number(invoice.paid_amount)) : formatCurrency(getInvoiceRemaining(invoice))}
                      </p>
                      <InvoiceStatusBadge invoice={invoice} />
                    </div>
                    <ChevronRight className="size-4 text-slate-400" />
                  </button>
                </li>
              ))}
          </ul>
        )}
      </AsyncContent>

      <PaymentModal key={openId ?? 'none'} invoiceId={openId} canManage={false} onClose={() => setOpenId(null)} />
    </div>
  );
}

/** Slip gaji guru / staf (hanya yang sudah dibayar). */
function MyPayslips({ employeeId }: { employeeId: string }) {
  const queries = useSchoolQueries();
  const payrolls = useQuery(queries.myPayrolls(employeeId));
  const [printing, setPrinting] = useState<PayrollWithEmployee | null>(null);

  const print = (payroll: PayrollWithEmployee) => {
    setPrinting(payroll);
    setTimeout(() => window.print(), 50);
  };

  return (
    <>
      <AsyncContent
        query={payrolls}
        isEmpty={(rows) => rows.length === 0}
        empty={
          <Card>
            <CardBody>
              <EmptyState icon={<Wallet className="size-6" />} title="Belum ada slip gaji" description="Slip gaji tampil setelah bendahara menandai gaji bulan tersebut dibayar." />
            </CardBody>
          </Card>
        }
      >
        {(rows) => (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:hidden">
            {rows.map((payroll) => (
              <li key={payroll.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">Gaji {formatPeriod(payroll.period)}</p>
                  <p className="text-xs text-slate-500">{payroll.paid_at ? `Dibayar ${formatDate(payroll.paid_at)}` : ''}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums text-slate-900">{formatCurrency(Number(payroll.net_amount))}</p>
                  <PayrollStatusBadge status={payroll.status} />
                </div>
                <button type="button" onClick={() => print(payroll)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Cetak slip gaji" aria-label={`Cetak slip gaji ${formatPeriod(payroll.period)}`}>
                  <Printer className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </AsyncContent>
      {printing && (
        <div className="hidden print:block">
          <Payslip payroll={printing} />
        </div>
      )}
    </>
  );
}

export default function MyFinancePage() {
  const profile = useProfile();
  const scope = useViewerScope();

  if (isStaffRole(profile.role)) {
    return (
      <>
        <PageHeader title="Slip Gaji" description="Riwayat gaji yang sudah dibayarkan. Klik ikon printer untuk mencetak / simpan PDF." />
        <MyPayslips employeeId={profile.id} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Keuangan" description="Tagihan SPP, uang pembangunan, dan biaya sekolah lainnya beserta riwayat pembayaran." />
      <div className="mb-4">
        <StudentSwitcher />
      </div>
      {scope.studentId ? <StudentBills studentId={scope.studentId} /> : <StudentNotLinked />}
    </>
  );
}
