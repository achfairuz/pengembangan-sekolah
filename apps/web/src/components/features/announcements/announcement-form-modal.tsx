'use client';

import { useState } from 'react';
import {
  ANNOUNCEMENT_CATEGORY_OPTIONS,
  AUDIENCE_OPTIONS,
  can,
  queryKeys,
  toISODate,
  validateAnnouncement,
  type AnnouncementInput,
  type FieldErrors,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { TextAreaField, TextField } from '@/components/ui/form-field';
import { Alert } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/modal';

const emptyForm = (): AnnouncementInput => ({
  title: '',
  content: '',
  audience: 'all',
  category: 'general',
  isPinned: false,
  holiday: { startDate: toISODate(), endDate: toISODate() },
});

export function AnnouncementFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useProfile();
  const [form, setForm] = useState<AnnouncementInput>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors<AnnouncementInput>>({});
  const canPostHoliday = can(profile.role, 'announcement:holiday');
  const isHoliday = form.category === 'holiday';

  const categoryOptions = ANNOUNCEMENT_CATEGORY_OPTIONS.filter((option) => option.value !== 'holiday' || canPostHoliday);

  const close = () => {
    setForm(emptyForm());
    setErrors({});
    onClose();
  };

  const create = useSchoolMutation<AnnouncementInput>({
    mutationFn: (input) => getApi().announcements.create(input, profile.id),
    invalidate: [queryKeys.announcements.all, queryKeys.events.all],
    successMessage: isHoliday ? 'Pengumuman libur diterbitkan & masuk kalender.' : 'Pengumuman berhasil diterbitkan.',
    onSuccess: close,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = isHoliday ? form : { ...form, holiday: undefined };
    const validation = validateAnnouncement(input);
    setErrors(validation.errors);
    if (validation.isValid) create.mutate(input);
  };

  const setHoliday = (key: 'startDate' | 'endDate', value: string) =>
    setForm((current) => ({ ...current, holiday: { startDate: '', endDate: '', ...current.holiday, [key]: value } }));

  return (
    <Modal
      open={open}
      onClose={close}
      title="Buat Pengumuman"
      description="Pengumuman langsung terlihat oleh penerima yang dipilih."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Batal
          </Button>
          <Button type="submit" form="announcement-form" loading={create.isPending}>
            Terbitkan
          </Button>
        </>
      }
    >
      <form id="announcement-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-slate-700">Kategori</p>
          <ChipGroup
            label="Kategori"
            options={categoryOptions}
            value={form.category}
            onChange={(category) => setForm({ ...form, category, isPinned: category === 'holiday' || form.isPinned })}
          />
        </div>

        <TextField
          label="Judul"
          required
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
          error={errors.title}
          placeholder={isHoliday ? 'Contoh: Libur Hari Raya Idulfitri' : 'Contoh: Rapat Orang Tua Murid'}
        />

        {isHoliday && (
          <div className="space-y-2 rounded-xl border border-green-200 bg-green-50/60 p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Libur mulai" type="date" value={form.holiday?.startDate ?? ''} onChange={(e) => setHoliday('startDate', e.target.value)} />
              <TextField
                label="Sampai dengan"
                type="date"
                min={form.holiday?.startDate}
                value={form.holiday?.endDate ?? ''}
                onChange={(e) => setHoliday('endDate', e.target.value)}
              />
            </div>
            {errors.holiday ? <Alert>{errors.holiday}</Alert> : <p className="text-xs text-green-800">Tanggal ini otomatis masuk Kalender dan ditandai di jadwal pelajaran.</p>}
          </div>
        )}

        <TextAreaField
          label="Isi pengumuman"
          required
          value={form.content}
          onChange={(event) => setForm({ ...form, content: event.target.value })}
          error={errors.content}
          rows={5}
        />
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-slate-700">Ditujukan untuk</p>
          <ChipGroup label="Penerima" options={AUDIENCE_OPTIONS} value={form.audience} onChange={(audience) => setForm({ ...form, audience })} />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.isPinned ?? false}
            onChange={(event) => setForm({ ...form, isPinned: event.target.checked })}
            className="size-4 rounded border-slate-300 text-primary-700"
          />
          Sematkan di paling atas
        </label>
      </form>
    </Modal>
  );
}
