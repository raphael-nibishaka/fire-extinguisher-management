import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarPlus,
  ClipboardCheck,
  FileBarChart,
  Flame,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { apiClient } from '@/api/client'
import { useAuth } from '@/providers/AuthProvider'

type InspectionStats = { completed: number; pending: number; overdue: number }
type ComplianceData = {
  complianceScore: number
  expired: number
  dueForInspection: number
  totalAssets: number
}

function useInspectionStats() {
  return useQuery({
    queryKey: ['inspection-stats'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: InspectionStats }>('/inspections/stats')
      return data.data
    },
  })
}

function useCompliance() {
  return useQuery({
    queryKey: ['compliance-dashboard'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ComplianceData }>('/compliance/dashboard')
      return data.data
    },
  })
}

export function DashboardPage() {
  const { user } = useAuth()
  const role = user?.role ?? 'user'

  if (role === 'inspector') return <InspectorDashboard firstName={user?.firstName} />
  if (role === 'user') return <UserDashboard firstName={user?.firstName} />
  return <AdminDashboard firstName={user?.firstName} />
}

function DashboardHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string
  title: string
  subtitle: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-red">{eyebrow}</p>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      {action}
    </div>
  )
}

function MetricCard({ title, value, hint }: { title: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

function QuickAction({
  to,
  icon: Icon,
  label,
}: {
  to: string
  icon: typeof Flame
  label: string
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-brand-red/40 hover:bg-red-50/40"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-brand-red">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      {label}
    </Link>
  )
}

function AdminDashboard({ firstName }: { firstName?: string }) {
  const ext = useQuery({
    queryKey: ['extinguishers-summary'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ meta: { total: number } }>('/extinguishers?limit=1')
      return data
    },
  })
  const insp = useInspectionStats()
  const comp = useCompliance()
  const total = ext.data?.meta.total ?? 0

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Administration"
        title={`Welcome back${firstName ? `, ${firstName}` : ''}`}
        subtitle="Full operational overview of your fire-safety estate."
        action={
          <Link
            to="/reports"
            className="flex items-center gap-2 rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-red-hover"
          >
            <FileBarChart className="h-4 w-4" /> Export Report
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Total Extinguishers" value={String(total)} />
        <MetricCard title="Operational Health" value={`${comp.data?.complianceScore ?? 0}%`} />
        <MetricCard title="Pending Inspections" value={String(insp.data?.pending ?? 0)} />
        <div className="rounded-xl bg-brand-red p-5 text-white shadow-md">
          <p className="text-sm font-medium opacity-90">Compliance Score</p>
          <p className="mt-2 text-4xl font-bold">{comp.data?.complianceScore ?? 0}%</p>
          <p className="mt-2 text-xs opacity-80">Audit ready</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Quick actions</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <QuickAction to="/inspections?action=schedule" icon={CalendarPlus} label="Schedule inspection" />
            <QuickAction to="/assets" icon={Flame} label="Manage assets" />
            <QuickAction to="/compliance" icon={ShieldCheck} label="Compliance" />
            <QuickAction to="/users" icon={ClipboardCheck} label="Manage users" />
          </div>
        </div>
        <AlertsPanel comp={comp.data} overdue={insp.data?.overdue ?? 0} />
      </div>
    </div>
  )
}

function InspectorDashboard({ firstName }: { firstName?: string }) {
  const insp = useInspectionStats()
  const schedules = useQuery({
    queryKey: ['inspection-schedules'],
    queryFn: async () => {
      const { data } = await apiClient.get<{
        data: Array<{ id: string; scheduledDate: string; scheduleStatus: string }>
      }>('/inspections/schedules?limit=8')
      return data.data
    },
  })

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Inspector workspace"
        title={`Hello${firstName ? `, ${firstName}` : ''}`}
        subtitle="Your assigned inspections and field actions."
        action={
          <Link
            to="/inspections?action=log"
            className="flex items-center gap-2 rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-red-hover"
          >
            <ClipboardCheck className="h-4 w-4" /> Log result
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard title="Pending" value={String(insp.data?.pending ?? 0)} hint="Awaiting inspection" />
        <MetricCard title="Overdue" value={String(insp.data?.overdue ?? 0)} hint="Action required" />
        <MetricCard title="Completed" value={String(insp.data?.completed ?? 0)} hint="All time" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Upcoming schedule</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {(schedules.data ?? []).map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2.5">
                <span className="text-slate-700">{new Date(s.scheduledDate).toLocaleDateString()}</span>
                <span className="text-xs font-medium capitalize text-slate-500">
                  {s.scheduleStatus.replace(/_/g, ' ')}
                </span>
              </li>
            ))}
            {schedules.data?.length === 0 && (
              <li className="py-6 text-center text-slate-500">No inspections assigned yet.</li>
            )}
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Field actions</h2>
          <div className="mt-4 grid gap-2">
            <QuickAction to="/inspections?action=log" icon={ClipboardCheck} label="Log inspection result" />
            <QuickAction to="/maintenance" icon={Wrench} label="Log maintenance" />
            <QuickAction to="/assets" icon={Flame} label="View assets" />
          </div>
        </div>
      </div>
    </div>
  )
}

function UserDashboard({ firstName }: { firstName?: string }) {
  const comp = useCompliance()

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Safety overview"
        title={`Welcome${firstName ? `, ${firstName}` : ''}`}
        subtitle="A read-only view of fire-safety status across the facility."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm text-slate-500">Overall compliance</p>
          <p className="mt-2 text-5xl font-bold text-brand-red">{comp.data?.complianceScore ?? 0}%</p>
        </div>
        <MetricCard title="Total assets" value={String(comp.data?.totalAssets ?? 0)} />
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-700">Expired</p>
          <p className="mt-2 text-3xl font-bold text-red-900">{comp.data?.expired ?? 0}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-800">Due inspection</p>
          <p className="mt-2 text-3xl font-bold text-amber-900">{comp.data?.dueForInspection ?? 0}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Explore</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <QuickAction to="/assets" icon={Flame} label="View assets" />
          <QuickAction to="/compliance" icon={ShieldCheck} label="Compliance status" />
          <QuickAction to="/notifications" icon={AlertTriangle} label="My notifications" />
        </div>
      </div>
    </div>
  )
}

function AlertsPanel({ comp, overdue }: { comp?: ComplianceData; overdue: number }) {
  const alerts = [
    { label: 'Expired extinguishers', value: comp?.expired ?? 0 },
    { label: 'Due for inspection', value: comp?.dueForInspection ?? 0 },
    { label: 'Overdue inspections', value: overdue },
  ]
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-slate-900">Alerts</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {alerts.map((a) => (
          <li key={a.label} className="flex items-center justify-between">
            <span className="text-slate-600">{a.label}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                a.value > 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
              }`}
            >
              {a.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
