import { StyleSheet, View } from 'react-native';
import { authStore } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { AppText } from '@/components/ui/app-text';
import { ChipSelect } from '@/components/ui/chip-select';

/** Orang tua dengan lebih dari satu anak dapat memilih anak yang datanya ditampilkan. */
export function StudentSwitcher() {
  const { profile, students, activeStudentId } = useAuth();
  if (profile?.role !== 'parent' || students.length < 2) return null;

  return (
    <View style={styles.container}>
      <AppText variant="caption">Lihat data anak</AppText>
      <ChipSelect
        accessibilityLabel="Pilih anak"
        value={activeStudentId}
        onChange={authStore.setActiveStudent}
        options={students.map((student) => ({ value: student.id, label: student.full_name }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
});
