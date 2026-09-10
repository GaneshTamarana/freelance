import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { freelanceApi } from '@/lib/freelance-api';

export const useMyProfile = () => {
  return useQuery({
    queryKey: ['seller-profile', 'me'],
    queryFn: () => freelanceApi.getMyProfile(),
    retry: 1,
    staleTime: 5 * 60 * 1000,   // 5 min — profile rarely changes mid-session
    refetchOnWindowFocus: false,
  });
};

export const useSellerProfile = (userId: string) => {
  return useQuery({
    queryKey: ['seller-profile', userId],
    queryFn: () => freelanceApi.getSellerProfile(userId),
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 min cache for counterpart profiles
    gcTime: 30 * 60 * 1000, // Keep in garbage collection cache for 30 min
    refetchOnWindowFocus: false,
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.updateMyProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller-profile', 'me'] });
    },
  });
};

export const useAddPortfolioItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.addPortfolioItem(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller-profile', 'me'] });
    },
  });
};

export const useOnboardingStatus = () => {
  return useQuery({
    queryKey: ['seller-onboarding-status'],
    queryFn: () => freelanceApi.getOnboardingStatus(),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
};

export const useClientOnboardingStatus = () => {
  return useQuery({
    queryKey: ['client-onboarding-status'],
    queryFn: () => freelanceApi.getClientOnboardingStatus(),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
};

export const useWalletBalance = (options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: ['wallet-balance'],
    queryFn: () => freelanceApi.getWalletBalance(),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: options.enabled !== false,
  });
};

export const useUserReviews = (userId: string, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: ['user-reviews', userId],
    queryFn: () => freelanceApi.getReviewsForUser(userId),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!userId && options.enabled !== false,
  });
};

export const useTopRatedFreelancers = () => {
  return useQuery({
    queryKey: ['top-rated-freelancers'],
    queryFn: () => freelanceApi.getTopRatedTalent(),
    staleTime: 30 * 1000,          // 30 seconds — always reasonably fresh
    gcTime: 2 * 60 * 1000,         // Garbage collect after 2 min
    refetchOnWindowFocus: true,    // Refresh when user comes back to the tab
    refetchOnMount: true,          // Always refetch when component mounts
    retry: 2,
  });
};

