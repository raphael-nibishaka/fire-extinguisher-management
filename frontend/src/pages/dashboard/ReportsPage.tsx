import { useMutation, useQuery } from '@tanstack/react-query'
import { Boxes, ClipboardCheck, FileText, ShieldCheck, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { apiClient } from '@/api/client'
import { useToast } from '@/providers/ToastProvider'
import { toApiError } from '@/api/errors'

type ReportType = 'inventory' | 'inspection' | 'compliance' | 'maintenance'

type SummaryMetric = { label: string; value: string | number }

type ReportSummary = {
  type: ReportType
  title: string
  summary: SummaryMetric[]
  recordCount: number
}

type DownloadPayload = {
  content: string
  encoding: 'utf-8' | 'base64'
  contentType: string
  filename: string
}

const REPORT_META: Record<ReportType, { description: string; icon: LucideIcon }> = {
  inventory: { description: 'Total assets and daily, monthly and yearly summaries.', icon: Boxes },
  inspection: { description: 'Pending, completed and overdue inspections.', icon: ClipboardCheck },
  compliance: { description: 'Expired, upcoming expirations and compliance status.', icon: ShieldCheck },
  maintenance: { description: 'Maintenance history, frequency and recent activities.', icon: Wrench },
}

function triggerDownload(payload: DownloadPayload) {
  let blob: Blob
  if (payload.encoding === 'base64') {
    const binary = atob(payload.content)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    blob = new Blob([bytes], { type: payload.contentType })
  } else {
    blob = new Blob([payload.content], { type: payload.contentType })
  }
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = payload.filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function ReportsPage() {
  const { showToast } = useToast()

  const summaries = useQuery({
    queryKey: ['report-summaries'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ReportSummary[] }>('/reports/summary')
      return data.data
    },
  })

  const history = useQuery({
    queryKey: ['reports'],
    queryFn: async () => {
      const { data } = await apiClient.get<{
        data: Array<{ id: string; reportName: string; reportType: string; reportFormat: string; generatedAt: string }>
      }>('/reports?limit=10')
      return data.data
    },
  })

  const generate = useMutation({
    mutationFn: async ({ reportType, format }: { reportType: ReportType; format: 'csv' | 'pdf' }) => {
      const { data } = await apiClient.post<{ download: DownloadPayload }>('/reports/generate', {
        reportType,
        reportFormat: format,
      })
      return data.download
    },
    onSuccess: (download) => {
      triggerDownload(download)
      showToast('success', 'Report downloaded.')
      history.refetch()
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const isGenerating = (reportType: ReportType, format: 'csv' | 'pdf') =>
    generate.isPending &&
    generate.variables?.reportType === reportType &&
    generate.variables?.format === format

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Real-Time Reporting</h1>
        <p className="text-sm text-slate-500">
          Live inventory, inspection, compliance and maintenance analytics — exportable as CSV or PDF.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {(Object.keys(REPORT_META) as ReportType[]).map((type) => {
          const meta = REPORT_META[type]
          const Icon = meta.icon
          const report = summaries.data?.find((r) => r.type === type)
          return (
            <section key={type} className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <header className="flex items-start gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900/5 text-navy-900">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <h2 className="font-semibold text-slate-900">{report?.title ?? `${type} report`}</h2>
                  <p className="text-xs text-slate-500">{meta.description}</p>
                </div>
              </header>

              <dl className="mt-5 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
                {summaries.isLoading && (
                  <p className="col-span-full text-sm text-slate-400">Loading metrics…</p>
                )}
                {report?.summary.slice(0, 6).map((metric) => (
                  <div key={metric.label} className="rounded-lg bg-slate-50 px-3 py-2">
                    <dt className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      {metric.label}
                    </dt>
                    <dd className="mt-0.5 text-lg font-semibold text-slate-900">{metric.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => generate.mutate({ reportType: type, format: 'csv' })}
                  disabled={isGenerating(type, 'csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {isGenerating(type, 'csv') ? 'Exporting…' : 'Export CSV'}
                </button>
                <button
                  type="button"
                  onClick={() => generate.mutate({ reportType: type, format: 'pdf' })}
                  disabled={isGenerating(type, 'pdf')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-red px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-red-hover disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {isGenerating(type, 'pdf') ? 'Exporting…' : 'Export PDF'}
                </button>
              </div>
            </section>
          )
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <h2 className="border-b border-slate-200 px-5 py-3 font-semibold text-slate-900">
          Generation history
        </h2>
        <ul className="divide-y divide-slate-100">
          {history.data?.map((r) => (
            <li key={r.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="font-medium text-slate-700">{r.reportName}</span>
              <span className="text-slate-500">
                {r.reportType} · {r.reportFormat.toUpperCase()} ·{' '}
                {new Date(r.generatedAt).toLocaleString()}
              </span>
            </li>
          ))}
          {history.data?.length === 0 && (
            <li className="px-5 py-8 text-center text-slate-500">No reports generated yet.</li>
          )}
        </ul>
      </div>
    </div>
  )
}
