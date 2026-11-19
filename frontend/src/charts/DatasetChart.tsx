import { useEffect, useMemo, useState } from 'react'

import type { Column, Row } from '../api/client'
import { useTheme } from '../theme/context'
import { Chart } from './Chart'
import { buildChartModel, type ChartSettings, MAX_SERIES } from './chartOptions'
import styles from './DatasetChart.module.css'
import type { ZoomRange } from './echarts'
import { readChartTheme } from './theme'

type Props = {
  columns: Column[]
  rows: Row[]
  settings: ChartSettings
  /** Compact charts fit dashboard panels. */
  size?: 'large' | 'compact'
}

/** Draws a dataset with given settings, following the theme and zoom. */
export function DatasetChart({ columns, rows, settings, size }: Props) {
  // Chart colors come from the design tokens, so they are read again when
  // the theme changes – after the new theme has been applied to the page.
  const { theme: activeTheme } = useTheme()
  const [theme, setTheme] = useState(readChartTheme)
  useEffect(() => {
    // Reads the page's computed styles – state from outside React, which is
    // what effects are for – so the extra render is intended.
    // oxlint-disable-next-line react/set-state-in-effect
    setTheme(readChartTheme())
  }, [activeTheme])
  // The zoom belongs to an x column: kept when only the chart type or the
  // y columns change, dropped when x changes and the old range means nothing.
  const [zoom, setZoom] = useState<{ x: string; range: ZoomRange } | null>(null)
  const range = zoom !== null && zoom.x === settings.x ? zoom.range : undefined
  const model = useMemo(
    () => buildChartModel(columns, rows, settings, theme, range),
    [columns, rows, settings, theme, range],
  )

  return (
    <>
      {model.omittedSeries > 0 && (
        <p className={styles.notice} role="status">
          Showing the first {MAX_SERIES} series; {model.omittedSeries} more are
          left out so every series keeps a distinct color.
        </p>
      )}
      <Chart
        option={model.option}
        label={describe(settings)}
        size={size}
        onZoom={(next) => setZoom({ x: settings.x, range: next })}
      />
    </>
  )
}

function describe({ type, x, y, group }: ChartSettings): string {
  const grouping = group === null ? '' : `, grouped by ${group}`
  return `${type} chart of ${y.join(' and ')} by ${x}${grouping}`
}
