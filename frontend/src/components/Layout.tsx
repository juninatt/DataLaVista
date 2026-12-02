import { Link, Outlet, useLocation } from 'react-router'

import { ThemeSwitch } from '../theme/ThemeSwitch'
import styles from './Layout.module.css'

export function Layout() {
  const { pathname } = useLocation()
  // Datasets are opened from the source list, so it stays active there.
  const sections = [
    {
      to: '/',
      label: 'Sources',
      active: pathname === '/' || pathname.startsWith('/datasets'),
    },
    {
      to: '/dashboards',
      label: 'Dashboards',
      active: pathname.startsWith('/dashboards'),
    },
  ]

  return (
    <>
      <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.start}>
            <Link to="/" className={styles.brand}>
              DataLaVista
            </Link>
            <nav aria-label="Main" className={styles.nav}>
              {sections.map(({ to, label, active }) => (
                <Link
                  key={to}
                  to={to}
                  className={styles.navLink}
                  aria-current={active ? 'page' : undefined}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <ThemeSwitch />
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </>
  )
}
