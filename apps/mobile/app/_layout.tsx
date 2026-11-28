import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { colors } from '@sekolah/shared';
import { authStore } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { LoadingView } from '@/components/ui/feedback';

function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });
}

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  const { status } = useAuth();

  useEffect(() => authStore.start(), []);

  // Bersihkan cache saat logout agar data akun sebelumnya tidak tampil.
  useEffect(() => {
    if (status === 'unauthenticated') queryClient.clear();
  }, [status, queryClient]);

  const isAuthenticated = status === 'authenticated';

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerTintColor: colors.primary[700],
            headerTitleStyle: { fontWeight: '700', color: colors.text },
            headerStyle: { backgroundColor: colors.white },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected guard={isAuthenticated}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="attendance" options={{ title: 'Absensi' }} />
            <Stack.Screen name="grades" options={{ title: 'Nilai' }} />
            <Stack.Screen name="exams" options={{ title: 'Kuis & Ujian' }} />
            {/* Layar ujian: tanpa header & gesture kembali agar siswa tidak keluar tanpa sengaja. */}
            <Stack.Screen name="exam/[id]" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="reports" options={{ title: 'Rapor' }} />
            <Stack.Screen name="calendar" options={{ title: 'Kalender Akademik' }} />
            <Stack.Screen name="organization" options={{ title: 'Struktur Sekolah' }} />
            <Stack.Screen name="finance" options={{ title: 'Keuangan' }} />
            <Stack.Screen name="support" options={{ title: 'Bantuan' }} />
            <Stack.Screen name="announcement/[id]" options={{ title: 'Pengumuman' }} />
            <Stack.Screen name="announcement/new" options={{ title: 'Buat Pengumuman', presentation: 'modal' }} />
            <Stack.Screen name="assignment/new" options={{ title: 'Buat Tugas', presentation: 'modal' }} />
            <Stack.Screen name="account/edit" options={{ title: 'Edit Profil' }} />
            <Stack.Screen name="account/password" options={{ title: 'Ganti Kata Sandi' }} />
          </Stack.Protected>
          <Stack.Protected guard={!isAuthenticated}>
            <Stack.Screen name="login" options={{ headerShown: false }} />
          </Stack.Protected>
        </Stack>
        {status === 'loading' && (
          <View style={styles.overlay}>
            <LoadingView label="Menyiapkan aplikasi..." />
          </View>
        )}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
});
