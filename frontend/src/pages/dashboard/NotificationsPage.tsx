import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import { useNotifications } from '@/hooks/useNotifications'
import { useToast } from '@/providers/ToastProvider'

export function NotificationsPage() {
  const { notifications, refetch } = useNotifications()
  const { showToast } = useToast()
  const qc = useQueryClient()

  const markAll = useMutation({
    mutationFn: () => apiClient.post('/notifications/read-all'),
    onSuccess: () => {
      showToast('success', 'All notifications marked as read')
      qc.invalidateQueries({ queryKey: ['notifications'] })
      refetch()
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notification Center</h1>
          <p className="text-sm text-slate-500">System alerts, reminders, and security updates.</p>
        </div>
        <button
          type="button"
          onClick={() => markAll.mutate()}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Mark all as read
        </button>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <article
            key={n.id}
            className={`rounded-xl border bg-white p-5 shadow-sm ${n.isRead ? 'border-slate-200' : 'border-l-4 border-l-brand-red border-slate-200'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold text-slate-900">{n.title}</h2>
              <span className="text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">{n.message}</p>
            <span className="mt-2 inline-block text-xs font-medium text-brand-red uppercase">
              {n.notificationType.replace(/_/g, ' ')}
            </span>
          </article>
        ))}
        {notifications.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white py-12 text-center text-slate-500">
            No notifications yet.
          </p>
        )}
      </div>
    </div>
  )
}
