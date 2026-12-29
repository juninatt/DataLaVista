import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useId, useState } from 'react'
import { Link } from 'react-router'

import {
  createDashboard,
  type Dashboard,
  type PanelInput,
  replaceDashboard,
} from '../api/client'
import { dashboardQuery, dashboardsQuery } from '../api/queries'
import type { ChartSettings } from '../charts/chartOptions'
import styles from './AddToDashboard.module.css'

const NEW = 'new'

type Props = {
  sourceId: string
  view: 'table' | 'chart'
  /** The chart as currently set up; null for tables. */
  chart: ChartSettings | null
}

/** Saves the current table or chart as a panel on a new or existing dashboard. */
export function AddToDashboard({ sourceId, view, chart }: Props) {
  const [open, setOpen] = useState(false)
  const [added, setAdded] = useState<Dashboard | null>(null)

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
          setAdded(null)
        }}
      >
        Add to dashboard
      </button>
      {added !== null && (
        <p className={styles.added} role="status">
          Added to <Link to={`/dashboards/${added.id}`}>{added.name}</Link>.
        </p>
      )}
      {open && (
        <AddForm
          panel={{ source_id: sourceId, view, chart }}
          onDone={(dashboard) => {
            setOpen(false)
            setAdded(dashboard)
          }}
          onCancel={() => setOpen(false)}
        />
      )}
    </div>
  )
}

type FormProps = {
  panel: Pick<PanelInput, 'source_id' | 'view' | 'chart'>
  onDone: (dashboard: Dashboard) => void
  onCancel: () => void
}

function AddForm({ panel, onDone, onCancel }: FormProps) {
  const queryClient = useQueryClient()
  const { data: dashboards = [] } = useQuery(dashboardsQuery)
  const [target, setTarget] = useState<string>(NEW)
  const [name, setName] = useState('')
  const [title, setTitle] = useState('')
  // Charts usually read well side by side; tables need the room.
  const [width, setWidth] = useState<'half' | 'full'>(
    panel.view === 'chart' ? 'half' : 'full',
  )
  const ids = { name: useId(), title: useId(), target: useId() }

  const save = useMutation({
    mutationFn: async () => {
      const newPanel: PanelInput = {
        ...panel,
        title: title.trim() || null,
        width,
      }
      if (target === NEW) {
        return createDashboard({ name, panels: [newPanel] })
      }
      // Dashboards are saved whole: read the latest version, then append.
      const id = Number(target)
      const current = await queryClient.fetchQuery({
        ...dashboardQuery(id),
        staleTime: 0,
      })
      return replaceDashboard(id, {
        name: current.name,
        panels: [...current.panels, newPanel],
      })
    },
    onSuccess: async (dashboard) => {
      queryClient.setQueryData(dashboardQuery(dashboard.id).queryKey, dashboard)
      await queryClient.invalidateQueries({
        queryKey: dashboardsQuery.queryKey,
        exact: true, // only the list, not every dashboard under the same key
      })
      onDone(dashboard)
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form
      className={styles.form}
      aria-label="Add to dashboard"
      onSubmit={submit}
    >
      <label htmlFor={ids.target}>Dashboard</label>
      <select
        id={ids.target}
        value={target}
        onChange={(event) => setTarget(event.target.value)}
      >
        <option value={NEW}>New dashboard…</option>
        {dashboards.map((dashboard) => (
          <option key={dashboard.id} value={dashboard.id}>
            {dashboard.name}
          </option>
        ))}
      </select>

      {target === NEW && (
        <>
          <label htmlFor={ids.name}>Name</label>
          <input
            id={ids.name}
            value={name}
            required
            maxLength={200}
            onChange={(event) => setName(event.target.value)}
          />
        </>
      )}

      <label htmlFor={ids.title}>Panel title (optional)</label>
      <input
        id={ids.title}
        value={title}
        maxLength={200}
        onChange={(event) => setTitle(event.target.value)}
      />

      <fieldset className={styles.width}>
        <legend>Width</legend>
        {(['half', 'full'] as const).map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="width"
              value={option}
              checked={width === option}
              onChange={() => setWidth(option)}
            />
            {option === 'half' ? 'Half' : 'Full'}
          </label>
        ))}
      </fieldset>

      {save.error && (
        <p className={styles.error} role="alert">
          {save.error.message}
        </p>
      )}

      <div className={styles.actions}>
        <button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Adding…' : 'Add'}
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
