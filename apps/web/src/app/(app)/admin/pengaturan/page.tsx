'use client';

import { useEffect, useState } from 'react';
import {
  SEMESTER_OPTIONS,
  queryKeys,
  validateSchoolSettings,
  type FieldErrors,
  type SchoolSettingsInput,
} from '@sekolah/shared';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { PageHeader } from '@/components/ui/page-header';
import { RequirePermission } from '@/components/features/shared/admin-only';

const EMPTY: SchoolSettingsInput = { appName: '', schoolName: '', address: '', phone: '', email: '', academicYear: '', semester: 1, paymentInfo: '' };

export default function AdminSettingsPage() {
  const { settings, isLoading } = useSchoolSettings();
  const [form, setForm] = useState<SchoolSettingsInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<SchoolSettingsInput>>({});

  useEffect(() => {
    if (!settings) return;
    setForm({
      appName: settings.app_name,
      schoolName: settings.school_name,
      address: settings.address ?? '',
      phone: settings.phone ?? '',
      email: settings.email ?? '',
      paymentInfo: settings.payment_info ?? '',
      academicYear: settings.academic_year,
      semester: settings.semester,
    });
  }, [settings]);

  const save = useSchoolMutation<SchoolSettingsInput>({
    mutationFn: (input) => getApi().settings.save(input),
    invalidate: [queryKeys.settings()],
    successMessage: 'Pengaturan sekolah disimpan.',
  });

  const set = <K extends keyof SchoolSettingsInput>(key: K, value: SchoolSettingsInput[K]) => setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateSchoolSettings(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <RequirePermission>
      <PageHeader title="Pengaturan Sekolah" description="Identitas sekolah dan periode akademik yang sedang berjalan." />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2" noValidate>
        <Card>
          <CardHeader title="Identitas Sekolah" description="Tampil di halaman login, sidebar, dan rapor." />
          <CardBody className="space-y-4">
            <TextField label="Nama aplikasi" required value={form.appName} onChange={(e) => set('appName', e.target.value)} error={errors.appName} disabled={isLoading} />
            <TextField label="Nama sekolah" required value={form.schoolName} onChange={(e) => set('schoolName', e.target.value)} error={errors.schoolName} disabled={isLoading} />
            <TextField label="Alamat" value={form.address} onChange={(e) => set('address', e.target.value)} disabled={isLoading} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Telepon" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} disabled={isLoading} />
              <TextField label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} disabled={isLoading} />
            </div>
          </CardBody>
        </Card>
        <Card className="h-fit">
          <CardHeader title="Periode Akademik" description="Menentukan semester default untuk input nilai, KHS, dan rapor." />
          <CardBody className="space-y-4">
            <TextField
              label="Tahun ajaran aktif"
              required
              placeholder="2026/2027"
              value={form.academicYear}
              onChange={(e) => set('academicYear', e.target.value)}
              error={errors.academicYear}
              disabled={isLoading}
            />
            <SelectField label="Semester aktif" value={form.semester} onChange={(e) => set('semester', Number(e.target.value))} options={SEMESTER_OPTIONS} disabled={isLoading} />
            <TextAreaField
              label="Cara pembayaran (tampil di tagihan siswa/ortu)"
              rows={3}
              value={form.paymentInfo}
              onChange={(e) => set('paymentInfo', e.target.value)}
              placeholder="Transfer ke BRI 0123... a.n. Bendahara, atau tunai di ruang TU."
              disabled={isLoading}
            />
            <div className="flex justify-end pt-2">
              <Button type="submit" loading={save.isPending} disabled={isLoading}>
                Simpan Pengaturan
              </Button>
            </div>
          </CardBody>
        </Card>
      </form>
    </RequirePermission>
  );
}
