import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  addDays,
  formatDateTime,
  queryKeys,
  validateAssignment,
  type AssignmentInput,
  type FieldErrors,
} from '@sekolah/shared';
import { api, queries } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ChipSelect } from '@/components/ui/chip-select';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { ClassPicker } from '@/components/features/class-picker';

/** Pilihan tenggat cepat (pukul 23.59) — lebih mudah daripada date picker di HP. */
const DUE_PRESETS = [
  { value: 1, label: 'Besok' },
  { value: 3, label: '3 hari' },
  { value: 7, label: '1 minggu' },
  { value: 14, label: '2 minggu' },
];

function dueDateFromDays(days: number): string {
  const date = addDays(new Date(), days);
  date.setHours(23, 59, 0, 0);
  return date.toISOString();
}

export default function NewAssignmentScreen() {
  const profile = useProfile();
  const subjects = useQuery(queries.subjects());
  const [dueDays, setDueDays] = useState(7);
  const [form, setForm] = useState<Omit<AssignmentInput, 'dueAt'>>({ classId: '', subjectId: '', title: '', description: '' });
  const [errors, setErrors] = useState<FieldErrors<AssignmentInput>>({});

  const create = useSchoolMutation<AssignmentInput>({
    mutationFn: (input) => api.assignments.create(input, profile.id),
    invalidate: [queryKeys.assignments.all],
    successMessage: 'Tugas berhasil dibuat.',
    onSuccess: () => router.back(),
  });

  const dueAt = dueDateFromDays(dueDays);

  const submit = () => {
    const input = { ...form, dueAt };
    const validation = validateAssignment(input);
    setErrors(validation.errors);
    if (validation.isValid) create.mutate(input);
  };

  return (
    <Screen footer={<Button title="Simpan Tugas" size="lg" onPress={submit} loading={create.isPending} />}>
      <View style={styles.section}>
        <AppText variant="label">Kelas</AppText>
        <ClassPicker value={form.classId || null} onChange={(classId) => setForm((current) => ({ ...current, classId }))} />
        {errors.classId && <AppText variant="caption" color="#dc2626">{errors.classId}</AppText>}
      </View>
      <View style={styles.section}>
        <AppText variant="label">Mata pelajaran</AppText>
        <ChipSelect
          accessibilityLabel="Pilih mata pelajaran"
          layout="wrap"
          value={form.subjectId || null}
          onChange={(subjectId) => setForm({ ...form, subjectId })}
          options={(subjects.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
        />
        {errors.subjectId && <AppText variant="caption" color="#dc2626">{errors.subjectId}</AppText>}
      </View>
      <TextField label="Judul tugas" value={form.title} onChangeText={(title) => setForm({ ...form, title })} error={errors.title} />
      <TextField
        label="Instruksi (opsional)"
        multiline
        value={form.description}
        onChangeText={(description) => setForm({ ...form, description })}
      />
      <View style={styles.section}>
        <AppText variant="label">Tenggat</AppText>
        <ChipSelect accessibilityLabel="Pilih tenggat" options={DUE_PRESETS} value={dueDays} onChange={setDueDays} />
        <AppText variant="caption">Dikumpulkan paling lambat {formatDateTime(dueAt)}</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
});
