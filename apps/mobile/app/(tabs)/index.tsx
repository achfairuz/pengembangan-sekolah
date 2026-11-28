import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DAY_LABELS,
  ROLE_LABELS,
  colors,
  formatDate,
  getFirstName,
  getGreeting,
  getInitials,
  getIsoDayOfWeek,
  radius,
  sortByTime,
  toISODate,
  toneColors,
} from '@sekolah/shared';
import { queries } from '@/lib/api';
import { NAV_ROUTES, getMobileNavItems } from '@/lib/routes';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { AppText } from '@/components/ui/app-text';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { EmptyState } from '@/components/ui/feedback';
import { HeroHeader } from '@/components/ui/hero-header';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { AnnouncementCard } from '@/components/features/announcement-card';
import { HolidayNotice } from '@/components/features/holiday-notice';
import { HomeStats } from '@/components/features/home-stats';
import { NAV_ICONS } from '@/components/features/nav-icons';
import { ScheduleItem } from '@/components/features/schedule-item';
import { StudentSwitcher } from '@/components/features/student-switcher';

export default function HomeScreen() {
  const profile = useProfile();
  const scope = useViewerScope();
  const queryClient = useQueryClient();
  const today = getIsoDayOfWeek();
  const hasScheduleScope = Boolean(scope.classId || scope.teacherId);
  const hasStats = scope.role === 'teacher' || Boolean(scope.studentId);

  const schedules = useQuery(
    queries.schedules({ classId: scope.classId, teacherId: scope.teacherId, dayOfWeek: today }, hasScheduleScope),
  );
  const announcements = useQuery(queries.announcements(3));
  const { refreshing, onRefresh } = useRefresh(() => queryClient.invalidateQueries());

  const menu = getMobileNavItems(profile.role).filter((item) => item.key !== 'dashboard' && item.key !== 'profile');
  const subtitle = [ROLE_LABELS[profile.role], profile.class?.name && `Kelas ${profile.class.name}`, scope.activeStudent && `Anak: ${scope.activeStudent.full_name}`]
    .filter(Boolean)
    .join(' · ');

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={onRefresh}
      overlap={hasStats ? 44 : 0}
      header={
        <HeroHeader bottomSpace={hasStats ? 44 : 8}>
          <View style={styles.heroRow}>
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.primary[100]}>
                {formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </AppText>
              <AppText variant="title" color={colors.white} numberOfLines={1}>
                {getGreeting()}, {getFirstName(profile.full_name)}! 👋
              </AppText>
              <AppText variant="caption" color={colors.primary[100]} numberOfLines={1}>
                {subtitle}
              </AppText>
            </View>
            <Pressable
              onPress={() => router.push(NAV_ROUTES.profile)}
              accessibilityRole="button"
              accessibilityLabel="Buka profil"
              style={styles.avatar}
            >
              <AppText variant="subtitle" color={colors.primary[700]}>
                {getInitials(profile.full_name)}
              </AppText>
            </Pressable>
          </View>
        </HeroHeader>
      }
    >
      <HomeStats scope={scope} />
      <StudentSwitcher />

      <View style={styles.section}>
        <SectionHeader title="Menu" />
        <View style={styles.menu}>
          {menu.map((item) => {
            const tone = toneColors[NAV_ICONS[item.key].tone];
            return (
              <Pressable
                key={item.key}
                onPress={() => router.push(NAV_ROUTES[item.key])}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              >
                <View style={[styles.menuIcon, { backgroundColor: tone.background }]}>
                  <Ionicons name={NAV_ICONS[item.key].inactive} size={24} color={tone.foreground} />
                </View>
                <AppText variant="caption" weight="600" color={colors.gray[700]} numberOfLines={2} style={styles.menuLabel}>
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title={`Jadwal ${DAY_LABELS[today]}`} actionLabel="Lihat semua" onAction={() => router.push(NAV_ROUTES.schedule)} />
        <HolidayNotice date={toISODate()} />
        {hasScheduleScope ? (
          <AsyncContent query={schedules} isEmpty={isEmptyArray} empty={<EmptyState icon="cafe-outline" title="Tidak ada pelajaran hari ini" />}>
            {(items) => (
              <View style={styles.list}>
                {sortByTime(items).map((item) => (
                  <ScheduleItem key={item.id} schedule={item} showClass={scope.role === 'teacher'} highlightNow />
                ))}
              </View>
            )}
          </AsyncContent>
        ) : (
          <EmptyState title="Jadwal per kelas" description="Buka menu Jadwal untuk memilih kelas." />
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Pengumuman terbaru" actionLabel="Semua" onAction={() => router.push(NAV_ROUTES.announcements)} />
        <AsyncContent query={announcements} isEmpty={isEmptyArray} empty={<EmptyState icon="megaphone-outline" title="Belum ada pengumuman" />}>
          {(items) => (
            <View style={styles.list}>
              {items.map((item) => (
                <AnnouncementCard key={item.id} announcement={item} />
              ))}
            </View>
          )}
        </AsyncContent>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: 10 },
  menu: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
  },
  menuItem: { width: '25%', alignItems: 'center', paddingVertical: 10, gap: 6, borderRadius: radius.md },
  menuIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { textAlign: 'center', paddingHorizontal: 2 },
  pressed: { backgroundColor: colors.gray[50] },
  list: { gap: 8 },
});
