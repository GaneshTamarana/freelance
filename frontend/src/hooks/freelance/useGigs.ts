import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { freelanceApi } from '@/lib/freelance-api';

export const useGigs = (params: any = {}) => {
  return useQuery({
    queryKey: ['gigs', params],
    queryFn: () => freelanceApi.getGigs(params),
    staleTime: 2 * 60 * 1000,     // 2 min — serve cache instantly on return navigation
    refetchOnWindowFocus: false,   // no re-fetch when tab regains focus
  });
};

export const useGig = (id: string) => {
  return useQuery({
    queryKey: ['gig', id],
    queryFn: () => freelanceApi.getGig(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useMyGigs = (options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: ['my-gigs'],
    queryFn: () => freelanceApi.getMyGigs(),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: options.enabled !== false,
  });
};

export const useCreateGig = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.createGig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
      queryClient.invalidateQueries({ queryKey: ['gigs'] });
    },
  });
};

export const useUpdateGig = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.updateGig(id, data),
    onSuccess: (updatedGig) => {
      // Seed the individual gig cache with the response so it's immediately fresh
      queryClient.setQueryData(['gig', id], updatedGig);
      // Invalidate list queries so they re-fetch with updated data
      queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
      queryClient.invalidateQueries({ queryKey: ['gigs'] });
    },
  });
};

export const useDeleteGig = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => freelanceApi.deleteGig(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
            queryClient.invalidateQueries({ queryKey: ['gigs'] });
        },
    });
};
