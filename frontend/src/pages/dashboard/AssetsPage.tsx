import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useToast } from '@/providers/ToastProvider'
import { useConfirm } from '@/providers/ConfirmProvider'
import { useAuth } from '@/providers/AuthProvider'
import { toApiError } from '@/api/errors'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { SelectField, TextField } from '@/components/ui/Field'
import { useStandardUserOptions } from '@/api/lookups'

type Extinguisher = {
  id: string
  serialNumber: string
  location: string
  type: string
  status: string
  expiryDate: string | null
  assignedUserId: string | null
}

const statusClass: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  expired: 'bg-red-100 text-red-800',
  due_for_inspection: 'bg-amber-100 text-amber-800',
  under_maintenance: 'bg-blue-100 text-blue-800',
  out_of_service: 'bg-slate-100 text-slate-800',
}

const EXTINGUISHER_TYPES = ['Water', 'CO2', 'Foam', 'Dry Chemical']
const EXTINGUISHER_SIZES = ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs']
const EXTINGUISHER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'due_for_inspection', label: 'Due for inspection' },
  { value: 'under_maintenance', label: 'Under maintenance' },
  { value: 'expired', label: 'Expired' },
  { value: 'out_of_service', label: 'Out of service' },
]

const emptyForm = {
  serialNumber: '',
  location: '',
  building: '',
  floor: '',
  type: EXTINGUISHER_TYPES[0],
  size: EXTINGUISHER_SIZES[0],
  status: 'active',
  manufacturer: '',
  installationDate: '',
  expiryDate: '',
}

export function AssetsPage() {
  const [q, setQ] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const { showToast } = useToast()
  const { confirm: confirmDialog } = useConfirm()
  const { user } = useAuth()
  const qc = useQueryClient()

  const canManage = user?.role !== 'user'
  const canDelete = user?.role === 'admin' || user?.role === 'super_admin'
  const canAssign = canDelete

  const [assigningId, setAssigningId] = useState<string | null>(null)
  const [assignUserId, setAssignUserId] = useState('')

  const userOptions = useStandardUserOptions(canAssign)
  const userNameById = new Map(
    (userOptions.data ?? []).map((u) => [u.id, `${u.firstName} ${u.lastName}`]),
  )

  const { data, isLoading } = useQuery({
    queryKey: ['extinguishers', q],
    queryFn: async () => {
      const { data: res } = await apiClient.get<{ data: Extinguisher[]; meta: { total: number } }>(
        `/extinguishers?q=${encodeURIComponent(q)}&limit=50`,
      )
      return res
    },
  })

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setIsFormOpen(true)
  }

  const openEdit = async (id: string) => {
    try {
      const { data: res } = await apiClient.get<{ data: Record<string, string | null> }>(
        `/extinguishers/${id}`,
      )
      const ext = res.data
      const toDateInput = (value: string | null) => (value ? String(value).slice(0, 10) : '')
      setForm({
        serialNumber: ext.serialNumber ?? '',
        location: ext.location ?? '',
        building: ext.building ?? '',
        floor: ext.floor ?? '',
        type: ext.type ?? EXTINGUISHER_TYPES[0],
        size: ext.size ?? EXTINGUISHER_SIZES[0],
        status: ext.status ?? 'active',
        manufacturer: ext.manufacturer ?? '',
        installationDate: toDateInput(ext.installationDate),
        expiryDate: toDateInput(ext.expiryDate),
      })
      setEditingId(id)
      setIsFormOpen(true)
    } catch (e) {
      showToast('error', toApiError(e).message)
    }
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const toIso = (value: string) => (value ? new Date(value).toISOString() : undefined)
      const payload = {
        serialNumber: form.serialNumber.trim(),
        location: form.location.trim(),
        type: form.type,
        size: form.size,
        status: form.status,
        building: form.building.trim() || undefined,
        floor: form.floor.trim() || undefined,
        manufacturer: form.manufacturer.trim() || undefined,
        installationDate: toIso(form.installationDate),
        expiryDate: toIso(form.expiryDate),
      }
      if (editingId) {
        await apiClient.patch(`/extinguishers/${editingId}`, payload)
      } else {
        await apiClient.post('/extinguishers', payload)
      }
    },
    onSuccess: () => {
      showToast('success', editingId ? 'Asset updated.' : 'Asset added successfully.')
      setForm(emptyForm)
      setEditingId(null)
      setIsFormOpen(false)
      qc.invalidateQueries({ queryKey: ['extinguishers'] })
      qc.invalidateQueries({ queryKey: ['extinguishers-summary'] })
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/extinguishers/${id}`),
    onSuccess: () => {
      showToast('success', 'Asset deleted')
      qc.invalidateQueries({ queryKey: ['extinguishers'] })
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const assignMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch(`/extinguishers/${assigningId}/assign`, {
        assignedUserId: assignUserId || null,
      })
    },
    onSuccess: () => {
      showToast('success', assignUserId ? 'Extinguisher assigned.' : 'Assignment cleared.')
      setAssigningId(null)
      setAssignUserId('')
      qc.invalidateQueries({ queryKey: ['extinguishers'] })
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const openAssign = (row: Extinguisher) => {
    setAssigningId(row.id)
    setAssignUserId(row.assignedUserId ?? '')
  }

  const handleDelete = async (id: string) => {
    const ok = await confirmDialog({
      title: 'Delete asset',
      message: 'This extinguisher record will be permanently removed.',
      confirmLabel: 'Delete',
      variant: 'danger',
    })
    if (ok) deleteMutation.mutate(id)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-brand-red uppercase">Assets</p>
          <h1 className="text-2xl font-bold text-slate-900">Extinguisher Management</h1>
          <p className="text-sm text-slate-500">Real-time status monitoring and compliance tracking.</p>
        </div>
        {canManage && (
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-red-hover"
            onClick={openCreate}
          >
            <Plus className="h-4 w-4" /> Add Asset
          </button>
        )}
      </div>

      <input
        type="search"
        placeholder="Filter by serial, zone..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-md rounded-lg border border-slate-200 px-4 py-2 text-sm"
      />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-4 py-3">Serial</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Expiry</th>
              {canAssign && <th className="px-4 py-3">Assigned to</th>}
              {canManage && <th className="px-4 py-3">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={5 + (canAssign ? 1 : 0) + (canManage ? 1 : 0)} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            )}
            {data?.data.map((row) => (
              <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-brand-red">{row.serialNumber}</td>
                <td className="px-4 py-3">{row.location}</td>
                <td className="px-4 py-3">{row.type}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${statusClass[row.status] ?? ''}`}>
                    {row.status.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {row.expiryDate ? new Date(row.expiryDate).toLocaleDateString() : '—'}
                </td>
                {canAssign && (
                  <td className="px-4 py-3">
                    {row.assignedUserId ? (
                      <span className="text-slate-700">
                        {userNameById.get(row.assignedUserId) ?? 'Assigned'}
                      </span>
                    ) : (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </td>
                )}
                {canManage && (
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        className="text-xs font-medium text-navy-900 hover:underline"
                        onClick={() => openEdit(row.id)}
                      >
                        Edit
                      </button>
                      {canAssign && (
                        <button
                          type="button"
                          className="text-xs font-medium text-navy-900 hover:underline"
                          onClick={() => openAssign(row)}
                        >
                          Assign
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="text-xs font-medium text-red-600 hover:underline"
                          onClick={() => handleDelete(row.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {!isLoading && data?.data.length === 0 && (
              <tr>
                <td colSpan={5 + (canAssign ? 1 : 0) + (canManage ? 1 : 0)} className="px-4 py-8 text-center text-slate-500">
                  {canManage
                    ? 'No extinguishers yet. Use “Add Asset” to register your first unit.'
                    : 'No extinguishers recorded yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={isFormOpen}
        title={editingId ? 'Edit extinguisher' : 'Add extinguisher'}
        description={
          editingId
            ? 'Update this fire extinguisher record.'
            : 'Register a new fire extinguisher asset.'
        }
        onClose={() => setIsFormOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-asset-form" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving…' : editingId ? 'Save changes' : 'Add asset'}
            </Button>
          </>
        }
      >
        <form id="add-asset-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Serial number"
              required
              value={form.serialNumber}
              onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
              placeholder="EXT-0412"
            />
            <SelectField
              label="Type"
              required
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              {EXTINGUISHER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </SelectField>
          </div>
          <TextField
            label="Location"
            required
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="Main lobby, North wing"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Building"
              value={form.building}
              onChange={(e) => setForm({ ...form, building: e.target.value })}
              placeholder="HQ Tower"
            />
            <TextField
              label="Floor"
              value={form.floor}
              onChange={(e) => setForm({ ...form, floor: e.target.value })}
              placeholder="Level 2"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Size"
              required
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
            >
              {EXTINGUISHER_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Status"
              required
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {EXTINGUISHER_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </SelectField>
          </div>
          <TextField
            label="Manufacturer"
            value={form.manufacturer}
            onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
            placeholder="Amerex"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Installation date"
              type="date"
              value={form.installationDate}
              onChange={(e) => setForm({ ...form, installationDate: e.target.value })}
            />
            <TextField
              label="Expiry date"
              type="date"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={assigningId !== null}
        title="Assign extinguisher"
        description="Make a user responsible for this extinguisher. They receive expiry reminders and can request inspections."
        onClose={() => setAssigningId(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssigningId(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="assign-asset-form"
              disabled={assignMutation.isPending}
            >
              {assignMutation.isPending ? 'Saving…' : 'Save assignment'}
            </Button>
          </>
        }
      >
        <form
          id="assign-asset-form"
          onSubmit={(e) => {
            e.preventDefault()
            assignMutation.mutate()
          }}
          className="space-y-4"
        >
          <SelectField
            label="Assigned user"
            value={assignUserId}
            onChange={(e) => setAssignUserId(e.target.value)}
            hint={
              userOptions.data?.length === 0
                ? 'No standard users found. Register a user account first.'
                : 'Leave blank to unassign.'
            }
          >
            <option value="">Unassigned</option>
            {userOptions.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.firstName} {u.lastName} ({u.email})
              </option>
            ))}
          </SelectField>
        </form>
      </Modal>
    </div>
  )
}
