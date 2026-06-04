import { NavLink } from 'react-router-dom'
import { navigation } from '@/config/navigation'
import { env } from '@/config/env'

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <p className="sidebar__label">Application</p>
        <h1 className="sidebar__title">{env.appName}</h1>
      </div>

      <nav className="sidebar__nav" aria-label="Main">
        {navigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `sidebar__link${isActive ? ' sidebar__link--active' : ''}`
            }
          >
            <Icon className="icon" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>

      <p className="sidebar__meta">
        API: <code>{env.apiBaseUrl}</code>
      </p>
    </aside>
  )
}
