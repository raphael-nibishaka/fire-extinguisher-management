import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'

export function MainLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="app-shell">
      <div
        className={`app-shell__backdrop${mobileNavOpen ? ' app-shell__backdrop--visible' : ''}`}
        onClick={() => setMobileNavOpen(false)}
        aria-hidden
      />

      <div
        className={`app-shell__sidebar-wrap${mobileNavOpen ? ' app-shell__sidebar-wrap--open' : ''}`}
      >
        <Sidebar />
      </div>

      <div className="app-shell__main">
        <Header onMenuClick={() => setMobileNavOpen(true)} />
        <main className="app-main">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  )
}
