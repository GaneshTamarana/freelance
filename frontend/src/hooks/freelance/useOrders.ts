import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { freelanceApi } from '@/lib/freelance-api';

export const useOrders = (role: 'client' | 'seller', options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: role === 'client' ? ['client-orders'] : ['seller-orders'],
    queryFn: () => role === 'client' ? freelanceApi.getClientOrders() : freelanceApi.getSellerOrders(),
    staleTime: 5000,
    refetchOnWindowFocus: true,
    refetchInterval: 10000,
    enabled: options.enabled !== false,
  });
};

export const useOrderDetails = (orderId: string) => {
  return useQuery({
    queryKey: ['order', orderId],
    queryFn: () => freelanceApi.getOrderDetails(orderId),
    enabled: !!orderId,
    staleTime: 2 * 60 * 1000,    // increased from 30s — socket keeps it fresh
    refetchOnWindowFocus: false,
  });
};

export const useSellerAnalytics = (options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: ['seller-analytics'],
    queryFn: () => freelanceApi.getSellerAnalytics(),
    staleTime: 2 * 60 * 1000,   // 2 min — analytics don't need real-time accuracy here
    refetchOnWindowFocus: false,
    enabled: options.enabled !== false,
  });
};

export const useUpdateMilestone = (orderId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.updateMilestone(orderId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    },
  });
};

export const useSubmitDelivery = (orderId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.submitDelivery(orderId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    },
  });
};
