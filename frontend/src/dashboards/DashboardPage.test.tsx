import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import type { Dashboard } from '../api/client'
import { renderApp } from '../test/render'
import { apiUrl, server } from '../test/server'

// ECharts needs a canvas; the stand-in exposes the chart's description.
vi.mock('../charts/Chart', () => ({
  Chart: ({ label }: { label: string }) => (
    <div role="img" aria-label={label} />
  ),
}))

const dashboard: Dashboard = {
  id: 3,
  name: 'Weather overview',
  created_at: '2026-11-06T10:00:00Z',
  updated_at: '2026-11-06T10:00:00Z',
  panels: [
    {
      source_id: 'weather-stations',
      view: 'chart',
      title: 'Temperature',
      width: 'half',
      chart: { type: 'bar', x: 'station', y: ['temperature'], group: null },
    },
    {
      source_id: 'weather-stations',
      view: 'table',
      title: null,
      width: 'full',
      chart: null,
    },
  ],
}

function serve(value: Dashboard) {
  server.use(
    http.get(apiUrl(`/dashboards/${value.id}`), () => HttpResponse.json(value)),
  )
}

describe('DashboardPage', () => {
  it('shows every panel with its title', async () => {
    serve(dashboard)

    renderApp('/dashboards/3')

    expect(
      await screen.findByRole('heading', { name: 'Weather overview' }),
    ).toBeInTheDocument()
    const chartPanel = await screen.findByRole('article', {
      name: 'Temperature',
    })
    expect(await within(chartPanel).findByRole('img')).toHaveAccessibleName(
      'bar chart of temperature by station',
    )
    // Without a title of its own, a panel is named after its source.
    const tablePanel = await screen.findByRole('article', {
      name: 'Weather stations',
    })
    expect(await within(tablePanel).findByRole('table')).toBeInTheDocument()
  })

  it('links a chart to the dataset view with the same settings', async () => {
    serve(dashboard)

    renderApp('/dashboards/3')

    const link = await screen.findByRole('link', {
      name: 'Open in dataset view',
    })
    expect(link).toHaveAttribute(
      'href',
      '/datasets/weather-stations?view=chart&chart=bar&x=station&y=temperature',
    )
  })

  it('shows a missing source in its own panel only', async () => {
    serve({
      ...dashboard,
      panels: [
        { ...dashboard.panels[1]!, source_id: 'renamed', title: 'Old' },
        dashboard.panels[1]!,
      ],
    })
    server.use(
      http.get(apiUrl('/datasets/renamed'), () =>
        HttpResponse.json({ detail: 'No source' }, { status: 404 }),
      ),
    )

    renderApp('/dashboards/3')

    const broken = await screen.findByRole('article', { name: 'Old' })
    expect(await within(broken).findByRole('alert')).toHaveTextContent(
      'Source not found',
    )
    const working = screen.getByRole('article', { name: 'Weather stations' })
    expect(await within(working).findByRole('table')).toBeInTheDocument()
  })

  it('explains an empty dashboard', async () => {
    serve({ ...dashboard, panels: [] })

    renderApp('/dashboards/3')

    expect(
      await screen.findByText('This dashboard is empty'),
    ).toBeInTheDocument()
  })

  it('says so when the dashboard does not exist', async () => {
    server.use(
      http.get(apiUrl('/dashboards/9'), () =>
        HttpResponse.json(
          { detail: 'No dashboard with id 9' },
          { status: 404 },
        ),
      ),
    )

    renderApp('/dashboards/9')

    expect(await screen.findByText('Dashboard not found')).toBeInTheDocument()
  })
})
