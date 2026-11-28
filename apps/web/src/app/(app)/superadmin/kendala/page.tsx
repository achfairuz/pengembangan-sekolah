'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessageSquareReply, Trash2 } from 'lucide-react';
import {
  ROLE_LABELS,
  TICKET_CATEGORY_LABELS,
  TICKET_STATUS_META,
  TICKET_STATUS_OPTIONS,
  formatDateTime,
  queryKeys,
  type SupportTicketWithPeople,
  type TicketResponseInput,
  type TicketStatus,
} from '@sekolah/shared';
import { confirmAction } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip-group';
import { EmptyState } from '@/components/ui/feedback';
import { SelectField, TextAreaField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';

function RespondModal({ ticket, onClose }: { ticket: SupportTicketWithPeople | null; onClose: () => void }) {
  const [form, setForm] = useState<TicketResponseInput>({ status: 'in_progress', response: '' });

  useEffect(() => {
    if (ticket) setForm({ status: ticket.status === 'open' ? 'in_progress' : ticket.status, response: ticket.response ?? '' });
  }, [ticket]);

  const save = useSchoolMutation<TicketResponseInput>({
    mutationFn: (input) => getApi().system.respondTicket(ticket?.id ?? '', input),
    invalidate: [queryKeys.tickets.all],
    successMessage: 'Tanggapan disimpan.',
    onSuccess: onClose,
  });

  return (
    <Modal
      open={ticket !== null}
      onClose={onClose}
      title="Tanggapi Laporan"
      description={ticket ? `${ticket.subject} · ${ticket.reporter?.full_name ?? ''}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button loading={save.isPending} onClick={() => save.mutate(form)}>
            Simpan
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {ticket && <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{ticket.description}</p>}
        <SelectField label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TicketStatus })} options={TICKET_STATUS_OPTIONS} />
        <TextAreaField
          label="Tanggapan untuk pelapor"
          rows={4}
          value={form.response}
          onChange={(e) => setForm({ ...form, response: e.target.value })}
          placeholder="Contoh: Sandi sudah direset ke ... silakan login lalu ganti di menu Profil."
          hint="Tindakan akun (reset sandi, buka blokir, ubah role) dilakukan di menu Semua Akun."
        />
      </div>
    </Modal>
  );
}

function TicketsContent() {
  const queries = useSchoolQueries();
  const [status, setStatus] = useState<TicketStatus | 'all'>('open');
  const tickets = useQuery(queries.tickets(status === 'all' ? undefined : status));
  const [responding, setResponding] = useState<SupportTicketWithPeople | null>(null);

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().system.removeTicket(id),
    invalidate: [queryKeys.tickets.all],
    successMessage: 'Laporan dihapus.',
  });

  return (
    <>
      <PageHeader title="Laporan Kendala" description="Kendala yang dilaporkan guru, siswa, orang tua, dan admin lewat menu Bantuan." />
      <div className="mb-4">
        <ChipGroup
          label="Status"
          value={status}
          onChange={setStatus}
          options={[...TICKET_STATUS_OPTIONS, { value: 'all' as const, label: 'Semua' }]}
        />
      </div>
      <AsyncContent
        query={tickets}
        isEmpty={(rows) => rows.length === 0}
        empty={
          <Card>
            <CardBody>
              <EmptyState title="Tidak ada laporan" description="Belum ada laporan dengan status ini." />
            </CardBody>
          </Card>
        }
      >
        {(rows) => (
          <ul className="space-y-3">
            {rows.map((ticket) => (
              <li key={ticket.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={TICKET_STATUS_META[ticket.status].tone}>{TICKET_STATUS_META[ticket.status].label}</Badge>
                  <Badge>{TICKET_CATEGORY_LABELS[ticket.category]}</Badge>
                  <span className="text-sm text-slate-600">
                    {ticket.reporter?.full_name ?? 'Pengguna dihapus'}
                    {ticket.reporter ? ` · ${ROLE_LABELS[ticket.reporter.role]}` : ''}
                  </span>
                  <span className="ml-auto text-xs text-slate-400">{formatDateTime(ticket.created_at)}</span>
                </div>
                <p className="mt-2 font-semibold text-slate-900">{ticket.subject}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{ticket.description}</p>
                {ticket.response && (
                  <div className="mt-3 rounded-xl bg-primary-50 p-3 text-sm text-primary-900">
                    <p className="text-xs font-semibold text-primary-700">
                      Tanggapan{ticket.handler ? ` · ${ticket.handler.full_name}` : ''}
                      {ticket.resolved_at ? ` · selesai ${formatDateTime(ticket.resolved_at)}` : ''}
                    </p>
                    <p className="mt-1 whitespace-pre-line">{ticket.response}</p>
                  </div>
                )}
                <div className="mt-3 flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 className="size-4" />}
                    onClick={() => confirmAction(`Hapus laporan "${ticket.subject}"?`) && remove.mutate(ticket.id)}
                  >
                    Hapus
                  </Button>
                  <Button size="sm" icon={<MessageSquareReply className="size-4" />} onClick={() => setResponding(ticket)}>
                    Tanggapi
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AsyncContent>
      <RespondModal ticket={responding} onClose={() => setResponding(null)} />
    </>
  );
}

export default function SystemTicketsPage() {
  return (
    <RequirePermission permission="system:manage">
      <TicketsContent />
    </RequirePermission>
  );
}
