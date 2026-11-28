import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@sekolah/shared';

interface ChipOption<T extends string | number> {
  value: T;
  label: string;
}

interface ChipSelectProps<T extends string | number> {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** `scroll` untuk satu baris yang bisa digeser, `wrap` untuk beberapa baris. */
  layout?: 'scroll' | 'wrap';
  accessibilityLabel?: string;
}

/** Pemilih berbentuk chip, lebih cepat dari dropdown untuk opsi yang sedikit. */
export function ChipSelect<T extends string | number>({
  options,
  value,
  onChange,
  layout = 'scroll',
  accessibilityLabel,
}: ChipSelectProps<T>) {
  const chips = options.map((option) => {
    const active = option.value === value;
    return (
      <Pressable
        key={option.value}
        onPress={() => onChange(option.value)}
        accessibilityRole="radio"
        accessibilityState={{ selected: active }}
        style={[styles.chip, active && styles.chipActive]}
        hitSlop={4}
      >
        <Text style={[styles.text, active && styles.textActive]}>{option.label}</Text>
      </Pressable>
    );
  });

  if (layout === 'wrap') {
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.wrap}>
        {chips}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={styles.row}
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.primary[700], borderColor: colors.primary[700] },
  text: { fontSize: 13, fontWeight: '600', color: colors.gray[600] },
  textActive: { color: colors.white },
});
