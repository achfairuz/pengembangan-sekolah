import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  ANNOUNCEMENT_CATEGORY_LABELS,
  ANNOUNCEMENT_CATEGORY_TONES,
  AUDIENCE_LABELS,
  formatRelativeDate,
  type AnnouncementWithAuthor,
} from '@sekolah/shared';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

export function AnnouncementCard({ announcement }: { announcement: AnnouncementWithAuthor }) {
  return (
    <Card
      accessibilityLabel={`Pengumuman ${announcement.title}`}
      onPress={() => router.push({ pathname: '/announcement/[id]', params: { id: announcement.id } })}
    >
      <View style={styles.meta}>
        {announcement.is_pinned && <Badge label="Disematkan" tone="warning" />}
        <Badge label={ANNOUNCEMENT_CATEGORY_LABELS[announcement.category]} tone={ANNOUNCEMENT_CATEGORY_TONES[announcement.category]} />
        <Badge label={AUDIENCE_LABELS[announcement.audience]} tone="primary" />
        <AppText variant="caption">{formatRelativeDate(announcement.created_at)}</AppText>
      </View>
      <AppText variant="subtitle">{announcement.title}</AppText>
      <AppText variant="body" numberOfLines={2} style={styles.content}>
        {announcement.content}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 6 },
  content: { marginTop: 4 },
});
