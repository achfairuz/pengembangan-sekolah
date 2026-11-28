import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { buildPositionTree, colors, radius, type PositionNode } from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useRefresh } from '@/hooks/use-refresh';
import { AppText } from '@/components/ui/app-text';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';

function PositionTree({ nodes, depth = 0 }: { nodes: PositionNode[]; depth?: number }) {
  return (
    <View style={[styles.level, depth > 0 && styles.nested]}>
      {nodes.map((node) => (
        <View key={node.id} style={styles.gap}>
          <View style={[styles.card, depth === 0 && styles.root]}>
            {node.holder ? <Avatar name={node.holder.full_name} size={36} /> : <View style={styles.emptyAvatar} />}
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.primary[700]} weight="700">
                {node.name.toUpperCase()}
              </AppText>
              <AppText variant="subtitle" color={node.holder ? colors.text : colors.gray[400]}>
                {node.holder?.full_name ?? 'Belum diisi'}
              </AppText>
            </View>
          </View>
          {node.children.length > 0 && <PositionTree nodes={node.children} depth={depth + 1} />}
        </View>
      ))}
    </View>
  );
}

export default function OrganizationScreen() {
  const query = useQuery(queries.positions());
  const { refreshing, onRefresh } = useRefresh(query.refetch);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <AsyncContent query={query} isEmpty={isEmptyArray} empty={<EmptyState icon="git-network-outline" title="Struktur belum diatur" />}>
        {(positions) => <PositionTree nodes={buildPositionTree(positions)} />}
      </AsyncContent>
    </Screen>
  );
}

const styles = StyleSheet.create({
  level: { gap: 10 },
  nested: { marginLeft: 14, paddingLeft: 14, borderLeftWidth: 2, borderLeftColor: colors.gray[200] },
  gap: { gap: 10 },
  flex: { flex: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  root: { borderColor: colors.primary[200], backgroundColor: colors.primary[50] },
  emptyAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.gray[100] },
});
