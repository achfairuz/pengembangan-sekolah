'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { ROUTES } from '@/lib/routes';
import { FullPageLoader } from '@/components/ui/feedback';

/** Layout ujian: tanpa sidebar/menu agar siswa fokus dan tidak bisa berpindah halaman. */
export default function ExamLayout({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'unauthenticated') router.replace(`${ROUTES.login}?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  if (status !== 'authenticated') return <FullPageLoader />;
  return <div className="min-h-screen select-none bg-slate-100">{children}</div>;
}
