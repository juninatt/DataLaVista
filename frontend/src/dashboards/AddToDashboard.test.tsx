import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import type { Dashboard, DashboardInput } from '../api/client'
import { renderApp } from '../test/render'
import { apiUrl, server } from '../test/server'

vi.mock('../charts/Chart', () => ({
  Chart: ({ label }: { label: string }) => (
    <div role="img" aria-label={label} />
  ),
}))

const existing: Dashboard = {
  id: 7,
  name: 'Weather overview',
  created_at: '2026-11-06T10:00:00Z',
  updated_at: '2026-11-06T10:00:00Z',
  panels: [
    {
      source_id: 'weather-stations',
      view: 'table',
      title: null,
      width: 'full',
      chart: null,
    },
  ],
}

/** Records request bodies and answers like the backend would. */
function recordSaves() {
  const sent: { method: string; body: DashboardInput }[] = []
  const reply = (body: DashboardInput, id: number) =>
    HttpResponse.json({ ...existing, ...body, id })
  server.use(
    http.get(apiUrl('/dashboards'), () =>
      HttpResponse.json([
        { id: 7, name: existing.name, panel_count: 1, updated_at: '' },
      ]),
    ),
    http.get(apiUrl('/dashboards/7'), () => HttpResponse.json(existing)),
    http.post(apiUrl('/dashboards'), async ({ request }) => {
      const body = (await request.json()) as DashboardInput
      sent.push({ method: 'POST', body })
      return reply(body, 8)
    }),
    http.put(apiUrl('/dashboards/7'), async ({ request }) => {
      const body = (await request.json()) as DashboardInput
      sent.push({ method: 'PUT', body })
      return reply(body, 7)
    }),
  )
  return sent
}

async function openForm() {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Add to dashboard' }),
  )
  return screen.getByRole('form', { name: 'Add to dashboard' })
}

describe('AddToDashboard', () => {
  it('adds the current chart, with its settings, to a new dashboard', async () => {
    const sent = recordSaves()
    renderApp(
      '/datasets/weather-stations?view=chart&chart=bar&x=station&y=temperature',
    )
    const form = await openForm()

    await userEvent.type(within(form).getByLabelText('Name'), 'Stations')
    await userEvent.type(
      within(form).getByLabelText('Panel title (optional)'),
      'By station',
    )
    await userEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(await screen.findByText(/Added to/)).toHaveTextContent(
      'Added to Stations',
    )
    expect(sent).toEqual([
      {
        method: 'POST',
        body: {
          name: 'Stations',
          panels: [
            {
              source_id: 'weather-stations',
              view: 'chart',
              title: 'By station',
              width: 'half',
              chart: {
                type: 'bar',
                x: 'station',
                y: ['temperature'],
                group: null,
              },
            },
          ],
        },
      },
    ])
    expect(screen.getByRole('link', { name: 'Stations' })).toHaveAttribute(
      'href',
      '/dashboards/8',
    )
  })

  it('appends a table to an existing dashboard', async () => {
    const sent = recordSaves()
    renderApp('/datasets/weather-stations')
    const form = await openForm()

    await userEvent.selectOptions(
      within(form).getByLabelText('Dashboard'),
      'Weather overview',
    )
    expect(within(form).queryByLabelText('Name')).not.toBeInTheDocument()
    await userEvent.click(within(form).getByRole('button', { name: 'Add' }))

    await screen.findByText(/Added to/)
    expect(sent).toEqual([
      {
        method: 'PUT',
        body: {
          name: 'Weather overview',
          panels: [
            existing.panels[0],
            {
              source_id: 'weather-stations',
              view: 'table',
              title: null,
              width: 'full',
              chart: null,
            },
          ],
        },
      },
    ])
  })

  it('requires a name for a new dashboard', async () => {
    const sent = recordSaves()
    renderApp('/datasets/weather-stations')
    const form = await openForm()

    await userEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(within(form).getByLabelText('Name')).toBeInvalid()
    expect(sent).toEqual([])
  })

  it('shows why saving failed', async () => {
    recordSaves()
    server.use(
      http.post(apiUrl('/dashboards'), () =>
        HttpResponse.json(
          { detail: "Panel 1: no source with id 'weather-stations'" },
          { status: 422 },
        ),
      ),
    )
    renderApp('/datasets/weather-stations')
    const form = await openForm()

    await userEvent.type(within(form).getByLabelText('Name'), 'X')
    await userEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'no source with id',
    )
  })
})
