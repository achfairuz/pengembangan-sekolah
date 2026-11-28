import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { GENERIC_APP_TITLE } from '@sekolah/shared';
import { getSchoolSettingsOnServer } from '@/lib/supabase/server';
import { AppProviders } from '@/providers/app-providers';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' });

// Pengaturan sekolah dibaca ulang dari database paling lama tiap 5 menit.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSchoolSettingsOnServer();
  const appName = settings?.app_name ?? GENERIC_APP_TITLE;
  return {
    title: { default: appName, template: `%s · ${appName}` },
    description: settings ? `Sistem informasi akademik ${settings.school_name}` : GENERIC_APP_TITLE,
  };
}

export const viewport: Viewport = {
  themeColor: '#1d4ed8',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
