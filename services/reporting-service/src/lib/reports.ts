import {
  fetchExtinguishers,
  fetchInspections,
  fetchInspectionSchedules,
  fetchMaintenanceLogs,
  type RequestActor,
  type ServiceRecord,
} from './sources.js'

export const REPORT_TYPES = ['inventory', 'inspection', 'compliance', 'maintenance'] as const
export type ReportType = (typeof REPORT_TYPES)[number]

export type SummaryMetric = { label: string; value: string | number }

export type ReportData = {
  type: ReportType
  title: string
  generatedAt: string
  summary: SummaryMetric[]
  columns: string[]
  rows: string[][]
}

const REPORT_TITLES: Record<ReportType, string> = {
  inventory: 'Inventory Report',
  inspection: 'Inspection Report',
  compliance: 'Compliance Report',
  maintenance: 'Maintenance Report',
}

const text = (value: unknown): string => (value == null ? '' : String(value))
const date = (value: unknown): string => (value ? new Date(text(value)).toLocaleDateString() : '')

function countBy(rows: ServiceRecord[], key: string): Record<string, number> {
  return rows.reduce<Record<string, number>>((acc, row) => {
    const bucket = text(row[key]) || 'unknown'
    acc[bucket] = (acc[bucket] ?? 0) + 1
    return acc
  }, {})
}

function startOfToday(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

function buildInventoryReport(extinguishers: ServiceRecord[]): Omit<ReportData, 'type' | 'title' | 'generatedAt'> {
  const today = startOfToday()
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()
  const yearStart = new Date(new Date().getFullYear(), 0, 1).getTime()
  const installedAt = (row: ServiceRecord) =>
    new Date(text(row.installationDate ?? row.createdAt)).getTime()

  const byType = countBy(extinguishers, 'type')
  const byStatus = countBy(extinguishers, 'status')

  const summary: SummaryMetric[] = [
    { label: 'Total fire extinguishers', value: extinguishers.length },
    { label: 'Added today', value: extinguishers.filter((e) => installedAt(e) >= today).length },
    { label: 'Added this month', value: extinguishers.filter((e) => installedAt(e) >= monthStart).length },
    { label: 'Added this year', value: extinguishers.filter((e) => installedAt(e) >= yearStart).length },
    ...Object.entries(byType).map(([type, count]) => ({ label: `Type: ${type}`, value: count })),
    ...Object.entries(byStatus).map(([status, count]) => ({ label: `Status: ${status}`, value: count })),
  ]

  return {
    summary,
    columns: ['Serial Number', 'Location', 'Type', 'Size', 'Status', 'Installation Date', 'Expiry Date'],
    rows: extinguishers.map((e) => [
      text(e.serialNumber),
      text(e.location),
      text(e.type),
      text(e.size),
      text(e.status),
      date(e.installationDate),
      date(e.expiryDate),
    ]),
  }
}

function buildInspectionReport(
  schedules: ServiceRecord[],
  inspections: ServiceRecord[],
): Omit<ReportData, 'type' | 'title' | 'generatedAt'> {
  const pending = schedules.filter((s) =>
    ['pending', 'scheduled'].includes(text(s.scheduleStatus)),
  ).length
  const overdue = schedules.filter((s) => text(s.scheduleStatus) === 'overdue').length
  const completed = inspections.filter((i) => text(i.inspectionStatus) === 'completed').length

  const summary: SummaryMetric[] = [
    { label: 'Pending inspections', value: pending },
    { label: 'Completed inspections', value: completed },
    { label: 'Overdue inspections', value: overdue },
    { label: 'Total scheduled', value: schedules.length },
  ]

  const scheduleRows = schedules.map((s) => [
    text(s.extinguisherId),
    'Scheduled',
    date(s.scheduledDate),
    text(s.scheduleStatus),
    text(s.notes),
  ])
  const inspectionRows = inspections.map((i) => [
    text(i.extinguisherId),
    'Inspection',
    date(i.inspectionDate),
    text(i.inspectionStatus),
    text(i.findings ?? i.observations),
  ])

  return {
    summary,
    columns: ['Extinguisher', 'Record', 'Date', 'Status', 'Notes'],
    rows: [...scheduleRows, ...inspectionRows],
  }
}

function buildComplianceReport(
  extinguishers: ServiceRecord[],
): Omit<ReportData, 'type' | 'title' | 'generatedAt'> {
  const now = Date.now()
  const horizon = 30 * 24 * 60 * 60 * 1000
  const dayMs = 24 * 60 * 60 * 1000

  const assess = (row: ServiceRecord) => {
    const expiry = new Date(text(row.expiryDate)).getTime()
    const daysToExpiry = Number.isFinite(expiry) ? Math.ceil((expiry - now) / dayMs) : null
    const isExpired = text(row.status) === 'expired' || (Number.isFinite(expiry) && expiry < now)
    const isUpcoming = !isExpired && daysToExpiry != null && daysToExpiry <= 30
    const state = isExpired ? 'Expired' : isUpcoming ? 'Expiring soon' : 'Compliant'
    return { daysToExpiry, state }
  }

  const expired = extinguishers.filter((e) => assess(e).state === 'Expired').length
  const upcoming = extinguishers.filter((e) => assess(e).state === 'Expiring soon').length
  const compliant = extinguishers.length - expired - upcoming
  const score = extinguishers.length
    ? Math.round((compliant / extinguishers.length) * 100)
    : 100

  const summary: SummaryMetric[] = [
    { label: 'Total fire extinguishers', value: extinguishers.length },
    { label: 'Compliant', value: compliant },
    { label: 'Expired', value: expired },
    { label: `Upcoming expirations (${horizon / (24 * 60 * 60 * 1000)} days)`, value: upcoming },
    { label: 'Compliance score', value: `${score}%` },
  ]

  return {
    summary,
    columns: ['Serial Number', 'Location', 'Expiry Date', 'Days To Expiry', 'Compliance Status'],
    rows: extinguishers.map((e) => {
      const { daysToExpiry, state } = assess(e)
      return [
        text(e.serialNumber),
        text(e.location),
        date(e.expiryDate),
        daysToExpiry == null ? '' : String(daysToExpiry),
        state,
      ]
    }),
  }
}

function buildMaintenanceReport(
  logs: ServiceRecord[],
): Omit<ReportData, 'type' | 'title' | 'generatedAt'> {
  const now = Date.now()
  const recentWindow = 30 * 24 * 60 * 60 * 1000
  const recent = logs.filter((l) => now - new Date(text(l.maintenanceDate)).getTime() <= recentWindow).length
  const byAsset = countBy(logs, 'extinguisherId')
  const distinctAssets = Object.keys(byAsset).length
  const mostServiced = Object.entries(byAsset).sort((a, b) => b[1] - a[1])[0]

  const summary: SummaryMetric[] = [
    { label: 'Total maintenance logs', value: logs.length },
    { label: 'Activities in last 30 days', value: recent },
    { label: 'Distinct assets serviced', value: distinctAssets },
    {
      label: 'Highest service frequency',
      value: mostServiced ? `${mostServiced[0]} (${mostServiced[1]})` : 'N/A',
    },
  ]

  return {
    summary,
    columns: ['Extinguisher', 'Action Taken', 'Date', 'Issues Identified', 'Recommendations'],
    rows: logs.map((l) => [
      text(l.extinguisherId),
      text(l.actionTaken),
      date(l.maintenanceDate),
      text(l.issuesIdentified),
      text(l.recommendations),
    ]),
  }
}

export async function buildReport(type: ReportType, actor: RequestActor): Promise<ReportData> {
  const base = { type, title: REPORT_TITLES[type], generatedAt: new Date().toISOString() }

  switch (type) {
    case 'inventory':
      return { ...base, ...buildInventoryReport(await fetchExtinguishers(actor)) }
    case 'inspection': {
      const [schedules, inspections] = await Promise.all([
        fetchInspectionSchedules(actor),
        fetchInspections(actor),
      ])
      return { ...base, ...buildInspectionReport(schedules, inspections) }
    }
    case 'compliance':
      return { ...base, ...buildComplianceReport(await fetchExtinguishers(actor)) }
    case 'maintenance':
      return { ...base, ...buildMaintenanceReport(await fetchMaintenanceLogs(actor)) }
    default:
      throw new Error(`Unsupported report type: ${type}`)
  }
}
