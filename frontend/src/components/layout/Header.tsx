import { Menu } from 'lucide-react'
import { Logo } from '@/components/branding/Logo'

type HeaderProps = {
  onMenuClick?: () => void
}

/** Legacy template header — dashboard uses DashboardHeader */
export function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header__start">
        {onMenuClick && (
          <button
            type="button"
            className="app-header__menu-btn"
            onClick={onMenuClick}
            aria-label="Open navigation"
          >
            <Menu className="icon" aria-hidden />
          </button>
        )}
        <Logo width={120} />
      </div>
    </header>
  )
}
