import { useQuery } from '@tanstack/react-query'
import { lazy, type ReactNode, Suspense } from 'react'
import { Link } from 'react-router'

import { ApiError, type Panel } from '../api/client'
import { datasetQuery, sourcesQuery } from '../api/queries'
import {
  readStoredChartSettings,
  writeChartSettings,
} from '../charts/urlSettings'
import { DataTable } from '../components/DataTable'
import { StatusMessage } from '../components/StatusMessage'
import styles from './DashboardPanel.module.css'

// Charts pull in ECharts, the largest dependency; load it only when needed.
const DatasetChart = lazy(() =>
  import('../charts/DatasetChart').then((module) => ({
    default: module.DatasetChart,
  })),
)

type Props = {
  panel: Panel
  /** Controls shown in the panel header while editing. */
  actions?: ReactNode
}

/** One table or chart of a dashboard, loaded and failing on its own. */
export function DashboardPanel({ panel, actions }: Props) {
  const { data: sources } = useQuery(sourcesQuery)
  const sourceName = sources?.find(
    (source) => source.id === panel.source_id,
  )?.name
  const title = panel.title ?? sourceName ?? panel.source_id

  return (
    <article
      className={`${styles.panel} ${panel.width === 'full' ? styles.full : ''}`}
      aria-label={title}
    >
      <header className={styles.header}>
        <h2>{title}</h2>
        {actions}
      </header>
      <div className={styles.body}>
        <PanelContent panel={panel} />
      </div>
    </article>
  )
}

function PanelContent({ panel }: { panel: Panel }) {
  const { data, error, isPending } = useQuery(datasetQuery(panel.source_id))

  if (isPending) return <StatusMessage title="Loading data…" />
  if (error) return <PanelError error={error} sourceId={panel.source_id} />

  if (panel.view === 'table') {
    // Fewer rows than on the dataset page, so tables don't dwarf charts.
    return (
      <DataTable columns={data.columns} rows={data.rows} initialPageSize={10} />
    )
  }

  const settings = readStoredChartSettings(panel.chart, data.columns, data.rows)
  if (settings === null) {
    return <StatusMessage title="Nothing to chart" />
  }
  const params = writeChartSettings(new URLSearchParams('view=chart'), settings)
  return (
    <>
      <Suspense fallback={<StatusMessage title="Loading chart…" />}>
        <DatasetChart
          columns={data.columns}
          rows={data.rows}
          settings={settings}
          size="compact"
        />
      </Suspense>
      <Link
        className={styles.open}
        to={`/datasets/${panel.source_id}?${params.toString()}`}
      >
        Open in dataset view
      </Link>
    </>
  )
}

function PanelError({ error, sourceId }: { error: Error; sourceId: string }) {
  const status = error instanceof ApiError ? error.status : undefined
  if (status === 404) {
    return (
      <StatusMessage title="Source not found" tone="error">
        <p>
          There is no source with the id <code>{sourceId}</code>. Ids follow
          source names, so it may have been renamed in sources.yaml. Remove this
          panel and add the source again.
        </p>
      </StatusMessage>
    )
  }
  return (
    <StatusMessage
      title={
        status === 422 ? 'This source cannot be read' : 'Could not load data'
      }
      tone="error"
    >
      <pre>{error.message}</pre>
    </StatusMessage>
  )
}
