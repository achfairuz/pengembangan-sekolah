import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  ATTENDANCE_OPTIONS,
  ATTENDANCE_TONES,
  buildAttendanceDraft,
  colors,
  formatRelativeDate,
  getRecentDates,
  queryKeys,
  radius,
  summarizeAttendance,
  toneColors,
  type AttendanceBatchInput,
  type AttendanceDraft,
  type AttendanceStatus,
} from '@sekolah/shared';
import { api, queries } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipSelect } from '@/components/ui/chip-select';
import { EmptyState, LoadingView } from '@/components/ui/feedback';
import { ClassPicker } from './class-picker';

const DATE_OPTIONS = getRecentDates(7).map((value) => ({ value, label: formatRelativeDate(value) }));

/** Input absensi kelas: pilih kelas & tanggal, tap status tiap siswa, simpan. */
export function AttendanceRecorder() {
  const profile = useProfile();
  const [classId, setClassId] = useState<string | null>(null);
  const [date, setDate] = useState(DATE_OPTIONS[0]?.value ?? '');
  const [draft, setDraft] = useState<AttendanceDraft>({});

  const students = useQuery(queries.students(classId));
  const existing = useQuery(queries.classAttendances(classId, date));

  useEffect(() => {
    if (students.data && existing.data) setDraft(buildAttendanceDraft(students.data, existing.data));
  }, [students.data, existing.data]);

  const save = useSchoolMutation<AttendanceBatchInput>({
    mutationFn: (input) => api.attendances.saveBatch(input, profile.id),
    invalidate: [queryKeys.attendances.all],
    successMessage: 'Absensi berhasil disimpan.',
  });

  const setStatus = (studentId: string, status: AttendanceStatus) => setDraft((current) => ({ ...current, [studentId]: status }));
  const summary = summarizeAttendance(Object.values(draft).map((status) => ({ status })));

  const handleSave = () => {
    if (!classId) return;
    const entries = Object.entries(draft).map(([studentId, status]) => ({ studentId, status }));
    save.mutate({ classId, date, entries });
  };

  return (
    <View style={styles.gap}>
      <View style={styles.section}>
        <AppText variant="label">Kelas</AppText>
        <ClassPicker value={classId} onChange={setClassId} />
      </View>
      <View style={styles.section}>
        <AppText variant="label">Tanggal</AppText>
        <ChipSelect accessibilityLabel="Pilih tanggal" options={DATE_OPTIONS} value={date} onChange={setDate} />
      </View>

      <Card style={styles.list}>
        <View style={styles.listHeader}>
          <AppText variant="subtitle">Daftar siswa</AppText>
          <AppText variant="caption">
            Hadir {summary.present}/{summary.total}
            {(existing.data?.length ?? 0) > 0 ? ' · sudah diisi' : ''}
          </AppText>
        </View>

        {students.isPending || existing.isPending ? (
          <LoadingView />
        ) : (students.data ?? []).length === 0 ? (
          <EmptyState title="Belum ada siswa di kelas ini" />
        ) : (
          (students.data ?? []).map((student) => (
            <View key={student.id} style={styles.student}>
              <AppText variant="subtitle" numberOfLines={1}>
                {student.full_name}
              </AppText>
              <View style={styles.statusRow} accessibilityRole="radiogroup" accessibilityLabel={`Status ${student.full_name}`}>
                {ATTENDANCE_OPTIONS.map((option) => {
                  const active = draft[student.id] === option.value;
                  const tone = toneColors[ATTENDANCE_TONES[option.value]];
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setStatus(student.id, option.value)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      style={[
                        styles.statusButton,
                        active && { backgroundColor: tone.foreground, borderColor: tone.foreground },
                      ]}
                    >
                      <AppText variant="label" color={active ? colors.white : colors.gray[600]}>
                        {option.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </Card>

      <Button title="Simpan Absensi" size="lg" onPress={handleSave} loading={save.isPending} disabled={!classId || summary.total === 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 16 },
  section: { gap: 8 },
  list: { padding: 0 },
  listHeader: { padding: 16, gap: 2, borderBottomWidth: 1, borderBottomColor: colors.gray[100] },
  student: { paddingHorizontal: 16, paddingVertical: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: colors.gray[100] },
  statusRow: { flexDirection: 'row', gap: 6 },
  statusButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
