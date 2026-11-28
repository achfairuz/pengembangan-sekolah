import type { UseQueryResult } from '@tanstack/react-query';
import { getErrorMessage } from '@sekolah/shared';
import { EmptyState, ErrorState, SkeletonList } from './feedback';

interface AsyncContentProps<T> {
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
  isEmpty?: (data: T) => boolean;
  empty?: React.ReactNode;
  loading?: React.ReactNode;
}

/** Menangani state loading / error / kosong secara seragam untuk setiap query. */
export function AsyncContent<T>({ query, children, isEmpty, empty, loading }: AsyncContentProps<T>) {
  if (query.isPending) return <>{loading ?? <SkeletonList />}</>;
  if (query.isError) return <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />;
  if (isEmpty?.(query.data)) return <>{empty ?? <EmptyState title="Belum ada data" />}</>;
  return <>{children(query.data)}</>;
}

export const isEmptyArray = <T,>(data: T[]) => data.length === 0;
