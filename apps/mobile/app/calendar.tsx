import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  CALENDAR_EVENT_LABELS,
  CALENDAR_EVENT_TONES,
  colors,
  formatDate,
  groupEventsByMonth,
  radius,
  toISODate,
} from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useRefresh } from '@/hooks/use-refresh';
import { AppText } from '@/components/ui/app-text';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';

export default function CalendarScreen() {
  const today = toISODate();
  const query = useQuery(queries.events({ from: today, to: '9999-12-31' }));
  const { refreshing, onRefresh } = useRefresh(query.refetch);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <AsyncContent query={query} isEmpty={isEmptyArray} empty={<EmptyState icon="today-outline" title="Tidak ada agenda mendatang" />}>
        {(events) => (
          <View style={styles.gap}>
            {groupEventsByMonth(events).map((group) => (
              <View key={group.month} style={styles.gapSmall}>
                <AppText variant="label">{formatDate(`${group.month}-01`, { month: 'long', year: 'numeric' })}</AppText>
                {group.events.map((event) => (
                  <Card key={event.id} style={styles.event}>
                    <View style={styles.date}>
                      <AppText variant="heading">{Number(event.start_date.slice(8, 10))}</AppText>
                      <AppText variant="caption">{formatDate(event.start_date, { month: 'short' })}</AppText>
                    </View>
                    <View style={styles.flex}>
                      <Badge label={CALENDAR_EVENT_LABELS[event.type]} tone={CALENDAR_EVENT_TONES[event.type]} />
                      <AppText variant="subtitle" style={styles.title}>
                        {event.title}
                      </AppText>
                      <AppText variant="caption">
                        {event.start_date === event.end_date
                          ? formatDate(event.start_date)
                          : `${formatDate(event.start_date, { day: 'numeric', month: 'short' })} – ${formatDate(event.end_date)}`}
                      </AppText>
                      {event.description && <AppText variant="body">{event.description}</AppText>}
                    </View>
                  </Card>
                ))}
              </View>
            ))}
          </View>
        )}
      </AsyncContent>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 16 },
  gapSmall: { gap: 8 },
  flex: { flex: 1, gap: 2 },
  event: { flexDirection: 'row', gap: 12 },
  date: { width: 52, alignItems: 'center', paddingVertical: 6, borderRadius: radius.md, backgroundColor: colors.gray[50] },
  title: { marginTop: 4 },
});
