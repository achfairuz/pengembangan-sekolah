import { StyleSheet, View } from 'react-native';
import { SEMESTER_OPTIONS, type AcademicPeriod } from '@sekolah/shared';
import { AppText } from '@/components/ui/app-text';
import { ChipSelect } from '@/components/ui/chip-select';

export function PeriodPicker({ value, onChange }: { value: AcademicPeriod; onChange: (period: AcademicPeriod) => void }) {
  return (
    <View style={styles.container}>
      <ChipSelect
        accessibilityLabel="Pilih semester"
        options={SEMESTER_OPTIONS}
        value={value.semester}
        onChange={(semester) => onChange({ ...value, semester })}
      />
      <AppText variant="caption">Tahun ajaran {value.academicYear}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
});
