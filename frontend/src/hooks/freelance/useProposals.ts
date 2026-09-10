import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { freelanceApi } from '@/lib/freelance-api';

export const useSubmitProposal = (projectId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.submitProposal(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-proposals', projectId] });
      queryClient.invalidateQueries({ queryKey: ['my-proposals'] });
    },
  });
};

export const useProjectProposals = (projectId: string) => {
  return useQuery({
    queryKey: ['project-proposals', projectId],
    queryFn: () => freelanceApi.getProjectProposals(projectId),
    enabled: !!projectId,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useMyProposals = (options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: ['my-proposals'],
    queryFn: () => freelanceApi.getMyProposals(),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: options.enabled !== false,
  });
};

export const useAcceptProposal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, paymentInfo }: { id: string; paymentInfo?: { rzpOrderId?: string; rzpPaymentId?: string } }) =>
      freelanceApi.acceptProposal(id, paymentInfo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['my-proposals'] });
      queryClient.invalidateQueries({ queryKey: ['project-proposals'] });
      queryClient.invalidateQueries({ queryKey: ['project'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-projects-all'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-projects-featured'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-aggregations'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-active-orders'] });
    },
  });
};

export const useWithdrawProposal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => freelanceApi.withdrawProposal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-proposals'] });
      queryClient.invalidateQueries({ queryKey: ['project-proposals'] });
      queryClient.invalidateQueries({ queryKey: ['project'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-projects-all'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-projects-featured'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-aggregations'] });
    },
  });
};
