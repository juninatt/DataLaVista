import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'

import { ApiError, type Dashboard } from '../api/client'
import { dashboardQuery } from '../api/queries'
import { StatusMessage } from '../components/StatusMessage'
import { DashboardPanel } from './DashboardPanel'
import styles from './DashboardPage.module.css'

export function DashboardPage() {
  const id = Number(useParams().dashboardId)
  const {
    data: dashboard,
    error,
    isPending,
  } = useQuery({
    ...dashboardQuery(id),
    enabled: Number.isInteger(id),
  })

  if (!Number.isInteger(id)) return <NotFound />

  return (
    <section className={styles.page}>
      <Link to="/dashboards" className={styles.back}>
        ← All dashboards
      </Link>
      {isPending ? (
        <StatusMessage title="Loading dashboard…" />
      ) : error ? (
        error instanceof ApiError && error.status === 404 ? (
          <NotFound />
        ) : (
          <StatusMessage title="Could not load dashboard" tone="error">
            <pre>{error.message}</pre>
          </StatusMessage>
        )
      ) : (
        <DashboardView dashboard={dashboard} />
      )}
    </section>
  )
}

function DashboardView({ dashboard }: { dashboard: Dashboard }) {
  return (
    <>
      <h1>{dashboard.name}</h1>
      {dashboard.panels.length === 0 ? (
        <StatusMessage title="This dashboard is empty">
          <p>
            Open a source, set up a table or chart and choose{' '}
            <strong>Add to dashboard</strong>.
          </p>
        </StatusMessage>
      ) : (
        <div className={styles.grid}>
          {dashboard.panels.map((panel, index) => (
            <DashboardPanel key={index} panel={panel} />
          ))}
        </div>
      )}
    </>
  )
}

function NotFound() {
  return (
    <StatusMessage title="Dashboard not found" tone="error">
      <p>It may have been deleted.</p>
    </StatusMessage>
  )
}
