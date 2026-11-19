import { useMemo } from 'react'
import { useSearchParams } from 'react-router'

import type { Column, Row } from '../api/client'
import { StatusMessage } from '../components/StatusMessage'
import type { ChartSettings } from './chartOptions'
import { ChartSettingsBar } from './ChartSettingsBar'
import styles from './ChartView.module.css'
import { DatasetChart } from './DatasetChart'
import { readChartSettings, writeChartSettings } from './urlSettings'

type Props = {
  columns: Column[]
  rows: Row[]
}

/** A chart whose settings are kept in the URL, with controls to change them. */
export function ChartView({ columns, rows }: Props) {
  const [params, setParams] = useSearchParams()
  const settings = useMemo(
    () => readChartSettings(params, columns, rows),
    [params, columns, rows],
  )

  if (settings === null) {
    return (
      <StatusMessage title="Nothing to chart">
        <p>This dataset has no numeric columns to plot.</p>
      </StatusMessage>
    )
  }

  // replace: adjusting a chart should not fill the browser history.
  const update = (next: ChartSettings) =>
    setParams(writeChartSettings(params, next), { replace: true })

  return (
    <div className={styles.container}>
      <ChartSettingsBar
        columns={columns}
        settings={settings}
        onChange={update}
      />
      <DatasetChart columns={columns} rows={rows} settings={settings} />
    </div>
  )
}
