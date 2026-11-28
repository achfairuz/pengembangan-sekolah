import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { ROLE_LABELS, colors, getInitials, radius, type UserRole } from '@sekolah/shared';
import { authStore } from '@/lib/api';
import { NAV_ROUTES } from '@/lib/routes';
import { useAuth, useProfile } from '@/hooks/use-auth';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { AppText } from '@/components/ui/app-text';
import { HeroHeader } from '@/components/ui/hero-header';
import { MenuGroup, MenuRow } from '@/components/ui/menu-list';
import { Screen } from '@/components/ui/screen';

const IDENTITY_LABEL: Partial<Record<UserRole, string>> = { student: 'NIS', teacher: 'NIP' };

export default function ProfileScreen() {
  const profile = useProfile();
  const { email, students } = useAuth();
  const { settings } = useSchoolSettings();
  const identityLabel = IDENTITY_LABEL[profile.role];
  const isLearner = profile.role === 'student' || profile.role === 'parent';

  const confirmSignOut = () =>
    Alert.alert('Keluar dari akun?', 'Anda perlu masuk lagi untuk membuka aplikasi.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => void authStore.signOut() },
    ]);

  return (
    <Screen
      overlap={36}
      header={
        <HeroHeader bottomSpace={36}>
          <View style={styles.identity}>
            <View style={styles.avatarRing}>
              <View style={styles.avatar}>
                <AppText variant="title" color={colors.primary[700]}>
                  {getInitials(profile.full_name)}
                </AppText>
              </View>
            </View>
            <AppText variant="heading" color={colors.white} style={styles.center}>
              {profile.full_name}
            </AppText>
            <View style={styles.chips}>
              <View style={styles.chip}>
                <AppText variant="caption" weight="600" color={colors.white}>
                  {ROLE_LABELS[profile.role]}
                </AppText>
              </View>
              {profile.class && (
                <View style={styles.chip}>
                  <AppText variant="caption" weight="600" color={colors.white}>
                    Kelas {profile.class.name}
                  </AppText>
                </View>
              )}
            </View>
          </View>
        </HeroHeader>
      }
    >
      <MenuGroup title="Informasi akun">
        <MenuRow icon="mail-outline" label="Email" description={email ?? '-'} tone="info" />
        {identityLabel && <MenuRow icon="card-outline" label={identityLabel} description={profile.identity_number ?? 'Belum diisi admin'} tone="primary" />}
        <MenuRow icon="call-outline" label="Telepon" description={profile.phone ?? 'Belum diisi'} tone="success" />
        {profile.role === 'parent' && (
          <MenuRow
            icon="people-outline"
            label="Anak"
            description={students.length ? students.map((child) => `${child.full_name}${child.class ? ` (${child.class.name})` : ''}`).join(', ') : 'Belum ditautkan admin'}
            tone="warning"
          />
        )}
        {settings && <MenuRow icon="school-outline" label="Sekolah" description={settings.school_name} tone="neutral" />}
      </MenuGroup>

      <MenuGroup title="Pengaturan akun">
        <MenuRow icon="create-outline" label="Edit profil" description="Nama dan nomor telepon" onPress={() => router.push('/account/edit')} />
        <MenuRow icon="lock-closed-outline" label="Ganti kata sandi" description="Jaga keamanan akun Anda" tone="warning" onPress={() => router.push('/account/password')} />
      </MenuGroup>

      <MenuGroup title="Sekolah">
        {isLearner && <MenuRow icon="document-text-outline" label="Rapor" description="Laporan hasil belajar semester" tone="danger" onPress={() => router.push(NAV_ROUTES.reports)} />}
        <MenuRow icon="today-outline" label="Kalender akademik" description="Libur, ujian, dan kegiatan" tone="warning" onPress={() => router.push(NAV_ROUTES.calendar)} />
        <MenuRow icon="git-network-outline" label="Struktur sekolah" description="Pimpinan dan staf" tone="info" onPress={() => router.push(NAV_ROUTES.organization)} />
      </MenuGroup>

      <MenuGroup>
        <MenuRow icon="log-out-outline" label="Keluar" destructive onPress={confirmSignOut} />
      </MenuGroup>

      <AppText variant="caption" style={styles.center}>
        {settings?.app_name ?? ''} versi {Constants.expoConfig?.version ?? '-'}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: 8 },
  avatarRing: { padding: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.25)' },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.18)' },
  center: { textAlign: 'center' },
});
