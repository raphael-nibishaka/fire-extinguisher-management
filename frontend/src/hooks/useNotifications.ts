import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'

export type NotificationItem = {
  id: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
  notificationType: string
}

type NotificationsResponse = {
  data: NotificationItem[]
  meta: { unreadCount: number }
}

export function useNotifications() {
  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await apiClient.get<NotificationsResponse>('/notifications?limit=20')
      return data
    },
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
  })

  return {
    notifications: query.data?.data ?? [],
    unreadCount: query.data?.meta.unreadCount ?? 0,
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}
