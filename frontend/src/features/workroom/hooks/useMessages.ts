import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workroomApi } from '../services/workroom.api';

export const useWorkroomMessages = (workroomId: string) => {
  return useQuery({
    queryKey: ['workroom-messages', workroomId],
    queryFn: () => workroomApi.fetchMessages(workroomId),
    enabled: !!workroomId,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useSendMessage = (workroomId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { content: string; type?: string }) =>
      workroomApi.sendMessage(workroomId, data.content, data.type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workroom-messages', workroomId] });
    },
  });
};
