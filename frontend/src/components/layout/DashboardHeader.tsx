import { useState } from 'react'
import { Bell, Menu, Search, Settings } from 'lucide-react'
import { useAuth } from '@/providers/AuthProvider'
import { useNotifications } from '@/hooks/useNotifications'
import { Link } from 'react-router-dom'

type DashboardHeaderProps = {
  onMenuClick: () => void
}

export function DashboardHeader({ onMenuClick }: DashboardHeaderProps) {
  const { user } = useAuth()
  const { unreadCount } = useNotifications()
  const [query, setQuery] = useState('')

  return (
    <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-slate-200 bg-white px-4 py-3 lg:px-6">
      <button
        type="button"
        className="rounded-lg border border-slate-200 p-2 lg:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="relative mx-auto hidden max-w-xl flex-1 md:block">
        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search assets, inspections..."
          className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm outline-none focus:border-brand-red focus:ring-1 focus:ring-brand-red"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Link
          to="/notifications"
          className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-red text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
        <Link
          to="/settings"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Settings"
        >
          <Settings className="h-5 w-5" />
        </Link>
        <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
            {user?.firstName?.[0]}
            {user?.lastName?.[0]}
          </div>
          <div className="text-sm">
            <p className="font-medium text-slate-900">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-slate-500 capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
