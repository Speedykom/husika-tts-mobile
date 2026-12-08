import { useQuery } from '@tanstack/react-query';

import { fetchServedCodes } from '@/services/husika-api';

/**
 * Which fine-tuned models the server has enabled. `served` is null until the
 * first answer (or when the server cannot be reached), so screens can tell
 * "unknown" apart from "not enabled".
 */
export function useServedModels(enabled = true) {
  const q = useQuery({
    queryKey: ['served-codes'],
    queryFn: fetchServedCodes,
    enabled,
    staleTime: 30_000,
  });
  return {
    served: q.data ?? null,
    isLoading: q.isLoading,
    isError: q.isError,
    refetch: q.refetch,
  };
}
