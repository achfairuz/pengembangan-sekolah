'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { NAV_GROUP_LABELS, ROLE_LABELS, getNavItemsForRole, type NavGroup, type NavItem, type ProfileWithClass } from '@sekolah/shared';
import { getNavHref } from '@/lib/routes';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui/avatar';
import { SchoolBrand } from '@/components/features/school/school-brand';
import { NAV_ICONS } from './nav-icons';

interface SidebarProps {
  profile: ProfileWithClass;
  onNavigate?: () => void;
  onSignOut: () => void;
}

const SECTION_GROUPS: Exclude<NavGroup, 'main'>[] = ['admin', 'finance', 'system'];

/** Menu aktif = href terpanjang yang cocok (agar /admin/keuangan tidak ikut aktif di /admin/keuangan/kas). */
function findActiveHref(pathname: string, items: NavItem[]): string | null {
  return items
    .map((item) => getNavHref(item.key))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0] ?? null;
}

function NavLinks({ items, activeHref, onNavigate }: { items: NavItem[]; activeHref: string | null; onNavigate?: () => void }) {
  return (
    <>
      {items.map((item) => {
        const href = getNavHref(item.key);
        const active = href === activeHref;
        const Icon = NAV_ICONS[item.key];
        return (
          <Link
            key={item.key}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
              active ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
            )}
          >
            <Icon className="size-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function Sidebar({ profile, onNavigate, onSignOut }: SidebarProps) {
  const pathname = usePathname();
  const mainItems = getNavItemsForRole(profile.role, 'main');
  const sections = SECTION_GROUPS.map((group) => ({ group, items: getNavItemsForRole(profile.role, group) })).filter(
    (section) => section.items.length > 0,
  );
  const activeHref = findActiveHref(pathname, getNavItemsForRole(profile.role));

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="px-5 py-5 pr-10">
        <SchoolBrand />
      </div>

      <nav aria-label="Menu utama" className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        <NavLinks items={mainItems} activeHref={activeHref} onNavigate={onNavigate} />
        {sections.map(({ group, items }) => (
          <div key={group}>
            <p className="px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wider text-slate-400">{NAV_GROUP_LABELS[group]}</p>
            <NavLinks items={items} activeHref={activeHref} onNavigate={onNavigate} />
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={profile.full_name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{profile.full_name}</p>
            <p className="truncate text-xs text-slate-500">
              {ROLE_LABELS[profile.role]}
              {profile.class ? ` · ${profile.class.name}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
            aria-label="Keluar"
            title="Keluar"
          >
            <LogOut className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
