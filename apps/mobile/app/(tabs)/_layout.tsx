import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { NAV_ITEMS, colors } from '@sekolah/shared';
import { NAV_ICONS } from '@/components/features/nav-icons';
import type { MobileNavKey } from '@/lib/routes';

/** Menu tab bawah: 5 menu yang paling sering dipakai. Menu lain diakses dari Beranda & Profil. */
const TABS: { name: string; key: MobileNavKey }[] = [
  { name: 'index', key: 'dashboard' },
  { name: 'schedule', key: 'schedule' },
  { name: 'assignments', key: 'assignments' },
  { name: 'announcements', key: 'announcements' },
  { name: 'profile', key: 'profile' },
];

const labelOf = (key: MobileNavKey) => NAV_ITEMS.find((item) => item.key === key)?.label ?? key;
const ACTIVE_COLOR = colors.primary[700];
const INACTIVE_COLOR = colors.gray[400];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: ACTIVE_COLOR,
        tabBarInactiveTintColor: INACTIVE_COLOR,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.white },
        tabBarItemStyle: { paddingTop: 4 },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700', color: colors.text },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map(({ name, key }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: labelOf(key),
            // Beranda & Profil memakai header biru sendiri (HeroHeader).
            headerShown: key !== 'dashboard' && key !== 'profile',
            tabBarIcon: ({ size, focused }) => (
              <Ionicons
                name={focused ? NAV_ICONS[key].active : NAV_ICONS[key].inactive}
                color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
