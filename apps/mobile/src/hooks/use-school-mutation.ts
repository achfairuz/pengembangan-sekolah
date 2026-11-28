import { Alert } from 'react-native';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { getErrorMessage } from '@sekolah/shared';

interface SchoolMutationOptions<TInput> {
  mutationFn: (input: TInput) => Promise<unknown>;
  invalidate?: QueryKey[];
  successMessage?: string;
  onSuccess?: () => void;
}

/** Mutation standar: invalidasi cache + notifikasi sukses/gagal. */
export function useSchoolMutation<TInput>({ mutationFn, invalidate = [], successMessage, onSuccess }: SchoolMutationOptions<TInput>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (successMessage) Alert.alert('Berhasil', successMessage);
      onSuccess?.();
    },
    onError: (error) => Alert.alert('Gagal', getErrorMessage(error)),
  });
}
