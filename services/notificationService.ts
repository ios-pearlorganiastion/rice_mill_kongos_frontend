import api from '../lib/axios';

export interface AppNotification {
  id: number;
  title?: string;
  body?: string;
  message?: string;
  notification_type?: string;
  data_json?: string | Record<string, unknown> | null;
  is_read: boolean;
  created_at?: string;
}

export interface NotificationList {
  total: number;
  unread_count: number;
  items: AppNotification[];
}

export const notificationService = {
  list: async (unreadOnly: boolean, skip = 0, limit = 50) =>
    (await api.get<NotificationList>('/notifications', { params: { unread_only: unreadOnly, skip, limit } })).data,
  unreadCount: async () => (await api.get<{ unread_count: number }>('/notifications/unread-count')).data.unread_count,
  markRead: async (id: number) => (await api.patch<AppNotification>(`/notifications/${id}/read`)).data,
  markAllRead: async () => (await api.post<{ marked_read: number }>('/notifications/read-all')).data,
  testPush: async () => {
    await api.post('/notifications/test-push', {
      roles: ['owner'],
      title: 'Test Push Notification',
      body: 'Firebase FCM push delivery is working!',
      notification_type: 'TEST',
      data: { screen: 'dashboard' },
    });
  },
};
