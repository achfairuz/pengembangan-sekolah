'use client';

import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getAuthStore } from '@/lib/api';
import { ToastProvider } from './toast-provider';

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    },
  });
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  useEffect(() => {
    const store = getAuthStore();
    const stopAuth = store.start();
    // Bersihkan cache data saat logout agar data user sebelumnya tidak tampil.
    const stopCacheReset = store.subscribe(() => {
      if (store.getState().status === 'unauthenticated') queryClient.clear();
    });
    return () => {
      stopAuth();
      stopCacheReset();
    };
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
