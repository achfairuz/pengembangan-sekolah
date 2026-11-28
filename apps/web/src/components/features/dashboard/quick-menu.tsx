import Link from 'next/link';
import { getNavDescription, getNavItemsForRole, type UserRole } from '@sekolah/shared';
import { getNavHref } from '@/lib/routes';
import { NAV_ICONS } from '@/components/layout/nav-icons';

export function QuickMenu({ role }: { role: UserRole }) {
  const items = getNavItemsForRole(role, 'main').filter((item) => item.key !== 'dashboard' && item.key !== 'profile');

  return (
    <section aria-label="Akses cepat" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => {
        const Icon = NAV_ICONS[item.key];
        return (
          <Link
            key={item.key}
            href={getNavHref(item.key)}
            className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md"
          >
            <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition group-hover:bg-primary-700 group-hover:text-white">
              <Icon className="size-5" />
            </div>
            <p className="font-semibold text-slate-900">{item.label}</p>
            <p className="text-xs text-slate-500">{getNavDescription(item, role)}</p>
          </Link>
        );
      })}
    </section>
  );
}
