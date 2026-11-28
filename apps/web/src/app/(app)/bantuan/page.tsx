'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LifeBuoy, Send } from 'lucide-react';
import {
  TICKET_CATEGORY_LABELS,
  TICKET_CATEGORY_OPTIONS,
  TICKET_STATUS_META,
  formatDateTime,
  queryKeys,
  validateTicket,
  type FieldErrors,
  type SupportTicketInput,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { PageHeader } from '@/components/ui/page-header';

const EMPTY: SupportTicketInput = { category: 'account', subject: '', description: '' };

export default function SupportPage() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const tickets = useQuery(queries.myTickets(profile.id));
  const [form, setForm] = useState<SupportTicketInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<SupportTicketInput>>({});

  const send = useSchoolMutation<SupportTicketInput>({
    mutationFn: (input) => getApi().system.createTicket(profile.id, input),
    invalidate: [queryKeys.tickets.all],
    successMessage: 'Laporan terkirim. Tim admin akan menindaklanjuti.',
    onSuccess: () => setForm(EMPTY),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateTicket(form);
    setErrors(validation.errors);
    if (validation.isValid) send.mutate(form);
  };

  return (
    <>
      <PageHeader title="Bantuan" description="Laporkan kendala aplikasi: tidak bisa login, data salah, error, atau permintaan lain." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <CardHeader title="Laporkan kendala" icon={<LifeBuoy className="size-5" />} />
          <CardBody>
            <form onSubmit={submit} className="space-y-4" noValidate>
              <SelectField
                label="Jenis kendala"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as SupportTicketInput['category'] })}
                options={TICKET_CATEGORY_OPTIONS}
              />
              <TextField label="Judul" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} error={errors.subject} placeholder="Contoh: Nilai PTS tidak muncul" />
              <TextAreaField
                label="Jelaskan kendalanya"
                required
                rows={5}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                error={errors.description}
                hint="Sebutkan menu, kelas/mapel terkait, dan apa yang terjadi."
              />
              <Button type="submit" icon={<Send className="size-4" />} loading={send.isPending} fullWidth>
                Kirim Laporan
              </Button>
            </form>
          </CardBody>
        </Card>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Laporan saya</h2>
          <AsyncContent
            query={tickets}
            isEmpty={(rows) => rows.length === 0}
            empty={
              <Card>
                <CardBody>
                  <EmptyState title="Belum ada laporan" description="Laporan yang Anda kirim dan tanggapannya tampil di sini." />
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
                      <span className="ml-auto text-xs text-slate-400">{formatDateTime(ticket.created_at)}</span>
                    </div>
                    <p className="mt-2 font-semibold text-slate-900">{ticket.subject}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{ticket.description}</p>
                    {ticket.response && (
                      <div className="mt-3 rounded-xl bg-primary-50 p-3 text-sm text-primary-900">
                        <p className="text-xs font-semibold text-primary-700">Tanggapan {ticket.handler ? `· ${ticket.handler.full_name}` : ''}</p>
                        <p className="mt-1 whitespace-pre-line">{ticket.response}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </AsyncContent>
        </section>
      </div>
    </>
  );
}
