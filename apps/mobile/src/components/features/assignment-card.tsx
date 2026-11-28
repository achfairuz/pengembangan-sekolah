import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DUE_STATUS_META, colors, formatDateTime, getDueStatus, type AssignmentWithRelations } from '@sekolah/shared';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface AssignmentCardProps {
  assignment: AssignmentWithRelations;
  showClass?: boolean;
}

export function AssignmentCard({ assignment, showClass }: AssignmentCardProps) {
  const due = DUE_STATUS_META[getDueStatus(assignment.due_at)];

  return (
    <Card>
      <View style={styles.meta}>
        <Badge label={assignment.subject?.name ?? 'Mapel'} tone="primary" />
        {showClass && assignment.class && <Badge label={assignment.class.name} />}
        <Badge label={due.label} tone={due.tone} />
      </View>
      <AppText variant="subtitle">{assignment.title}</AppText>
      {assignment.description && (
        <AppText variant="body" style={styles.description}>
          {assignment.description}
        </AppText>
      )}
      <View style={styles.footer}>
        <Ionicons name="time-outline" size={14} color={colors.textMuted} />
        <AppText variant="caption">Tenggat {formatDateTime(assignment.due_at)}</AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  description: { marginTop: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10 },
});
