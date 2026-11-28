import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { findHolidayOn, formatDate, radius } from '@sekolah/shared';
import { queries } from '@/lib/api';
import { AppText } from '@/components/ui/app-text';

/** Pemberitahuan bila tanggal tertentu adalah hari libur (dari kalender akademik). */
export function HolidayNotice({ date }: { date: string }) {
  const { data: events = [] } = useQuery(queries.events({ from: date, to: date }));
  const holiday = findHolidayOn(date, events);
  if (!holiday) return null;

  return (
    <View style={styles.box} accessibilityRole="alert">
      <Ionicons name="sunny-outline" size={20} color="#15803d" />
      <View style={styles.flex}>
        <AppText variant="subtitle" color="#14532d">
          Libur: {holiday.title}
        </AppText>
        <AppText variant="caption" color="#166534">
          {formatDate(holiday.start_date, { day: 'numeric', month: 'long' })} – {formatDate(holiday.end_date)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    backgroundColor: '#f0fdf4',
  },
  flex: { flex: 1 },
});
