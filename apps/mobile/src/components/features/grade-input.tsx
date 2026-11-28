import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  collectScoreEntries,
  colors,
  queryKeys,
  radius,
  type GradeBatchInput,
} from '@sekolah/shared';
import { api, queries } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipSelect } from '@/components/ui/chip-select';
import { EmptyState, LoadingView } from '@/components/ui/feedback';
import { TextField } from '@/components/ui/text-field';
import { ClassPicker } from './class-picker';

/** Input nilai satu mapel untuk seluruh siswa di kelas. */
export function GradeInput() {
  const profile = useProfile();
  const period = useAcademicPeriod();
  const [classId, setClassId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [selectedTypeId, setAssessmentTypeId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [scores, setScores] = useState<Record<string, string>>({});
  const [invalidIds, setInvalidIds] = useState<string[]>([]);

  const subjects = useQuery(queries.subjects());
  const assessmentTypes = useQuery(queries.assessmentTypes());
  const teacherSubjects = useQuery(queries.teacherSubjects());
  const assessmentTypeId = selectedTypeId ?? assessmentTypes.data?.[0]?.id ?? null;
  const taughtIds = new Set((teacherSubjects.data ?? []).filter((row) => row.teacher_id === profile.id).map((row) => row.subject_id));
  const subjectOptions = (subjects.data ?? [])
    .filter((item) => profile.role !== 'teacher' || taughtIds.size === 0 || taughtIds.has(item.id))
    .map((item) => ({ value: item.id, label: item.name }));
  const students = useQuery(queries.students(classId));

  const changeClass = (id: string) => {
    setClassId(id);
    setScores({});
    setInvalidIds([]);
  };

  const save = useSchoolMutation<GradeBatchInput>({
    mutationFn: (input) => api.grades.createBatch(input, profile.id),
    invalidate: [queryKeys.grades.all],
    successMessage: 'Nilai berhasil disimpan.',
    onSuccess: () => setScores({}),
  });

  const handleSave = () => {
    if (!subjectId) return Alert.alert('Lengkapi data', 'Pilih mata pelajaran terlebih dahulu.');
    if (!assessmentTypeId) return Alert.alert('Lengkapi data', 'Jenis penilaian belum diatur admin.');
    const { entries, invalidStudentIds } = collectScoreEntries(scores);
    setInvalidIds(invalidStudentIds);
    if (invalidStudentIds.length > 0) return Alert.alert('Nilai tidak valid', 'Nilai harus berupa angka 0 - 100.');
    if (entries.length === 0) return Alert.alert('Belum ada nilai', 'Isi minimal satu nilai siswa.');
    save.mutate({
      subjectId,
      assessmentTypeId,
      semester: period.semester,
      academicYear: period.academicYear,
      description,
      entries,
    });
  };

  return (
    <View style={styles.gap}>
      <View style={styles.section}>
        <AppText variant="label">Kelas</AppText>
        <ClassPicker value={classId} onChange={changeClass} />
      </View>
      <View style={styles.section}>
        <AppText variant="label">Mata pelajaran</AppText>
        <ChipSelect
          accessibilityLabel="Pilih mata pelajaran"
          layout="wrap"
          value={subjectId}
          onChange={setSubjectId}
          options={subjectOptions}
        />
      </View>
      <View style={styles.section}>
        <AppText variant="label">Jenis penilaian</AppText>
        <ChipSelect
          accessibilityLabel="Jenis penilaian"
          layout="wrap"
          options={(assessmentTypes.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
          value={assessmentTypeId}
          onChange={setAssessmentTypeId}
        />
      </View>
      <TextField label="Keterangan (opsional)" placeholder="Contoh: Kuis Bab 2" value={description} onChangeText={setDescription} />

      <Card style={styles.list}>
        <View style={styles.listHeader}>
          <AppText variant="subtitle">Nilai siswa</AppText>
          <AppText variant="caption">Kosongkan bila belum ada nilai (0 - 100)</AppText>
        </View>
        {!classId || students.isPending ? (
          <LoadingView />
        ) : (students.data ?? []).length === 0 ? (
          <EmptyState title="Belum ada siswa di kelas ini" />
        ) : (
          (students.data ?? []).map((student) => (
            <View key={student.id} style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="subtitle" numberOfLines={1}>
                  {student.full_name}
                </AppText>
                <AppText variant="caption">NIS {student.identity_number ?? '-'}</AppText>
              </View>
              <TextInput
                accessibilityLabel={`Nilai ${student.full_name}`}
                keyboardType="decimal-pad"
                maxLength={5}
                placeholder="-"
                placeholderTextColor={colors.gray[400]}
                value={scores[student.id] ?? ''}
                onChangeText={(value) => setScores((current) => ({ ...current, [student.id]: value }))}
                style={[styles.scoreInput, invalidIds.includes(student.id) && styles.invalid]}
              />
            </View>
          ))
        )}
      </Card>

      <Button title="Simpan Nilai" size="lg" onPress={handleSave} loading={save.isPending} disabled={!classId} />
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 16 },
  section: { gap: 8 },
  flex: { flex: 1 },
  list: { padding: 0 },
  listHeader: { padding: 16, gap: 2, borderBottomWidth: 1, borderBottomColor: colors.gray[100] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  scoreInput: {
    width: 72,
    height: 44,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: radius.sm,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  invalid: { borderColor: '#f87171' },
});
