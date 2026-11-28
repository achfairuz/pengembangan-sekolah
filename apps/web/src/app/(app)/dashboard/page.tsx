'use client';

import { ROLE_LABELS, formatDate, getFirstName, getGreeting } from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { Badge } from '@/components/ui/badge';
import { LatestAnnouncements } from '@/components/features/dashboard/latest-announcements';
import { QuickMenu } from '@/components/features/dashboard/quick-menu';
import { StudentSwitcher } from '@/components/features/dashboard/student-switcher';
import { SummaryStats } from '@/components/features/dashboard/summary-stats';
import { TodaySchedule } from '@/components/features/dashboard/today-schedule';

export default function DashboardPage() {
  const profile = useProfile();
  const scope = useViewerScope();

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-700 to-primary-800 p-6 text-white shadow-sm">
        <p className="text-sm text-primary-100">{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
          {getGreeting()}, {getFirstName(profile.full_name)}!
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge className="bg-white/15 text-white">{ROLE_LABELS[profile.role]}</Badge>
          {profile.class && <Badge className="bg-white/15 text-white">Kelas {profile.class.name}</Badge>}
        </div>
        <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-white/10" aria-hidden />
      </section>

      <StudentSwitcher />
      <SummaryStats scope={scope} />
      <QuickMenu role={profile.role} />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <TodaySchedule scope={scope} />
        </div>
        <div className="lg:col-span-2">
          <LatestAnnouncements />
        </div>
      </div>
    </div>
  );
}
