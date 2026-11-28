import { StyleSheet, View } from 'react-native';
import { colors, formatTime, getLessonStatus, radius, type ScheduleWithRelations } from '@sekolah/shared';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';

interface ScheduleItemProps {
  schedule: ScheduleWithRelations;
  showClass?: boolean;
  highlightNow?: boolean;
}

export function ScheduleItem({ schedule, showClass, highlightNow }: ScheduleItemProps) {
  const status = highlightNow ? getLessonStatus(schedule) : 'upcoming';
  const secondary = showClass ? schedule.class?.name : schedule.teacher?.full_name;

  return (
    <View style={[styles.row, status === 'ongoing' && styles.ongoing, status === 'done' && styles.done]}>
      <View style={styles.time}>
        <AppText variant="label" color={colors.primary[700]}>
          {formatTime(schedule.start_time)}
        </AppText>
        <AppText variant="caption">{formatTime(schedule.end_time)}</AppText>
      </View>
      <View style={styles.info}>
        <AppText variant="subtitle" numberOfLines={1}>
          {schedule.subject?.name ?? '-'}
        </AppText>
        <AppText variant="caption" numberOfLines={1}>
          {[secondary, schedule.room].filter(Boolean).join(' · ')}
        </AppText>
      </View>
      {status === 'ongoing' && <Badge label="Berlangsung" tone="primary" />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.gray[100],
    backgroundColor: colors.white,
  },
  ongoing: { borderColor: colors.primary[200], backgroundColor: colors.primary[50] },
  done: { opacity: 0.55 },
  time: {
    width: 60,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.gray[50],
  },
  info: { flex: 1, gap: 2 },
});
