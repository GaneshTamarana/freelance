import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { freelanceApi } from '@/lib/freelance-api';

export const useProjects = (params: any = {}, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: ['projects', params],
    queryFn: () => freelanceApi.getProjects(params),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: options.enabled !== false,
  });
};

export const useProject = (id: string) => {
  return useQuery({
    queryKey: ['project', id],
    queryFn: () => freelanceApi.getProject(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useMyProjects = () => {
  return useQuery({
    queryKey: ['my-projects'],
    queryFn: () => freelanceApi.getMyProjects(),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => freelanceApi.createProject(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-projects'] });
    },
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => freelanceApi.deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
};

export const useCloseProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => freelanceApi.closeProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
};

export const useRecommendedTalent = () => {
  return useQuery({
    queryKey: ['recommended-talent'],
    queryFn: () => freelanceApi.getRecommendedTalent(),
    staleTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
  });
};
