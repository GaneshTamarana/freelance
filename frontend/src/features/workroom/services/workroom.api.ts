import apiClient from '@/lib/api-client';

export interface TimelineItem {
  id: string;
  type: 'message' | 'activity';
  itemType: string;
  actor: {
    id: string;
    name: string;
    avatar?: string;
  } | null;
  content?: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

export interface Workroom {
  _id: string;
  orderId: string;
  proposalId: string;
  clientId: string | any;
  freelancerId: string | any;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const workroomApi = {
  fetchWorkrooms: async (): Promise<Workroom[]> => {
    const response = await apiClient.get<Workroom[]>('/workrooms');
    return response.data || [];
  },

  fetchWorkroomDetails: async (workroomId: string): Promise<Workroom> => {
    const response = await apiClient.get<Workroom>(`/workrooms/${workroomId}`);
    return response.data;
  },

  fetchMessages: async (workroomId: string): Promise<TimelineItem[]> => {
    const response = await apiClient.get<TimelineItem[]>(`/workrooms/${workroomId}/messages`);
    return response.data || [];
  },

  sendMessage: async (
    workroomId: string,
    content: string,
    type: string = 'TEXT',
  ): Promise<any> => {
    const response = await apiClient.post(`/workrooms/${workroomId}/messages`, {
      workroomId,
      content,
      type,
    });
    return response.data;
  },
};
