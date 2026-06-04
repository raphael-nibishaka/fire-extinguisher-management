import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarPlus, ClipboardCheck, UserPlus } from 'lucide-react'
import { apiClient } from '@/api/client'
import { toApiError } from '@/api/errors'
import { useAuth } from '@/providers/AuthProvider'
import { useToast } from '@/providers/ToastProvider'
import { useExtinguisherOptions, useInspectorOptions } from '@/api/lookups'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field'

type Inspection = { id: string; inspectionStatus: string; inspectionDate: string }
type Schedule = {
  id: string
  scheduledDate: string
  scheduledTime: string | null
  scheduleStatus: string
  extinguisherId: string
  assignedInspector: string | null
  requestedBy: string | null
}

const scheduleStatusClass: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  overdue: 'bg-red-100 text-red-800',
  pending: 'bg-amber-100 text-amber-800',
  failed: 'bg-red-100 text-red-800',
}

const todayIso = () => new Date().toISOString().slice(0, 10)

export function InspectionsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const qc = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
  const canLog = isAdmin || user?.role === 'inspector'
  const isStandardUser = user?.role === 'user'

  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [requestOpen, setRequestOpen] = useState(false)
  const [assignTarget, setAssignTarget] = useState<Schedule | null>(null)

  useEffect(() => {
    const action = searchParams.get('action')
    if (action === 'schedule' && isAdmin) setScheduleOpen(true)
    if (action === 'request' && isStandardUser) setRequestOpen(true)
    if (action === 'log' && canLog) setLogOpen(true)
    if (action) {
      searchParams.delete('action')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, isAdmin, canLog, isStandardUser, setSearchParams])

  const stats = useQuery({
    queryKey: ['inspection-stats'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: { completed: number; pending: number; overdue: number } }>(
        '/inspections/stats',
      )
      return data.data
    },
  })

  const schedules = useQuery({
    queryKey: ['inspection-schedules'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: Schedule[] }>('/inspections/schedules?limit=20')
      return data.data
    },
  })

  const list = useQuery({
    queryKey: ['inspections'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: Inspection[] }>('/inspections?limit=20')
      return data.data
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inspections</h1>
          <p className="text-sm text-slate-500">Manage and track fire safety compliance across all zones.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isStandardUser && (
            <button
              type="button"
              onClick={() => setRequestOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-red-hover"
            >
              <CalendarPlus className="h-4 w-4" /> Request Inspection
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-red-hover"
            >
              <CalendarPlus className="h-4 w-4" /> Schedule Inspection
            </button>
          )}
          {canLog && (
            <button
              type="button"
              onClick={() => setLogOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ClipboardCheck className="h-4 w-4" /> Log Result
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Completed" value={stats.data?.completed ?? 0} tone="green" />
        <StatCard label="Pending" value={stats.data?.pending ?? 0} tone="blue" />
        <StatCard label="Overdue" value={stats.data?.overdue ?? 0} tone="red" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Upcoming schedule</h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {(schedules.data ?? []).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="text-slate-700">
                  {new Date(item.scheduledDate).toLocaleDateString()}
                  {item.scheduledTime ? ` · ${item.scheduledTime}` : ''}
                  {!item.assignedInspector && (
                    <span className="ml-2 text-xs text-amber-600">awaiting inspector</span>
                  )}
                </span>
                <div className="flex items-center gap-2">
                  {isAdmin && item.scheduleStatus !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => setAssignTarget(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                    >
                      <UserPlus className="h-3 w-3" />
                      {item.assignedInspector ? 'Reassign' : 'Assign inspector'}
                    </button>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                      scheduleStatusClass[item.scheduleStatus] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.scheduleStatus.replace(/_/g, ' ')}
                  </span>
                </div>
              </li>
            ))}
            {schedules.data?.length === 0 && (
              <li className="py-6 text-center text-slate-500">No inspections scheduled yet.</li>
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Recent results</h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {(list.data ?? []).map((item) => (
              <li key={item.id} className="flex justify-between py-3 text-sm">
                <span>{new Date(item.inspectionDate).toLocaleDateString()}</span>
                <span className="font-medium capitalize">{item.inspectionStatus.replace(/_/g, ' ')}</span>
              </li>
            ))}
            {list.data?.length === 0 && (
              <li className="py-6 text-center text-slate-500">No inspections recorded yet.</li>
            )}
          </ul>
        </div>
      </div>

      {isAdmin && (
        <ScheduleModal
          open={scheduleOpen}
          onClose={() => setScheduleOpen(false)}
          onSuccess={() => {
            showToast('success', 'Inspection scheduled and inspector notified.')
            qc.invalidateQueries({ queryKey: ['inspection-schedules'] })
            qc.invalidateQueries({ queryKey: ['inspection-stats'] })
          }}
        />
      )}

      {canLog && (
        <LogResultModal
          open={logOpen}
          onClose={() => setLogOpen(false)}
          onSuccess={() => {
            showToast('success', 'Inspection result recorded.')
            qc.invalidateQueries({ queryKey: ['inspections'] })
            qc.invalidateQueries({ queryKey: ['inspection-schedules'] })
            qc.invalidateQueries({ queryKey: ['inspection-stats'] })
          }}
        />
      )}

      {isStandardUser && (
        <RequestModal
          open={requestOpen}
          onClose={() => setRequestOpen(false)}
          onSuccess={() => {
            showToast('success', 'Inspection requested. An administrator will assign an inspector.')
            qc.invalidateQueries({ queryKey: ['inspection-schedules'] })
            qc.invalidateQueries({ queryKey: ['inspection-stats'] })
          }}
        />
      )}

      {isAdmin && (
        <AssignInspectorModal
          schedule={assignTarget}
          onClose={() => setAssignTarget(null)}
          onSuccess={() => {
            showToast('success', 'Inspector assigned and notified.')
            qc.invalidateQueries({ queryKey: ['inspection-schedules'] })
            qc.invalidateQueries({ queryKey: ['inspection-stats'] })
          }}
        />
      )}
    </div>
  )
}

function RequestModal({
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
  const [form, setForm] = useState({ extinguisherId: '', scheduledDate: todayIso(), scheduledTime: '', notes: '' })

  const mutation = useMutation({
    mutationFn: async () => {
      await apiClient.post('/inspections/schedules', {
        extinguisherId: form.extinguisherId,
        scheduledDate: new Date(form.scheduledDate).toISOString(),
        scheduledTime: form.scheduledTime || undefined,
        notes: form.notes.trim() || undefined,
      })
    },
    onSuccess: () => {
      setForm({ extinguisherId: '', scheduledDate: todayIso(), scheduledTime: '', notes: '' })
      onClose()
      onSuccess()
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const noAssets = extinguishers.data?.length === 0

  return (
    <Modal
      open={open}
      title="Request inspection"
      description="Choose one of your extinguishers and a preferred date. An administrator will assign an inspector."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="request-form" disabled={mutation.isPending || noAssets}>
            {mutation.isPending ? 'Requesting…' : 'Request inspection'}
          </Button>
        </>
      }
    >
      <form
        id="request-form"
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
          hint={noAssets ? 'You have no assigned extinguishers yet.' : undefined}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Preferred date"
            type="date"
            required
            value={form.scheduledDate}
            onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
          />
          <TextField
            label="Preferred time"
            type="time"
            value={form.scheduledTime}
            onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
          />
        </div>

        <TextAreaField
          label="Notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Access instructions, preferred contact, etc."
        />
      </form>
    </Modal>
  )
}

function AssignInspectorModal({
  schedule,
  onClose,
  onSuccess,
}: {
  schedule: Schedule | null
  onClose: () => void
  onSuccess: () => void
}) {
  const { showToast } = useToast()
  const inspectors = useInspectorOptions(schedule !== null)
  const [inspectorId, setInspectorId] = useState('')

  useEffect(() => {
    setInspectorId('')
  }, [schedule])

  const mutation = useMutation({
    mutationFn: async () => {
      if (!schedule) return
      await apiClient.patch(`/inspections/schedules/${schedule.id}`, {
        assignedInspector: inspectorId,
      })
    },
    onSuccess: () => {
      onClose()
      onSuccess()
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const noInspectors = inspectors.data?.length === 0

  return (
    <Modal
      open={schedule !== null}
      title="Assign inspector"
      description="Assign a qualified inspector to this request. They will be notified."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="assign-inspector-form"
            disabled={mutation.isPending || noInspectors || !inspectorId}
          >
            {mutation.isPending ? 'Assigning…' : 'Assign inspector'}
          </Button>
        </>
      }
    >
      <form
        id="assign-inspector-form"
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate()
        }}
        className="space-y-4"
      >
        <SelectField
          label="Inspector"
          required
          value={inspectorId}
          onChange={(e) => setInspectorId(e.target.value)}
          hint={noInspectors ? 'No inspectors found. Invite one from the Users page first.' : undefined}
        >
          <option value="" disabled>
            Select an inspector…
          </option>
          {inspectors.data?.map((insp) => (
            <option key={insp.id} value={insp.id}>
              {insp.firstName} {insp.lastName} ({insp.email})
            </option>
          ))}
        </SelectField>
      </form>
    </Modal>
  )
}

function ScheduleModal({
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
  const inspectors = useInspectorOptions(open)
  const [form, setForm] = useState({
    extinguisherId: '',
    assignedInspector: '',
    scheduledDate: todayIso(),
    scheduledTime: '',
    notes: '',
  })

  const mutation = useMutation({
    mutationFn: async () => {
      await apiClient.post('/inspections/schedules', {
        extinguisherId: form.extinguisherId,
        assignedInspector: form.assignedInspector,
        scheduledDate: new Date(form.scheduledDate).toISOString(),
        scheduledTime: form.scheduledTime || undefined,
        notes: form.notes.trim() || undefined,
      })
    },
    onSuccess: () => {
      setForm({ extinguisherId: '', assignedInspector: '', scheduledDate: todayIso(), scheduledTime: '', notes: '' })
      onClose()
      onSuccess()
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const noInspectors = inspectors.data?.length === 0

  return (
    <Modal
      open={open}
      title="Schedule inspection"
      description="Assign an extinguisher inspection to an inspector."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="schedule-form"
            disabled={mutation.isPending || noInspectors}
          >
            {mutation.isPending ? 'Scheduling…' : 'Schedule'}
          </Button>
        </>
      }
    >
      <form
        id="schedule-form"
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

        <SelectField
          label="Assigned inspector"
          required
          value={form.assignedInspector}
          onChange={(e) => setForm({ ...form, assignedInspector: e.target.value })}
          hint={noInspectors ? 'No inspectors found. Invite one from the Users page first.' : undefined}
        >
          <option value="" disabled>
            Select an inspector…
          </option>
          {inspectors.data?.map((insp) => (
            <option key={insp.id} value={insp.id}>
              {insp.firstName} {insp.lastName} ({insp.email})
            </option>
          ))}
        </SelectField>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Date"
            type="date"
            required
            value={form.scheduledDate}
            onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
          />
          <TextField
            label="Time"
            type="time"
            value={form.scheduledTime}
            onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
          />
        </div>

        <TextAreaField
          label="Notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Access instructions, priority, etc."
        />
      </form>
    </Modal>
  )
}

const INSPECTION_RESULTS = [
  { value: 'completed', label: 'Passed / Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Pending follow-up' },
]

function LogResultModal({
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
    inspectionDate: todayIso(),
    inspectionStatus: 'completed',
    observations: '',
    findings: '',
    recommendations: '',
  })

  const mutation = useMutation({
    mutationFn: async () => {
      await apiClient.post('/inspections', {
        extinguisherId: form.extinguisherId,
        inspectionDate: new Date(form.inspectionDate).toISOString(),
        inspectionStatus: form.inspectionStatus,
        observations: form.observations.trim() || undefined,
        findings: form.findings.trim() || undefined,
        recommendations: form.recommendations.trim() || undefined,
      })
    },
    onSuccess: () => {
      setForm({
        extinguisherId: '',
        inspectionDate: todayIso(),
        inspectionStatus: 'completed',
        observations: '',
        findings: '',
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
      title="Log inspection result"
      description="Record the outcome of a completed inspection."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="log-result-form" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save result'}
          </Button>
        </>
      }
    >
      <form
        id="log-result-form"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Inspection date"
            type="date"
            required
            value={form.inspectionDate}
            onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
          />
          <SelectField
            label="Result"
            required
            value={form.inspectionStatus}
            onChange={(e) => setForm({ ...form, inspectionStatus: e.target.value })}
          >
            {INSPECTION_RESULTS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </SelectField>
        </div>

        <TextAreaField
          label="Observations"
          value={form.observations}
          onChange={(e) => setForm({ ...form, observations: e.target.value })}
        />
        <TextAreaField
          label="Findings"
          value={form.findings}
          onChange={(e) => setForm({ ...form, findings: e.target.value })}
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

function StatCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  const bg = { green: 'border-green-200', blue: 'border-blue-200', red: 'border-red-200' }[tone]
  return (
    <div className={`rounded-xl border bg-white p-5 ${bg}`}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  )
}
