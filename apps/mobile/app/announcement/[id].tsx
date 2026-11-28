import { Alert, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { AUDIENCE_LABELS, formatDateTime, isAdminRole, queryKeys } from '@sekolah/shared';
import { api, queries } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { AppText } from '@/components/ui/app-text';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';

export default function AnnouncementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useProfile();
  const query = useQuery(queries.announcement(id ?? ''));

  const remove = useSchoolMutation<string>({
    mutationFn: (announcementId) => api.announcements.remove(announcementId),
    invalidate: [queryKeys.announcements.all],
    successMessage: 'Pengumuman dihapus.',
    onSuccess: () => router.back(),
  });

  const confirmDelete = (announcementId: string) =>
    Alert.alert('Hapus pengumuman', 'Pengumuman yang dihapus tidak dapat dikembalikan.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => remove.mutate(announcementId) },
    ]);

  return (
    <Screen>
      <AsyncContent query={query}>
        {(announcement) => {
          const canDelete = isAdminRole(profile.role) || announcement.author_id === profile.id;
          return (
            <>
              <Card style={styles.gap}>
                <View style={styles.meta}>
                  {announcement.is_pinned && <Badge label="Disematkan" tone="warning" />}
                  <Badge label={`Untuk: ${AUDIENCE_LABELS[announcement.audience]}`} tone="primary" />
                </View>
                <AppText variant="heading">{announcement.title}</AppText>
                <AppText variant="caption">
                  {announcement.author?.full_name ?? 'Sekolah'} · {formatDateTime(announcement.created_at)}
                </AppText>
                <AppText variant="body" style={styles.content}>
                  {announcement.content}
                </AppText>
              </Card>
              {canDelete && (
                <Button
                  title="Hapus Pengumuman"
                  variant="secondary"
                  loading={remove.isPending}
                  onPress={() => confirmDelete(announcement.id)}
                />
              )}
            </>
          );
        }}
      </AsyncContent>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 8 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  content: { marginTop: 8, fontSize: 15, lineHeight: 23 },
});
