import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import { colors, radius } from '@sekolah/shared';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  variant?: Variant;
  loading?: boolean;
  icon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_STYLES: Record<Variant, { background: string; text: string; border: string }> = {
  primary: { background: colors.primary[700], text: colors.white, border: colors.primary[700] },
  secondary: { background: colors.white, text: colors.gray[700], border: colors.border },
  ghost: { background: 'transparent', text: colors.primary[700], border: 'transparent' },
  danger: { background: '#dc2626', text: colors.white, border: '#dc2626' },
};

const HEIGHTS = { sm: 36, md: 44, lg: 52 } as const;

export function Button({ title, variant = 'primary', loading, icon, size = 'md', disabled, ...props }: ButtonProps) {
  const palette = VARIANT_STYLES[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(loading) }}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        { height: HEIGHTS[size], backgroundColor: palette.background, borderColor: palette.border },
        pressed && styles.pressed,
        inactive && styles.disabled,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[styles.text, { color: palette.text }, size === 'sm' && styles.textSm]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontSize: 15, fontWeight: '600' },
  textSm: { fontSize: 13 },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.55 },
});
