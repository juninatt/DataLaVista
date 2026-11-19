import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import type { DashboardSummary } from '../api/client'
import { renderApp } from '../test/render'
import { apiUrl, server } from '../test/server'

const summaries: DashboardSummary[] = [
  {
    id: 3,
    name: 'Weather overview',
    panel_count: 2,
    updated_at: '2026-11-06T10:00:00Z',
  },
  { id: 4, name: 'Builds', panel_count: 1, updated_at: '2026-11-06T11:00:00Z' },
]

describe('DashboardListPage', () => {
  it('lists dashboards with links and panel counts', async () => {
    server.use(
      http.get(apiUrl('/dashboards'), () => HttpResponse.json(summaries)),
    )

    renderApp('/dashboards')

    const link = await screen.findByRole('link', { name: /Weather overview/ })
    expect(link).toHaveAttribute('href', '/dashboards/3')
    expect(link).toHaveTextContent('2 panels')
    expect(screen.getByRole('link', { name: /Builds/ })).toHaveTextContent(
      '1 panel ·',
    )
  })

  it('explains how to create the first dashboard', async () => {
    renderApp('/dashboards')

    expect(await screen.findByText('No dashboards yet')).toBeInTheDocument()
  })

  it('marks the current section in the navigation', async () => {
    renderApp('/dashboards')

    const nav = await screen.findByRole('navigation', { name: 'Main' })
    expect(
      screen.getByRole('link', { name: 'Dashboards', current: 'page' }),
    ).toBeInTheDocument()
    expect(nav).toContainElement(screen.getByRole('link', { name: 'Sources' }))
  })

  it('keeps Sources active on a dataset page', async () => {
    renderApp('/datasets/weather-stations')

    expect(
      await screen.findByRole('link', { name: 'Sources', current: 'page' }),
    ).toBeInTheDocument()
  })
})
