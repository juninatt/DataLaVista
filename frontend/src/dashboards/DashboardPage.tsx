import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import {
  ApiError,
  type Dashboard,
  deleteDashboard,
  type Panel,
  replaceDashboard,
} from '../api/client'
import { dashboardQuery, dashboardsQuery } from '../api/queries'
import { StatusMessage } from '../components/StatusMessage'
import { DashboardPanel } from './DashboardPanel'
import styles from './DashboardPage.module.css'
import { PanelControls } from './PanelControls'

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

/** A panel being edited; the key keeps its identity while panels move. */
type DraftPanel = { key: number; panel: Panel }
type Draft = { name: string; panels: DraftPanel[] }

function DashboardView({ dashboard }: { dashboard: Dashboard }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  // Null while viewing; a copy of the dashboard while editing, saved as a
  // whole or thrown away.
  const [draft, setDraft] = useState<Draft | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const nextKey = useRef(0)

  const save = useMutation({
    mutationFn: (changes: Draft) =>
      replaceDashboard(dashboard.id, {
        name: changes.name,
        panels: changes.panels.map(({ panel }) => panel),
      }),
    onSuccess: async (saved) => {
      queryClient.setQueryData(dashboardQuery(saved.id).queryKey, saved)
      await queryClient.invalidateQueries({
        queryKey: dashboardsQuery.queryKey,
        exact: true, // only the list, not every dashboard under the same key
      })
      setDraft(null)
    },
  })

  const remove = useMutation({
    mutationFn: () => deleteDashboard(dashboard.id),
    onSuccess: async () => {
      queryClient.removeQueries({
        queryKey: dashboardQuery(dashboard.id).queryKey,
      })
      await queryClient.invalidateQueries({
        queryKey: dashboardsQuery.queryKey,
        exact: true, // only the list, not every dashboard under the same key
      })
      await navigate('/dashboards')
    },
  })

  const startEditing = () => {
    save.reset()
    setDraft({
      name: dashboard.name,
      panels: dashboard.panels.map((panel) => ({
        key: nextKey.current++,
        panel,
      })),
    })
  }

  const updatePanels = (change: (panels: DraftPanel[]) => DraftPanel[]) =>
    setDraft((current) =>
      current === null ? null : { ...current, panels: change(current.panels) },
    )

  const panels =
    draft?.panels ??
    dashboard.panels.map((panel, index) => ({ key: index, panel }))
  const error = save.error ?? remove.error

  return (
    <>
      <header className={styles.header}>
        {draft === null ? (
          <h1>{dashboard.name}</h1>
        ) : (
          <input
            className={styles.name}
            aria-label="Dashboard name"
            value={draft.name}
            maxLength={200}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
          />
        )}
        <div className={styles.actions}>
          {draft === null ? (
            <button type="button" onClick={startEditing}>
              Edit
            </button>
          ) : (
            <>
              <button
                type="button"
                className={styles.primary}
                disabled={draft.name.trim() === '' || save.isPending}
                onClick={() => save.mutate(draft)}
              >
                {save.isPending ? 'Saving…' : 'Save'}
              </button>
              <button type="button" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button
                type="button"
                className={styles.danger}
                onClick={() => setConfirmingDelete(true)}
              >
                Delete dashboard
              </button>
            </>
          )}
        </div>
      </header>

      {confirmingDelete && (
        <div className={styles.confirm} role="alertdialog" aria-label="Delete">
          <p>
            Delete <strong>{dashboard.name}</strong>? This cannot be undone.
          </p>
          <button
            type="button"
            className={styles.danger}
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
          >
            Delete
          </button>
          <button type="button" onClick={() => setConfirmingDelete(false)}>
            Keep it
          </button>
        </div>
      )}

      {error && (
        <StatusMessage title="Could not save changes" tone="error">
          <pre>{error.message}</pre>
        </StatusMessage>
      )}

      {panels.length === 0 ? (
        <StatusMessage title="This dashboard is empty">
          <p>
            Open a source, set up a table or chart and choose{' '}
            <strong>Add to dashboard</strong>.
          </p>
        </StatusMessage>
      ) : (
        <div className={styles.grid}>
          {panels.map(({ key, panel }, index) => (
            <DashboardPanel
              key={key}
              panel={panel}
              actions={
                draft !== null && (
                  <PanelControls
                    panel={panel}
                    number={index + 1}
                    isFirst={index === 0}
                    isLast={index === panels.length - 1}
                    onChange={(changed) =>
                      updatePanels((all) =>
                        all.map((item) =>
                          item.key === key ? { key, panel: changed } : item,
                        ),
                      )
                    }
                    onMove={(offset) =>
                      updatePanels((all) => move(all, index, index + offset))
                    }
                    onRemove={() =>
                      updatePanels((all) =>
                        all.filter((item) => item.key !== key),
                      )
                    }
                  />
                )
              }
            />
          ))}
        </div>
      )}
    </>
  )
}

function move<T>(items: T[], from: number, to: number): T[] {
  const result = [...items]
  const [item] = result.splice(from, 1)
  if (item !== undefined) result.splice(to, 0, item)
  return result
}

function NotFound() {
  return (
    <StatusMessage title="Dashboard not found" tone="error">
      <p>It may have been deleted.</p>
    </StatusMessage>
  )
}
