import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import { useState } from 'react'
import { useToast } from '@/providers/ToastProvider'
import { useAuth } from '@/providers/AuthProvider'
import { toApiError } from '@/api/errors'

type UserRow = {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
  isActive: boolean
}

export function UsersPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const qc = useQueryClient()
  const [invite, setInvite] = useState({ firstName: '', lastName: '', email: '', type: 'inspector' as 'admin' | 'inspector' })

  const { data } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data: res } = await apiClient.get<{ data: UserRow[] }>('/users?limit=50')
      return res.data
    },
  })

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const path = invite.type === 'admin' ? '/users/admins' : '/users/inspectors'
      await apiClient.post(path, {
        firstName: invite.firstName,
        lastName: invite.lastName,
        email: invite.email,
      })
    },
    onSuccess: () => {
      showToast('success', 'Invite sent — check email to set password.')
      setInvite({ firstName: '', lastName: '', email: '', type: 'inspector' })
      qc.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-sm text-slate-500">Manage roles, permissions, and invites.</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Invite user</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            placeholder="First name"
            value={invite.firstName}
            onChange={(e) => setInvite({ ...invite, firstName: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Last name"
            value={invite.lastName}
            onChange={(e) => setInvite({ ...invite, lastName: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Email"
            type="email"
            value={invite.email}
            onChange={(e) => setInvite({ ...invite, email: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          {user?.role === 'super_admin' && (
            <select
              value={invite.type}
              onChange={(e) => setInvite({ ...invite, type: e.target.value as 'admin' | 'inspector' })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="inspector">Inspector</option>
              <option value="admin">Admin</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => inviteMutation.mutate()}
            className="rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white"
          >
            Send invite
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id} className="border-t border-slate-100">
                <td className="px-4 py-3">
                  <p className="font-medium">
                    {u.firstName} {u.lastName}
                  </p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3 capitalize">{u.role.replace('_', ' ')}</td>
                <td className="px-4 py-3">{u.isActive ? 'Active' : 'Inactive'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
