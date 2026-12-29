import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Dashboard, DashboardInput, Panel } from '../api/client'
import { renderApp } from '../test/render'
import { apiUrl, server } from '../test/server'

vi.mock('../charts/Chart', () => ({
  Chart: ({ label }: { label: string }) => (
    <div role="img" aria-label={label} />
  ),
}))

const panel = (title: string): Panel => ({
  source_id: 'weather-stations',
  view: 'table',
  title,
  width: 'full',
  chart: null,
})

const dashboard: Dashboard = {
  id: 3,
  name: 'Weather overview',
  created_at: '2026-11-06T10:00:00Z',
  updated_at: '2026-11-06T10:00:00Z',
  panels: [panel('First'), panel('Second'), panel('Third')],
}

let loaded: number
let saved: DashboardInput[]
let deleted: number

beforeEach(() => {
  loaded = 0
  saved = []
  deleted = 0
  server.use(
    http.get(apiUrl('/dashboards/3'), () => {
      loaded += 1
      return HttpResponse.json(dashboard)
    }),
    http.put(apiUrl('/dashboards/3'), async ({ request }) => {
      const body = (await request.json()) as DashboardInput
      saved.push(body)
      return HttpResponse.json({ ...dashboard, ...body })
    }),
    http.delete(apiUrl('/dashboards/3'), () => {
      deleted += 1
      return new HttpResponse(null, { status: 204 })
    }),
  )
})

const button = (name: string) => screen.getByRole('button', { name })

async function startEditing() {
  renderApp('/dashboards/3')
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
}

describe('editing a dashboard', () => {
  it('saves name, titles, widths, order and removals in one go', async () => {
    await startEditing()

    const name = screen.getByRole('textbox', { name: 'Dashboard name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Weather')
    await userEvent.clear(screen.getByLabelText('Title of panel 1'))
    await userEvent.type(screen.getByLabelText('Title of panel 1'), 'Start')
    await userEvent.selectOptions(
      screen.getByLabelText('Width of panel 2'),
      'half',
    )
    await userEvent.click(button('Move panel 3 up'))
    await userEvent.click(button('Remove panel 1'))
    await userEvent.click(button('Save'))

    expect(
      await screen.findByRole('heading', { name: 'Weather' }),
    ).toBeVisible()
    expect(saved).toEqual([
      {
        name: 'Weather',
        panels: [panel('Third'), { ...panel('Second'), width: 'half' }],
      },
    ])
    // The response to the save is shown as is, without loading it again.
    expect(loaded).toBe(1)
  })

  it('clears a title so the panel is named after its source', async () => {
    await startEditing()

    await userEvent.clear(screen.getByLabelText('Title of panel 2'))
    await userEvent.click(button('Save'))

    await screen.findByRole('button', { name: 'Edit' })
    expect(saved[0]?.panels?.[1]?.title).toBeNull()
  })

  it('disables moving past either end', async () => {
    await startEditing()

    expect(button('Move panel 1 up')).toBeDisabled()
    expect(button('Move panel 3 down')).toBeDisabled()
  })

  it('throws away changes on cancel', async () => {
    await startEditing()

    await userEvent.click(button('Remove panel 1'))
    await userEvent.click(button('Cancel'))

    expect(screen.getByRole('article', { name: 'First' })).toBeInTheDocument()
    expect(saved).toEqual([])
  })

  it('does not save without a name', async () => {
    await startEditing()

    await userEvent.clear(
      screen.getByRole('textbox', { name: 'Dashboard name' }),
    )

    expect(button('Save')).toBeDisabled()
  })

  it('deletes the dashboard after confirmation', async () => {
    await startEditing()

    await userEvent.click(button('Delete dashboard'))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Delete Weather overview? This cannot be undone.',
    )
    await userEvent.click(button('Delete'))

    expect(
      await screen.findByRole('heading', { name: 'Dashboards' }),
    ).toBeInTheDocument()
    expect(deleted).toBe(1)
  })

  it('keeps the dashboard when deletion is not confirmed', async () => {
    await startEditing()

    await userEvent.click(button('Delete dashboard'))
    await userEvent.click(button('Keep it'))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(deleted).toBe(0)
  })
})

it('shows the source name as the placeholder for an empty title', async () => {
  await startEditing()

  await userEvent.clear(screen.getByLabelText('Title of panel 1'))

  expect(screen.getByLabelText('Title of panel 1')).toHaveAttribute(
    'placeholder',
    'Weather stations',
  )
})
