import { StyleSheet, Text, View } from 'react-native';
import { colors, getInitials } from '@sekolah/shared';

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]} accessibilityElementsHidden>
      <Text style={[styles.text, { fontSize: size * 0.36 }]}>{getInitials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.primary[100], alignItems: 'center', justifyContent: 'center' },
  text: { color: colors.primary[700], fontWeight: '700' },
});
