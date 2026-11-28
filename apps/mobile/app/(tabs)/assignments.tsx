import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { can, colors, getDueStatus } from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { AppText } from '@/components/ui/app-text';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { AssignmentCard } from '@/components/features/assignment-card';

export default function AssignmentsScreen() {
  const profile = useProfile();
  const scope = useViewerScope();
  const isStaff = can(profile.role, 'assignment:create');
  const filter = isStaff ? { teacherId: scope.teacherId } : { classId: scope.classId };
  const query = useQuery(queries.assignments(filter, isStaff || Boolean(scope.classId)));
  const { refreshing, onRefresh } = useRefresh(query.refetch);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {isStaff && (
        <Button
          title="Buat Tugas"
          icon={<Ionicons name="add" size={18} color={colors.white} />}
          onPress={() => router.push('/assignment/new')}
        />
      )}

      <AsyncContent
        query={query}
        isEmpty={isEmptyArray}
        empty={<EmptyState icon="clipboard-outline" title="Belum ada tugas" description="Tugas baru akan muncul di sini." />}
      >
        {(items) => {
          const active = items.filter((item) => getDueStatus(item.due_at) !== 'overdue');
          const past = items.filter((item) => getDueStatus(item.due_at) === 'overdue').reverse();
          return (
            <View style={styles.gap}>
              <AppText variant="label">Aktif ({active.length})</AppText>
              {active.length === 0 && <AppText variant="caption">Tidak ada tugas aktif. 🎉</AppText>}
              {active.map((item) => (
                <AssignmentCard key={item.id} assignment={item} showClass={isStaff} />
              ))}
              {past.length > 0 && (
                <>
                  <AppText variant="label" style={styles.pastLabel}>
                    Sudah lewat ({past.length})
                  </AppText>
                  {past.map((item) => (
                    <AssignmentCard key={item.id} assignment={item} showClass={isStaff} />
                  ))}
                </>
              )}
            </View>
          );
        }}
      </AsyncContent>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 10 },
  pastLabel: { marginTop: 12 },
});
