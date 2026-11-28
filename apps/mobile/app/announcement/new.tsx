import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  ANNOUNCEMENT_CATEGORY_OPTIONS,
  AUDIENCE_OPTIONS,
  can,
  colors,
  queryKeys,
  radius,
  toISODate,
  validateAnnouncement,
  type AnnouncementInput,
  type FieldErrors,
} from '@sekolah/shared';
import { api } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ChipSelect } from '@/components/ui/chip-select';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';

export default function NewAnnouncementScreen() {
  const profile = useProfile();
  const canPostHoliday = can(profile.role, 'announcement:holiday');
  const [form, setForm] = useState<AnnouncementInput>({
    title: '',
    content: '',
    audience: 'all',
    category: 'general',
    isPinned: false,
    holiday: { startDate: toISODate(), endDate: toISODate() },
  });
  const [errors, setErrors] = useState<FieldErrors<AnnouncementInput>>({});
  const isHoliday = form.category === 'holiday';

  const create = useSchoolMutation<AnnouncementInput>({
    mutationFn: (input) => api.announcements.create(input, profile.id),
    invalidate: [queryKeys.announcements.all, queryKeys.events.all],
    successMessage: isHoliday ? 'Pengumuman libur diterbitkan & masuk kalender.' : 'Pengumuman berhasil diterbitkan.',
    onSuccess: () => router.back(),
  });

  const submit = () => {
    const input = isHoliday ? form : { ...form, holiday: undefined };
    const validation = validateAnnouncement(input);
    setErrors(validation.errors);
    if (validation.isValid) create.mutate(input);
  };

  const setHoliday = (key: 'startDate' | 'endDate', value: string) =>
    setForm((current) => ({ ...current, holiday: { startDate: '', endDate: '', ...current.holiday, [key]: value.trim() } }));

  return (
    <Screen footer={<Button title="Terbitkan" size="lg" onPress={submit} loading={create.isPending} />}>
      <View style={styles.section}>
        <AppText variant="label">Kategori</AppText>
        <ChipSelect
          accessibilityLabel="Kategori"
          layout="wrap"
          options={ANNOUNCEMENT_CATEGORY_OPTIONS.filter((option) => option.value !== 'holiday' || canPostHoliday)}
          value={form.category}
          onChange={(category) => setForm({ ...form, category, isPinned: category === 'holiday' || form.isPinned })}
        />
      </View>
      <TextField label="Judul" value={form.title} onChangeText={(title) => setForm({ ...form, title })} error={errors.title} />

      {isHoliday && (
        <View style={styles.holiday}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <TextField
                label="Libur mulai"
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                value={form.holiday?.startDate}
                onChangeText={(value) => setHoliday('startDate', value)}
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label="Sampai"
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                value={form.holiday?.endDate}
                onChangeText={(value) => setHoliday('endDate', value)}
              />
            </View>
          </View>
          <AppText variant="caption" color={errors.holiday ? '#dc2626' : '#166534'}>
            {errors.holiday ?? 'Tanggal otomatis masuk Kalender dan ditandai di jadwal.'}
          </AppText>
        </View>
      )}

      <TextField label="Isi pengumuman" multiline value={form.content} onChangeText={(content) => setForm({ ...form, content })} error={errors.content} />
      <View style={styles.section}>
        <AppText variant="label">Ditujukan untuk</AppText>
        <ChipSelect
          accessibilityLabel="Penerima"
          layout="wrap"
          options={AUDIENCE_OPTIONS}
          value={form.audience}
          onChange={(audience) => setForm({ ...form, audience })}
        />
      </View>
      <View style={styles.switchRow}>
        <View style={styles.flex}>
          <AppText variant="subtitle">Sematkan di atas</AppText>
          <AppText variant="caption">Pengumuman penting tampil paling atas.</AppText>
        </View>
        <Switch
          value={form.isPinned}
          onValueChange={(isPinned) => setForm({ ...form, isPinned })}
          trackColor={{ true: colors.primary[500], false: colors.gray[300] }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 10 },
  holiday: { gap: 8, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
