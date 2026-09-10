import { useQuery } from '@tanstack/react-query';
import { workroomApi } from '../services/workroom.api';

export const useWorkrooms = () => {
  return useQuery({
    queryKey: ['workrooms'],
    queryFn: () => workroomApi.fetchWorkrooms(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useWorkroomDetails = (workroomId: string) => {
  return useQuery({
    queryKey: ['workroom', workroomId],
    queryFn: () => workroomApi.fetchWorkroomDetails(workroomId),
    enabled: !!workroomId,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
