import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@sekolah/shared';
import { AppText } from './app-text';
import { Button } from './button';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function LoadingView({ label = 'Memuat...' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar">
      <ActivityIndicator color={colors.primary[600]} />
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: IconName;
}

export function EmptyState({ title, description, icon = 'file-tray-outline' }: EmptyStateProps) {
  return (
    <View style={styles.center}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={24} color={colors.gray[400]} />
      </View>
      <AppText variant="subtitle" style={styles.textCenter}>
        {title}
      </AppText>
      {description && (
        <AppText variant="caption" style={styles.textCenter}>
          {description}
        </AppText>
      )}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Ionicons name="alert-circle-outline" size={32} color="#ef4444" />
      <AppText variant="subtitle">Gagal memuat data</AppText>
      <AppText variant="caption" style={styles.textCenter}>
        {message}
      </AppText>
      {onRetry && <Button title="Coba lagi" variant="secondary" size="sm" onPress={onRetry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 16, gap: 8 },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCenter: { textAlign: 'center' },
});
