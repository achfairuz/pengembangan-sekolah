import type { SchoolClient } from '../client';
import type {
  CashTransaction,
  CashTransactionInput,
  DateRange,
  FeeType,
  FeeTypeInput,
  FinanceSummary,
  InvoiceBatchInput,
  InvoiceFilter,
  InvoiceInput,
  InvoiceWithRelations,
  LedgerEntry,
  Payment,
  PaymentInput,
  PaymentWithReceiver,
  PayrollInput,
  PayrollStatus,
  PayrollWithEmployee,
  SalaryProfileInput,
  SalaryProfileWithEmployee,
} from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';
import { getInvoiceRemaining } from '../lib/finance';

const INVOICE_SELECT =
  '*, student:profiles!invoices_student_id_fkey!inner(id, full_name, identity_number, class_id, class:classes!profiles_class_id_fkey(id, name)), fee_type:fee_types(id, code, name, billing_cycle)';
const EMPLOYEE = 'employee:profiles!payrolls_employee_id_fkey(id, full_name, identity_number, role)';
const SALARY_EMPLOYEE = 'employee:profiles!salary_profiles_employee_id_fkey(id, full_name, identity_number, role)';
const CHUNK = 500;

const optionalText = (value?: string | null) => value?.trim() || null;

/**
 * Keuangan sekolah: jenis biaya, tagihan & pembayaran siswa, gaji pegawai,
 * kas masuk/keluar. Hak akses dijaga RLS (admin kelola; siswa/ortu hanya
 * tagihannya; pegawai hanya slip gajinya).
 */
export function createFinanceService(db: SchoolClient) {
  const service = {
    // ----- Jenis biaya -----
    async listFeeTypes(): Promise<FeeType[]> {
      return unwrap(await db.from('fee_types').select('*').order('is_active', { ascending: false }).order('name'));
    },

    async saveFeeType(id: string | null, input: FeeTypeInput): Promise<void> {
      const row = {
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        billing_cycle: input.billingCycle,
        default_amount: input.defaultAmount,
        description: optionalText(input.description),
        is_active: input.isActive,
      };
      assertOk(id ? await db.from('fee_types').update(row).eq('id', id) : await db.from('fee_types').insert(row));
    },

    async removeFeeType(id: string): Promise<void> {
      assertOk(await db.from('fee_types').delete().eq('id', id));
    },

    // ----- Tagihan -----
    async listInvoices(filter: InvoiceFilter = {}): Promise<InvoiceWithRelations[]> {
      let query = db.from('invoices').select(INVOICE_SELECT);
      if (filter.studentId) query = query.eq('student_id', filter.studentId);
      if (filter.classId) query = query.eq('student.class_id', filter.classId);
      if (filter.feeTypeId) query = query.eq('fee_type_id', filter.feeTypeId);
      if (filter.status === 'outstanding') query = query.neq('status', 'paid');
      else if (filter.status) query = query.eq('status', filter.status);
      const rows = unwrap(await query.order('due_date', { ascending: true, nullsFirst: false }).order('title'));
      return rows as unknown as InvoiceWithRelations[];
    },

    async getInvoice(id: string): Promise<InvoiceWithRelations> {
      return unwrap(await db.from('invoices').select(INVOICE_SELECT).eq('id', id).single()) as unknown as InvoiceWithRelations;
    },

    async createInvoice(input: InvoiceInput): Promise<void> {
      assertOk(
        await db.from('invoices').insert({
          student_id: input.studentId,
          fee_type_id: input.feeTypeId,
          period: input.period.trim(),
          title: input.title.trim(),
          amount: input.amount,
          discount: input.discount,
          due_date: input.dueDate || null,
          note: optionalText(input.note),
        }),
      );
    },

    async updateInvoice(id: string, input: Pick<InvoiceInput, 'title' | 'amount' | 'discount' | 'dueDate' | 'note'>): Promise<void> {
      assertOk(
        await db
          .from('invoices')
          .update({
            title: input.title.trim(),
            amount: input.amount,
            discount: input.discount,
            due_date: input.dueDate || null,
            note: optionalText(input.note),
          })
          .eq('id', id),
      );
    },

    async removeInvoice(id: string): Promise<void> {
      assertOk(await db.from('invoices').delete().eq('id', id));
    },

    /** Tagihan massal. Tagihan yang sudah ada (siswa + jenis + periode sama) dilewati. */
    async createInvoices(input: InvoiceBatchInput): Promise<{ created: number; skipped: number }> {
      const rows = input.studentIds.flatMap((studentId) =>
        input.periods.map((period) => ({
          student_id: studentId,
          fee_type_id: input.feeTypeId,
          period: period.period,
          title: period.title,
          amount: input.amount,
          due_date: period.dueDate || null,
        })),
      );
      let created = 0;
      for (let index = 0; index < rows.length; index += CHUNK) {
        const inserted = unwrap(
          await db
            .from('invoices')
            .upsert(rows.slice(index, index + CHUNK), { onConflict: 'student_id,fee_type_id,period', ignoreDuplicates: true })
            .select('id'),
        );
        created += inserted.length;
      }
      return { created, skipped: rows.length - created };
    },

    // ----- Pembayaran -----
    async listPayments(invoiceId: string): Promise<PaymentWithReceiver[]> {
      const rows = unwrap(
        await db
          .from('payments')
          .select('*, received_by_profile:profiles!payments_received_by_fkey(id, full_name)')
          .eq('invoice_id', invoiceId)
          .order('paid_at', { ascending: false })
          .order('created_at', { ascending: false }),
      );
      return rows as unknown as PaymentWithReceiver[];
    },

    /** Mencatat pembayaran. Mengembalikan data pembayaran beserta nomor kuitansi. */
    async recordPayment(input: PaymentInput): Promise<Payment> {
      return unwrap(
        await db
          .from('payments')
          .insert({
            invoice_id: input.invoiceId,
            amount: input.amount,
            paid_at: input.paidAt,
            method: input.method,
            note: optionalText(input.note),
          })
          .select('*')
          .single(),
      );
    },

    /** Lunasi sisa tagihan sekaligus (mis. dari daftar tagihan). */
    async payInFull(invoice: InvoiceWithRelations, paidAt: string, method: PaymentInput['method']): Promise<Payment> {
      return service.recordPayment({ invoiceId: invoice.id, amount: getInvoiceRemaining(invoice), paidAt, method });
    },

    async removePayment(id: string): Promise<void> {
      assertOk(await db.from('payments').delete().eq('id', id));
    },

    // ----- Gaji -----
    async listSalaryProfiles(): Promise<SalaryProfileWithEmployee[]> {
      const rows = unwrap(await db.from('salary_profiles').select(`*, ${SALARY_EMPLOYEE}`));
      return (rows as unknown as SalaryProfileWithEmployee[]).sort((a, b) =>
        (a.employee?.full_name ?? '').localeCompare(b.employee?.full_name ?? ''),
      );
    },

    async saveSalaryProfile(input: SalaryProfileInput): Promise<void> {
      assertOk(
        await db.from('salary_profiles').upsert(
          {
            employee_id: input.employeeId,
            base_salary: input.baseSalary,
            allowance: input.allowance,
            bank_name: optionalText(input.bankName),
            bank_account: optionalText(input.bankAccount),
          },
          { onConflict: 'employee_id' },
        ),
      );
    },

    async removeSalaryProfile(employeeId: string): Promise<void> {
      assertOk(await db.from('salary_profiles').delete().eq('employee_id', employeeId));
    },

    async listPayrolls(period: string): Promise<PayrollWithEmployee[]> {
      const rows = unwrap(await db.from('payrolls').select(`*, ${EMPLOYEE}`).eq('period', period));
      return (rows as unknown as PayrollWithEmployee[]).sort((a, b) => (a.employee?.full_name ?? '').localeCompare(b.employee?.full_name ?? ''));
    },

    /** Slip gaji milik pegawai (RLS hanya mengembalikan yang sudah dibayar). */
    async listMyPayrolls(employeeId: string): Promise<PayrollWithEmployee[]> {
      const rows = unwrap(
        await db.from('payrolls').select(`*, ${EMPLOYEE}`).eq('employee_id', employeeId).order('period', { ascending: false }),
      );
      return rows as unknown as PayrollWithEmployee[];
    },

    /** Buat draf gaji bulan tertentu dari data gaji tetap. Draf yang sudah ada tidak ditimpa. */
    async generatePayrolls(period: string): Promise<{ created: number; skipped: number }> {
      const profiles = unwrap(await db.from('salary_profiles').select('*'));
      if (profiles.length === 0) return { created: 0, skipped: 0 };
      const inserted = unwrap(
        await db
          .from('payrolls')
          .upsert(
            profiles.map((profile) => ({
              employee_id: profile.employee_id,
              period,
              base_salary: profile.base_salary,
              allowance: profile.allowance,
            })),
            { onConflict: 'employee_id,period', ignoreDuplicates: true },
          )
          .select('id'),
      );
      return { created: inserted.length, skipped: profiles.length - inserted.length };
    },

    async updatePayroll(id: string, input: PayrollInput): Promise<void> {
      assertOk(
        await db
          .from('payrolls')
          .update({
            base_salary: input.baseSalary,
            allowance: input.allowance,
            bonus: input.bonus,
            deduction: input.deduction,
            note: optionalText(input.note),
          })
          .eq('id', id),
      );
    },

    async setPayrollStatus(ids: string[], status: PayrollStatus): Promise<void> {
      if (ids.length === 0) return;
      assertOk(await db.from('payrolls').update({ status }).in('id', ids));
    },

    async removePayroll(id: string): Promise<void> {
      assertOk(await db.from('payrolls').delete().eq('id', id));
    },

    // ----- Kas -----
    async listCashTransactions(range: DateRange): Promise<CashTransaction[]> {
      return unwrap(
        await db
          .from('cash_transactions')
          .select('*')
          .gte('transaction_date', range.from)
          .lte('transaction_date', range.to)
          .order('transaction_date', { ascending: false })
          .order('created_at', { ascending: false }),
      );
    },

    async saveCashTransaction(id: string | null, input: CashTransactionInput): Promise<void> {
      const row = {
        type: input.type,
        category: input.category.trim(),
        amount: input.amount,
        transaction_date: input.transactionDate,
        description: input.description.trim(),
        reference: optionalText(input.reference),
      };
      assertOk(id ? await db.from('cash_transactions').update(row).eq('id', id) : await db.from('cash_transactions').insert(row));
    },

    async removeCashTransaction(id: string): Promise<void> {
      assertOk(await db.from('cash_transactions').delete().eq('id', id));
    },

    /** Buku kas gabungan (pembayaran siswa + gaji dibayar + kas manual). */
    async listLedger(range: DateRange): Promise<LedgerEntry[]> {
      return unwrap(
        await db
          .from('finance_ledger')
          .select('*')
          .gte('transaction_date', range.from)
          .lte('transaction_date', range.to)
          .order('transaction_date', { ascending: false }),
      );
    },

    async getSummary(range: DateRange): Promise<FinanceSummary> {
      const [ledger, outstanding] = await Promise.all([
        service.listLedger(range),
        db.from('invoices').select('amount, discount, paid_amount').neq('status', 'paid'),
      ]);
      const byCategory = new Map<string, FinanceSummary['byCategory'][number]>();
      let income = 0;
      let expense = 0;
      for (const entry of ledger) {
        const amount = Number(entry.amount);
        if (entry.type === 'income') income += amount;
        else expense += amount;
        const key = `${entry.type}:${entry.category}`;
        const current = byCategory.get(key) ?? { type: entry.type, category: entry.category, amount: 0 };
        current.amount += amount;
        byCategory.set(key, current);
      }
      return {
        income,
        expense,
        balance: income - expense,
        outstanding: unwrap(outstanding).reduce((sum, invoice) => sum + getInvoiceRemaining(invoice), 0),
        byCategory: [...byCategory.values()].sort((a, b) => b.amount - a.amount),
      };
    },
  };
  return service;
}

export type FinanceService = ReturnType<typeof createFinanceService>;
