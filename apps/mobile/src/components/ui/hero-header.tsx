import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@sekolah/shared';

interface HeroHeaderProps {
  children: React.ReactNode;
  /** Ruang ekstra di bawah agar kartu berikutnya bisa menumpuk (lihat Screen `overlap`). */
  bottomSpace?: number;
}

/**
 * Header biru penuh lebar yang menyatu dengan status bar.
 * Status bar otomatis putih selama layar ini sedang dibuka.
 */
export function HeroHeader({ children, bottomSpace = 24 }: HeroHeaderProps) {
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  return (
    <View style={[styles.hero, { paddingTop: insets.top + 16, paddingBottom: bottomSpace + 20 }]}>
      <View style={[styles.circle, styles.circleLarge]} />
      <View style={[styles.circle, styles.circleSmall]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary[700],
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  circle: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
  circleLarge: { width: 220, height: 220, top: -80, right: -60 },
  circleSmall: { width: 120, height: 120, bottom: -50, left: -30 },
});
