import { Outlet } from 'react-router-dom'
import { Logo } from '@/components/branding/Logo'
import { branding } from '@/config/branding'

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200 px-4 py-12">
      <div className="mb-6 text-center">
        <Logo width={120} className="!h-9 w-auto" />
        <h1 className="mt-3 text-xl font-bold text-navy-900">{branding.appName}</h1>
        <p className="mt-1 text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
          {branding.tagline}
        </p>
      </div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <Outlet />
      </div>
    </div>
  )
}
