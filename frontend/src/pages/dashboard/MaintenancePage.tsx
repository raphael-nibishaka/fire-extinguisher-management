import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Wrench } from 'lucide-react'
import { apiClient } from '@/api/client'
import { toApiError } from '@/api/errors'
import { useAuth } from '@/providers/AuthProvider'
import { useToast } from '@/providers/ToastProvider'
import { useExtinguisherOptions } from '@/api/lookups'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field'

type MaintenanceLog = {
  id: string
  actionTaken: string
  maintenanceDate: string
  cost: number | null
}

const todayIso = () => new Date().toISOString().slice(0, 10)

export function MaintenancePage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const qc = useQueryClient()
  const [isOpen, setIsOpen] = useState(false)

  const canLog = user?.role === 'inspector' || user?.role === 'admin' || user?.role === 'super_admin'

  const stats = useQuery({
    queryKey: ['maintenance-stats'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: { total: number; totalSpend: number } }>(
        '/maintenance/stats',
      )
      return data.data
    },
  })

  const logs = useQuery({
    queryKey: ['maintenance-logs'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: MaintenanceLog[] }>('/maintenance?limit=20')
      return data.data
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-brand-red uppercase">System</p>
          <h1 className="text-2xl font-bold text-slate-900">Maintenance Management</h1>
          <p className="text-sm text-slate-500">Track servicing, repairs, and associated costs.</p>
        </div>
        {canLog && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-red-hover"
          >
            <Wrench className="h-4 w-4" /> Log Maintenance
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total records</p>
          <p className="text-3xl font-bold">{stats.data?.total ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total spend</p>
          <p className="text-3xl font-bold">${(stats.data?.totalSpend ?? 0).toLocaleString()}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Cost</th>
            </tr>
          </thead>
          <tbody>
            {logs.data?.map((log) => (
              <tr key={log.id} className="border-t border-slate-100">
                <td className="px-4 py-3">{new Date(log.maintenanceDate).toLocaleDateString()}</td>
                <td className="px-4 py-3">{log.actionTaken}</td>
                <td className="px-4 py-3 font-medium">{log.cost != null ? `$${log.cost}` : '—'}</td>
              </tr>
            ))}
            {logs.data?.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                  No maintenance recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {canLog && (
        <LogMaintenanceModal
          open={isOpen}
          onClose={() => setIsOpen(false)}
          onSuccess={() => {
            showToast('success', 'Maintenance logged.')
            qc.invalidateQueries({ queryKey: ['maintenance-logs'] })
            qc.invalidateQueries({ queryKey: ['maintenance-stats'] })
          }}
        />
      )}
    </div>
  )
}

function LogMaintenanceModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}) {
  const { showToast } = useToast()
  const extinguishers = useExtinguisherOptions()
  const [form, setForm] = useState({
    extinguisherId: '',
    actionTaken: '',
    maintenanceDate: todayIso(),
    cost: '',
    issuesIdentified: '',
    recommendations: '',
  })

  const mutation = useMutation({
    mutationFn: async () => {
      const parsedCost = form.cost.trim() === '' ? undefined : Number(form.cost)
      await apiClient.post('/maintenance', {
        extinguisherId: form.extinguisherId,
        actionTaken: form.actionTaken.trim(),
        maintenanceDate: new Date(form.maintenanceDate).toISOString(),
        cost: Number.isFinite(parsedCost) ? parsedCost : undefined,
        issuesIdentified: form.issuesIdentified.trim() || undefined,
        recommendations: form.recommendations.trim() || undefined,
      })
    },
    onSuccess: () => {
      setForm({
        extinguisherId: '',
        actionTaken: '',
        maintenanceDate: todayIso(),
        cost: '',
        issuesIdentified: '',
        recommendations: '',
      })
      onClose()
      onSuccess()
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  return (
    <Modal
      open={open}
      title="Log maintenance"
      description="Record servicing or repair work for an extinguisher."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="maintenance-form" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save record'}
          </Button>
        </>
      }
    >
      <form
        id="maintenance-form"
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate()
        }}
        className="space-y-4"
      >
        <SelectField
          label="Extinguisher"
          required
          value={form.extinguisherId}
          onChange={(e) => setForm({ ...form, extinguisherId: e.target.value })}
        >
          <option value="" disabled>
            Select an extinguisher…
          </option>
          {extinguishers.data?.map((ext) => (
            <option key={ext.id} value={ext.id}>
              {ext.serialNumber} — {ext.location}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Action taken"
          required
          value={form.actionTaken}
          onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
          placeholder="Recharged cylinder, replaced safety pin"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Maintenance date"
            type="date"
            required
            value={form.maintenanceDate}
            onChange={(e) => setForm({ ...form, maintenanceDate: e.target.value })}
          />
          <TextField
            label="Cost (USD)"
            type="number"
            min="0"
            step="0.01"
            value={form.cost}
            onChange={(e) => setForm({ ...form, cost: e.target.value })}
            placeholder="0.00"
          />
        </div>

        <TextAreaField
          label="Issues identified"
          value={form.issuesIdentified}
          onChange={(e) => setForm({ ...form, issuesIdentified: e.target.value })}
        />
        <TextAreaField
          label="Recommendations"
          value={form.recommendations}
          onChange={(e) => setForm({ ...form, recommendations: e.target.value })}
        />
      </form>
    </Modal>
  )
}
