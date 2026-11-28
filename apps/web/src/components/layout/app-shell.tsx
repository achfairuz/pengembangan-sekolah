'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { authActions, useAuth } from '@/hooks/use-auth';
import { ROUTES } from '@/lib/routes';
import { FullPageLoader } from '@/components/ui/feedback';
import { SchoolBrand } from '@/components/features/school/school-brand';
import { Sidebar } from './sidebar';

/** Kerangka halaman setelah login: sidebar (desktop) / drawer (mobile). */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { status, profile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace(`${ROUTES.login}?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  useEffect(() => setDrawerOpen(false), [pathname]);

  if (status !== 'authenticated' || !profile) return <FullPageLoader />;

  const handleSignOut = async () => {
    await authActions.signOut();
    router.replace(ROUTES.login);
    router.refresh();
  };

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 lg:block">
        <Sidebar profile={profile} onSignOut={handleSignOut} />
      </aside>

      {/* Header mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <SchoolBrand size="sm" showSchool={false} />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Buka menu"
        >
          <Menu className="size-6" />
        </button>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setDrawerOpen(false)} aria-hidden />
          <div className="absolute inset-y-0 left-0 w-72 shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-5 z-10 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              aria-label="Tutup menu"
            >
              <X className="size-5" />
            </button>
            <Sidebar profile={profile} onSignOut={handleSignOut} onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
