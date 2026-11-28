import type { SchoolClient } from '../client';
import type {
  AuditLogWithActor,
  SupportTicketInput,
  SupportTicketWithPeople,
  TicketResponseInput,
  TicketStatus,
  UserRole,
} from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';

const TICKET_SELECT =
  '*, reporter:profiles!support_tickets_reporter_id_fkey(id, full_name, role), handler:profiles!support_tickets_handled_by_fkey(id, full_name)';

/**
 * Kontrol sistem oleh super admin (blokir, ubah role, paksa keluar, log aktivitas)
 * dan laporan kendala dari semua pengguna.
 */
export function createSystemService(db: SchoolClient) {
  return {
    // ----- Kontrol akun (super admin) -----
    async setBlocked(userId: string, blocked: boolean, reason?: string): Promise<void> {
      assertOk(await db.rpc('superadmin_set_blocked', { p_user_id: userId, p_blocked: blocked, p_reason: reason?.trim() || null }));
    },

    async setRole(userId: string, role: UserRole): Promise<void> {
      assertOk(await db.rpc('superadmin_set_role', { p_user_id: userId, p_role: role }));
    },

    async signOutUser(userId: string): Promise<void> {
      assertOk(await db.rpc('superadmin_sign_out_user', { p_user_id: userId }));
    },

    async listAuditLogs(limit = 200): Promise<AuditLogWithActor[]> {
      const rows = unwrap(
        await db
          .from('audit_logs')
          .select('*, actor:profiles!audit_logs_actor_id_fkey(id, full_name, role)')
          .order('created_at', { ascending: false })
          .limit(limit),
      );
      return rows as unknown as AuditLogWithActor[];
    },

    // ----- Laporan kendala -----
    async createTicket(reporterId: string, input: SupportTicketInput): Promise<void> {
      assertOk(
        await db.from('support_tickets').insert({
          reporter_id: reporterId,
          category: input.category,
          subject: input.subject.trim(),
          description: input.description.trim(),
        }),
      );
    },

    async listMyTickets(reporterId: string): Promise<SupportTicketWithPeople[]> {
      const rows = unwrap(
        await db.from('support_tickets').select(TICKET_SELECT).eq('reporter_id', reporterId).order('created_at', { ascending: false }),
      );
      return rows as unknown as SupportTicketWithPeople[];
    },

    async listTickets(status?: TicketStatus): Promise<SupportTicketWithPeople[]> {
      let query = db.from('support_tickets').select(TICKET_SELECT);
      if (status) query = query.eq('status', status);
      const rows = unwrap(await query.order('created_at', { ascending: false }));
      return rows as unknown as SupportTicketWithPeople[];
    },

    async respondTicket(id: string, input: TicketResponseInput): Promise<void> {
      assertOk(await db.from('support_tickets').update({ status: input.status, response: input.response.trim() || null }).eq('id', id));
    },

    async removeTicket(id: string): Promise<void> {
      assertOk(await db.from('support_tickets').delete().eq('id', id));
    },
  };
}

export type SystemService = ReturnType<typeof createSystemService>;
