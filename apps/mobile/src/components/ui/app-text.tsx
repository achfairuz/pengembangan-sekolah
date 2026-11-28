import { StyleSheet, Text, type TextProps } from 'react-native';
import { colors } from '@sekolah/shared';

type Variant = 'title' | 'heading' | 'subtitle' | 'body' | 'caption' | 'label';

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  weight?: '400' | '500' | '600' | '700';
}

export function AppText({ variant = 'body', color, weight, style, ...props }: AppTextProps) {
  return <Text style={[styles[variant], color ? { color } : null, weight ? { fontWeight: weight } : null, style]} {...props} />;
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  body: { fontSize: 14, color: colors.gray[700], lineHeight: 20 },
  caption: { fontSize: 12, color: colors.textMuted },
  label: { fontSize: 13, fontWeight: '600', color: colors.gray[700] },
});
