import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

/** Каркас приложения: фиксированное меню, шапка и область страницы. */
export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setSidebarOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [pathname])

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Закрыть меню"
        />
      )}

      <div className="app-main">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="page">
          <Outlet />
        </main>
        <footer className="app-footer">
          TeamPulse · данные хранятся локально в браузере
        </footer>
      </div>
    </div>
  )
}
