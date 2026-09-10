import { useQuery } from '@tanstack/react-query';
import { freelanceApi } from '@/lib/freelance-api';

export const useContracts = (role: 'client' | 'freelancer', options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: ['contracts', role],
    queryFn: () => freelanceApi.getMyContracts(role),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: options.enabled !== false,
  });
};
