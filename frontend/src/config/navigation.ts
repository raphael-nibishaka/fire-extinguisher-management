import type { LucideIcon } from 'lucide-react'
import { Activity, Home, Settings } from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

/** Edit this list when adapting the template to a new project. */
export const navigation: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/api-status', label: 'API Status', icon: Activity },
  { to: '/setup', label: 'Setup', icon: Settings },
]
