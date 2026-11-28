'use client';

import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { getErrorMessage } from '@sekolah/shared';
import { getApi, getQueries } from '@/lib/api';
import { useToast } from '@/providers/toast-provider';

export { getApi };

/** Akses pabrik query bersama dari package shared. */
export function useSchoolQueries() {
  return getQueries();
}

interface SchoolMutationOptions<TInput> {
  mutationFn: (input: TInput) => Promise<unknown>;
  /** Query key yang harus di-refresh setelah sukses. */
  invalidate?: QueryKey[];
  successMessage?: string;
  onSuccess?: () => void;
}

/** Mutation standar: invalidasi cache + toast sukses/gagal. */
export function useSchoolMutation<TInput>({
  mutationFn,
  invalidate = [],
  successMessage,
  onSuccess,
}: SchoolMutationOptions<TInput>) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (successMessage) toast.success(successMessage);
      onSuccess?.();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
