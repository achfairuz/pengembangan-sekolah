import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { can, colors } from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { AnnouncementCard } from '@/components/features/announcement-card';

export default function AnnouncementsScreen() {
  const profile = useProfile();
  const query = useQuery(queries.announcements());
  const { refreshing, onRefresh } = useRefresh(query.refetch);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      {can(profile.role, 'announcement:create') && (
        <Button
          title="Buat Pengumuman"
          icon={<Ionicons name="add" size={18} color={colors.white} />}
          onPress={() => router.push('/announcement/new')}
        />
      )}
      <AsyncContent
        query={query}
        isEmpty={isEmptyArray}
        empty={<EmptyState icon="megaphone-outline" title="Belum ada pengumuman" />}
      >
        {(items) => (
          <View style={styles.list}>
            {items.map((item) => (
              <AnnouncementCard key={item.id} announcement={item} />
            ))}
          </View>
        )}
      </AsyncContent>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
});
