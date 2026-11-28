import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  INVOICE_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYROLL_STATUS_META,
  colors,
  formatCurrency,
  formatDate,
  formatPeriod,
  getInvoiceDisplayStatus,
  getInvoiceRemaining,
  isStaffRole,
  queryKeys,
  radius,
  summarizeInvoices,
  type InvoiceWithRelations,
  type PayrollWithEmployee,
} from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorView, LoadingView } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { StudentSwitcher } from '@/components/features/student-switcher';

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <AppText variant={strong ? 'label' : 'caption'}>{label}</AppText>
      <AppText variant={strong ? 'subtitle' : 'body'}>{value}</AppText>
    </View>
  );
}

/** Satu tagihan; ketuk untuk melihat rincian & riwayat pembayaran. */
function InvoiceCard({ invoice }: { invoice: InvoiceWithRelations }) {
  const [open, setOpen] = useState(false);
  const payments = useQuery(queries.payments(open ? invoice.id : null));
  const meta = INVOICE_STATUS_META[getInvoiceDisplayStatus(invoice)];
  const remaining = getInvoiceRemaining(invoice);

  return (
    <Card onPress={() => setOpen(!open)} accessibilityLabel={`${invoice.title}, ${meta.label}`} style={styles.gap}>
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <AppText variant="subtitle">{invoice.title}</AppText>
          <AppText variant="caption">{invoice.due_date ? `Jatuh tempo ${formatDate(invoice.due_date)}` : 'Tanpa jatuh tempo'}</AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="subtitle">{formatCurrency(invoice.status === 'paid' ? Number(invoice.paid_amount) : remaining)}</AppText>
          <Badge label={meta.label} tone={meta.tone} />
        </View>
      </View>

      {open && (
        <View style={styles.details}>
          <Row label="Nominal" value={formatCurrency(Number(invoice.amount))} />
          {Number(invoice.discount) > 0 && <Row label="Potongan" value={`− ${formatCurrency(Number(invoice.discount))}`} />}
          <Row label="Sudah dibayar" value={formatCurrency(Number(invoice.paid_amount))} />
          <Row label="Sisa" value={formatCurrency(remaining)} strong />
          {invoice.note && <AppText variant="caption">Catatan: {invoice.note}</AppText>}

          <AppText variant="label" style={styles.historyTitle}>
            Riwayat pembayaran
          </AppText>
          {payments.isPending ? (
            <AppText variant="caption">Memuat...</AppText>
          ) : (payments.data ?? []).length === 0 ? (
            <AppText variant="caption">Belum ada pembayaran.</AppText>
          ) : (
            (payments.data ?? []).map((payment) => (
              <View key={payment.id} style={styles.payment}>
                <Ionicons name="receipt-outline" size={18} color={colors.primary[700]} />
                <View style={styles.flex}>
                  <AppText variant="label">{formatCurrency(Number(payment.amount))}</AppText>
                  <AppText variant="caption">
                    {formatDate(payment.paid_at)} · {PAYMENT_METHOD_LABELS[payment.method]} · {payment.receipt_no}
                  </AppText>
                </View>
              </View>
            ))
          )}
        </View>
      )}
    </Card>
  );
}

function StudentBills({ studentId }: { studentId: string }) {
  const { settings } = useSchoolSettings();
  const invoices = useQuery(queries.invoices({ studentId }));
  if (invoices.isPending) return <LoadingView />;
  if (invoices.isError) return <ErrorView message="Tagihan gagal dimuat." onRetry={() => void invoices.refetch()} />;

  const rows = [...invoices.data].sort((a, b) => Number(a.status === 'paid') - Number(b.status === 'paid'));
  const totals = summarizeInvoices(rows);

  return (
    <>
      <View style={styles.stats}>
        <View style={[styles.stat, styles.statWarn]}>
          <AppText variant="caption">Belum dibayar</AppText>
          <AppText variant="heading" color="#b45309">
            {formatCurrency(totals.remaining)}
          </AppText>
        </View>
        <View style={[styles.stat, styles.statOk]}>
          <AppText variant="caption">Sudah dibayar</AppText>
          <AppText variant="heading" color="#15803d">
            {formatCurrency(totals.paid)}
          </AppText>
        </View>
      </View>
      {totals.overdueCount > 0 && (
        <AppText variant="label" color="#dc2626">
          {totals.overdueCount} tagihan lewat jatuh tempo.
        </AppText>
      )}
      {settings?.payment_info && (
        <Card style={[styles.gap, styles.info]}>
          <AppText variant="label" color="#075985">
            Cara pembayaran
          </AppText>
          <AppText variant="body">{settings.payment_info}</AppText>
        </Card>
      )}
      {rows.length === 0 ? (
        <EmptyState icon="wallet-outline" title="Belum ada tagihan" description="Tagihan SPP & biaya sekolah akan tampil di sini." />
      ) : (
        rows.map((invoice) => <InvoiceCard key={invoice.id} invoice={invoice} />)
      )}
    </>
  );
}

function PayslipCard({ payroll }: { payroll: PayrollWithEmployee }) {
  const [open, setOpen] = useState(false);
  const meta = PAYROLL_STATUS_META[payroll.status];
  return (
    <Card onPress={() => setOpen(!open)} accessibilityLabel={`Gaji ${formatPeriod(payroll.period)}`} style={styles.gap}>
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <AppText variant="subtitle">Gaji {formatPeriod(payroll.period)}</AppText>
          <AppText variant="caption">{payroll.paid_at ? `Dibayar ${formatDate(payroll.paid_at)}` : ''}</AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="subtitle">{formatCurrency(Number(payroll.net_amount))}</AppText>
          <Badge label={meta.label} tone={meta.tone} />
        </View>
      </View>
      {open && (
        <View style={styles.details}>
          <Row label="Gaji pokok" value={formatCurrency(Number(payroll.base_salary))} />
          <Row label="Tunjangan" value={formatCurrency(Number(payroll.allowance))} />
          <Row label="Bonus / lembur" value={formatCurrency(Number(payroll.bonus))} />
          <Row label="Potongan" value={`− ${formatCurrency(Number(payroll.deduction))}`} />
          <Row label="Gaji bersih" value={formatCurrency(Number(payroll.net_amount))} strong />
          {payroll.note && <AppText variant="caption">Catatan: {payroll.note}</AppText>}
        </View>
      )}
    </Card>
  );
}

function MyPayslips({ employeeId }: { employeeId: string }) {
  const payrolls = useQuery(queries.myPayrolls(employeeId));
  if (payrolls.isPending) return <LoadingView />;
  if (payrolls.isError) return <ErrorView message="Slip gaji gagal dimuat." onRetry={() => void payrolls.refetch()} />;
  if (payrolls.data.length === 0) {
    return <EmptyState icon="wallet-outline" title="Belum ada slip gaji" description="Slip gaji tampil setelah bendahara menandai gaji bulan tersebut dibayar." />;
  }
  return (
    <>
      <AppText variant="caption">Ketuk untuk melihat rincian. Cetak slip tersedia di versi web.</AppText>
      {payrolls.data.map((payroll) => (
        <PayslipCard key={payroll.id} payroll={payroll} />
      ))}
    </>
  );
}

export default function FinanceScreen() {
  const profile = useProfile();
  const scope = useViewerScope();
  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = useRefresh(() => queryClient.invalidateQueries({ queryKey: queryKeys.finance.all }));

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {isStaffRole(profile.role) ? (
        <MyPayslips employeeId={profile.id} />
      ) : (
        <>
          <StudentSwitcher />
          {scope.studentId ? (
            <StudentBills studentId={scope.studentId} />
          ) : (
            <EmptyState title="Data siswa belum terhubung" description="Hubungi admin sekolah untuk menautkan akun Anda." />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 8 },
  headerRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end', gap: 4 },
  details: { gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyTitle: { marginTop: 6 },
  payment: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 4 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, padding: 14, borderRadius: radius.lg, gap: 2, borderWidth: 1 },
  statWarn: { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
  statOk: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  info: { backgroundColor: '#f0f9ff', borderColor: '#bae6fd' },
});
