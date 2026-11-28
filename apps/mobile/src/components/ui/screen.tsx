import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, spacing } from '@sekolah/shared';

interface ScreenProps {
  children: React.ReactNode;
  /** Aktifkan pull-to-refresh. */
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Gunakan `['top']` untuk layar tanpa header navigasi. */
  edges?: Edge[];
  /** Header penuh lebar (mis. HeroHeader) di atas konten ber-padding. */
  header?: React.ReactNode;
  /** Geser konten ke atas agar kartu pertama menumpuk di header. */
  overlap?: number;
  footer?: React.ReactNode;
}

/** Wadah standar setiap layar: safe area, scroll, pull-to-refresh, keyboard. */
export function Screen({ children, refreshing = false, onRefresh, edges = [], header, overlap = 0, footer }: ScreenProps) {
  return (
    <SafeAreaView edges={edges} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={header ? colors.white : colors.primary[600]}
                colors={[colors.primary[600]]}
              />
            ) : undefined
          }
        >
          {header}
          <View style={[styles.content, overlap ? { marginTop: -overlap } : null]}>{children}</View>
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { paddingBottom: spacing.xxl },
  content: { padding: spacing.lg, gap: spacing.lg },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
});
