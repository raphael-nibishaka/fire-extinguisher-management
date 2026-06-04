import { NavLink } from 'react-router-dom'
import {
  Bell,
  Calendar,
  ClipboardCheck,
  Flame,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Plus,
  Users,
  Wrench,
  FileBarChart,
} from 'lucide-react'
import { Logo } from '@/components/branding/Logo'
import { useAuth } from '@/providers/AuthProvider'
import { useConfirm } from '@/providers/ConfirmProvider'
import { useToast } from '@/providers/ToastProvider'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/assets', label: 'Assets', icon: Flame },
  { to: '/inspections', label: 'Inspections', icon: Calendar },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/compliance', label: 'Compliance', icon: ClipboardCheck },
  { to: '/users', label: 'Users', icon: Users, roles: ['super_admin', 'admin'] },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/reports', label: 'Reports', icon: FileBarChart, roles: ['super_admin', 'admin'] },
]

type DashboardSidebarProps = {
  onNavigate?: () => void
}

const primaryCtaByRole: Record<string, { to: string; label: string } | null> = {
  super_admin: { to: '/inspections?action=schedule', label: 'Schedule Inspection' },
  admin: { to: '/inspections?action=schedule', label: 'Schedule Inspection' },
  inspector: { to: '/inspections?action=log', label: 'Log Inspection' },
  user: { to: '/inspections?action=request', label: 'Request Inspection' },
}

export function DashboardSidebar({ onNavigate }: DashboardSidebarProps) {
  const { user, logout } = useAuth()
  const { confirm: confirmDialog } = useConfirm()
  const { showToast } = useToast()
  const primaryCta = user ? primaryCtaByRole[user.role] ?? null : null

  const handleLogout = async () => {
    const ok = await confirmDialog({
      title: 'Sign out',
      message: 'Are you sure you want to sign out of IgnisSafe Pro?',
      confirmLabel: 'Sign out',
      variant: 'danger',
    })
    if (!ok) return
    await logout()
    showToast('success', 'You have been signed out.')
    window.location.href = '/login'
  }

  return (
    <aside className="flex h-full w-64 flex-col bg-navy-900 text-white">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <div className="inline-flex items-center rounded-md bg-white px-2 py-1">
          <Logo width={84} className="!h-5 w-auto" />
        </div>
        <p className="text-[9px] font-semibold tracking-widest text-slate-400 uppercase">
          Enterprise
        </p>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Main">
        {navItems
          .filter((item) => !item.roles || (user && item.roles.includes(user.role)))
          .map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-l-4 border-brand-red bg-white/10 pl-2 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              {label}
            </NavLink>
          ))}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-4">
        {primaryCta && (
          <NavLink
            to={primaryCta.to}
            onClick={onNavigate}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-red-hover"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {primaryCta.label}
          </NavLink>
        )}
        <button
          type="button"
          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-white"
        >
          <HelpCircle className="h-4 w-4" aria-hidden />
          Help Center
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
