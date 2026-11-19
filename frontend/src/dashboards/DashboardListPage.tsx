import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'

import { dashboardsQuery } from '../api/queries'
import { StatusMessage } from '../components/StatusMessage'
import styles from './DashboardListPage.module.css'

const updated = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function DashboardListPage() {
  const { data: dashboards, error, isPending } = useQuery(dashboardsQuery)

  return (
    <section className={styles.page}>
      <h1>Dashboards</h1>
      {isPending ? (
        <StatusMessage title="Loading dashboards…" />
      ) : error ? (
        <StatusMessage title="Could not load dashboards" tone="error">
          <pre>{error.message}</pre>
        </StatusMessage>
      ) : dashboards.length === 0 ? (
        <StatusMessage title="No dashboards yet">
          <p>
            Open a source, set up a table or chart and choose{' '}
            <strong>Add to dashboard</strong>.
          </p>
        </StatusMessage>
      ) : (
        <ul className={styles.list}>
          {dashboards.map((dashboard) => (
            <li key={dashboard.id}>
              <Link to={`/dashboards/${dashboard.id}`} className={styles.card}>
                <span className={styles.name}>{dashboard.name}</span>
                <span className={styles.meta}>
                  {dashboard.panel_count}{' '}
                  {dashboard.panel_count === 1 ? 'panel' : 'panels'} · updated{' '}
                  {updated.format(new Date(dashboard.updated_at))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
