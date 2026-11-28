'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Plus } from 'lucide-react';
import {
  CALENDAR_EVENT_LABELS,
  CALENDAR_EVENT_OPTIONS,
  CALENDAR_EVENT_TONES,
  can,
  formatDate,
  groupEventsByMonth,
  queryKeys,
  toISODate,
  validateCalendarEvent,
  type CalendarEvent,
  type CalendarEventInput,
  type FieldErrors,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip-group';
import { RowActions } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/feedback';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';

const formatRange = (event: CalendarEvent) =>
  event.start_date === event.end_date
    ? formatDate(event.start_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : `${formatDate(event.start_date, { day: 'numeric', month: 'short' })} – ${formatDate(event.end_date)}`;

function EventFormModal({ open, item, onClose }: { open: boolean; item: CalendarEvent | null; onClose: () => void }) {
  const profile = useProfile();
  const [form, setForm] = useState<CalendarEventInput>({ title: '', description: '', type: 'holiday', startDate: '', endDate: '' });
  const [errors, setErrors] = useState<FieldErrors<CalendarEventInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    const today = toISODate();
    setForm(
      item
        ? { title: item.title, description: item.description ?? '', type: item.type, startDate: item.start_date, endDate: item.end_date }
        : { title: '', description: '', type: 'holiday', startDate: today, endDate: today },
    );
  }, [open, item]);

  const save = useSchoolMutation<CalendarEventInput>({
    mutationFn: (input) => (item ? getApi().school.updateEvent(item.id, input) : getApi().school.createEvent(input, profile.id)),
    invalidate: [queryKeys.events.all],
    successMessage: 'Agenda disimpan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateCalendarEvent(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Agenda' : 'Tambah Agenda'}
      description="Agenda bertipe Libur otomatis ditandai di jadwal pelajaran."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="event-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="event-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <TextField label="Judul" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={errors.title} />
        </div>
        <SelectField label="Jenis" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CalendarEventInput['type'] })} options={CALENDAR_EVENT_OPTIONS} />
        <div className="hidden sm:block" />
        <TextField label="Mulai" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} error={errors.startDate} />
        <TextField label="Selesai" type="date" min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} error={errors.endDate} />
        <div className="sm:col-span-2">
          <TextAreaField label="Keterangan" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
        </div>
      </form>
    </Modal>
  );
}

type Filter = 'upcoming' | 'all';

export default function CalendarPage() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const events = useQuery(queries.events());
  const modal = useCrudModal<CalendarEvent>();
  const [filter, setFilter] = useState<Filter>('upcoming');
  const canManage = can(profile.role, 'calendar:manage');
  const today = toISODate();

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().school.removeEvent(id),
    invalidate: [queryKeys.events.all],
    successMessage: 'Agenda dihapus.',
  });

  return (
    <>
      <PageHeader
        title="Kalender Akademik"
        description="Hari libur, ujian, dan kegiatan sekolah."
        action={
          canManage && (
            <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
              Tambah Agenda
            </Button>
          )
        }
      />
      <div className="mb-4">
        <ChipGroup
          label="Filter agenda"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'upcoming', label: 'Akan datang' },
            { value: 'all', label: 'Semua' },
          ]}
        />
      </div>

      <AsyncContent
        query={events}
        isEmpty={isEmptyArray}
        empty={<EmptyState icon={<CalendarClock className="size-6" />} title="Belum ada agenda" />}
      >
        {(items) => {
          const visible = filter === 'upcoming' ? items.filter((item) => item.end_date >= today) : items;
          if (visible.length === 0) return <EmptyState title="Tidak ada agenda mendatang" />;
          return (
            <div className="space-y-6">
              {groupEventsByMonth(visible).map((group) => (
                <section key={group.month}>
                  <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                    {formatDate(`${group.month}-01`, { month: 'long', year: 'numeric' })}
                  </h2>
                  <Card>
                    <ul className="divide-y divide-slate-100">
                      {group.events.map((event) => {
                        const ongoing = event.start_date <= today && event.end_date >= today;
                        return (
                          <li key={event.id} className="flex items-start gap-4 px-5 py-4">
                            <div className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-slate-50 py-2">
                              <span className="text-xl font-bold text-slate-900">{Number(event.start_date.slice(8, 10))}</span>
                              <span className="text-xs text-slate-500">{formatDate(event.start_date, { month: 'short' })}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="mb-1 flex flex-wrap items-center gap-2">
                                <Badge tone={CALENDAR_EVENT_TONES[event.type]}>{CALENDAR_EVENT_LABELS[event.type]}</Badge>
                                {ongoing && <Badge tone="primary">Sedang berlangsung</Badge>}
                              </div>
                              <p className="font-semibold text-slate-900">{event.title}</p>
                              <p className="text-sm text-slate-500">{formatRange(event)}</p>
                              {event.description && <p className="mt-1 text-sm text-slate-600">{event.description}</p>}
                            </div>
                            {canManage && (
                              <RowActions
                                label={event.title}
                                onEdit={() => modal.openEdit(event)}
                                onDelete={() => confirmAction(`Hapus agenda "${event.title}"?`) && remove.mutate(event.id)}
                              />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </Card>
                </section>
              ))}
            </div>
          );
        }}
      </AsyncContent>

      {canManage && <EventFormModal open={modal.open} item={modal.editing} onClose={modal.close} />}
    </>
  );
}
