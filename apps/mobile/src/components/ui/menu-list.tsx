import { Children, Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, toneColors, type Tone } from '@sekolah/shared';
import { AppText } from './app-text';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Kelompok menu bergaya pengaturan: judul kecil + kartu berisi baris-baris. */
export function MenuGroup({ title, children }: { title?: string; children: React.ReactNode }) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.group}>
      {title && (
        <AppText variant="caption" weight="600" style={styles.groupTitle}>
          {title.toUpperCase()}
        </AppText>
      )}
      <View style={styles.card}>
        {items.map((child, index) => (
          <Fragment key={index}>
            {index > 0 && <View style={styles.divider} />}
            {child}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

interface MenuRowProps {
  icon: IconName;
  label: string;
  /** Teks kecil di bawah label. */
  description?: string;
  /** Nilai di sisi kanan (mis. NIS, versi). */
  value?: string;
  tone?: Tone;
  onPress?: () => void;
  destructive?: boolean;
}

/** Satu baris menu/informasi: ikon berwarna, label, nilai, dan panah bila bisa ditekan. */
export function MenuRow({ icon, label, description, value, tone = 'primary', onPress, destructive }: MenuRowProps) {
  const palette = destructive ? toneColors.danger : toneColors[tone];

  const content = (
    <>
      <View style={[styles.icon, { backgroundColor: palette.background }]}>
        <Ionicons name={icon} size={18} color={palette.foreground} />
      </View>
      <View style={styles.text}>
        <AppText variant="subtitle" color={destructive ? palette.foreground : colors.text} numberOfLines={1}>
          {label}
        </AppText>
        {description && (
          <AppText variant="caption" numberOfLines={2}>
            {description}
          </AppText>
        )}
      </View>
      {value && (
        <AppText variant="body" color={colors.textMuted} numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      )}
      {onPress && !destructive && <Ionicons name="chevron-forward" size={18} color={colors.gray[300]} />}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  groupTitle: { marginLeft: 4, letterSpacing: 0.6 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: colors.gray[100], marginLeft: 60 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  pressed: { backgroundColor: colors.gray[50] },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 1 },
  value: { maxWidth: '45%' },
});
