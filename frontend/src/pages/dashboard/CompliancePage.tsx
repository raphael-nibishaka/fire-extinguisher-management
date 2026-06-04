import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'

export function CompliancePage() {
  const { data } = useQuery({
    queryKey: ['compliance-dashboard'],
    queryFn: async () => {
      const { data: res } = await apiClient.get<{
        data: {
          complianceScore: number
          expired: number
          dueForInspection: number
          totalAssets: number
        }
      }>('/compliance/dashboard')
      return res.data
    },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Compliance Dashboard</h1>
        <p className="text-sm text-slate-500">Global facility overview and risk indicators.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-sm text-slate-500">Overall compliance</p>
          <p className="mt-2 text-5xl font-bold text-brand-red">{data?.complianceScore ?? 0}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total assets</p>
          <p className="text-2xl font-bold">{data?.totalAssets ?? 0}</p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-700">Expired</p>
          <p className="text-2xl font-bold text-red-900">{data?.expired ?? 0}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-800">Due inspection</p>
          <p className="text-2xl font-bold text-amber-900">{data?.dueForInspection ?? 0}</p>
        </div>
      </div>
    </div>
  )
}
