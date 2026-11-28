import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { DAY_LABELS, isAdminRole, SCHOOL_DAY_OPTIONS, getDateOfWeekday, getIsoDayOfWeek, sortByTime } from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { ChipSelect } from '@/components/ui/chip-select';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { ClassPicker } from '@/components/features/class-picker';
import { HolidayNotice } from '@/components/features/holiday-notice';
import { ScheduleItem } from '@/components/features/schedule-item';

export default function ScheduleScreen() {
  const scope = useViewerScope();
  const [day, setDay] = useState(() => Math.min(getIsoDayOfWeek(), 6));
  const [adminClassId, setAdminClassId] = useState<string | null>(null);

  const isAdmin = isAdminRole(scope.role);
  const classId = isAdmin ? adminClassId : scope.classId;
  const hasScope = Boolean(classId || scope.teacherId);
  const query = useQuery(queries.schedules({ classId, teacherId: scope.teacherId, dayOfWeek: day }, hasScope));
  const { refreshing, onRefresh } = useRefresh(query.refetch);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {isAdmin && <ClassPicker value={adminClassId} onChange={setAdminClassId} />}
      <ChipSelect accessibilityLabel="Pilih hari" options={SCHOOL_DAY_OPTIONS} value={day} onChange={setDay} />
      <HolidayNotice date={getDateOfWeekday(day)} />

      {hasScope ? (
        <AsyncContent
          query={query}
          isEmpty={isEmptyArray}
          empty={<EmptyState icon="cafe-outline" title={`Tidak ada pelajaran hari ${DAY_LABELS[day]}`} />}
        >
          {(items) => (
            <View style={styles.list}>
              {sortByTime(items).map((item) => (
                <ScheduleItem
                  key={item.id}
                  schedule={item}
                  showClass={scope.role === 'teacher'}
                  highlightNow={day === getIsoDayOfWeek()}
                />
              ))}
            </View>
          )}
        </AsyncContent>
      ) : (
        <EmptyState title="Kelas belum ditentukan" description="Hubungi admin sekolah untuk mengatur kelas Anda." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
});
