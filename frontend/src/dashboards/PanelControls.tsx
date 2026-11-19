import { useQuery } from '@tanstack/react-query'

import type { Panel } from '../api/client'
import { sourcesQuery } from '../api/queries'
import styles from './PanelControls.module.css'

type Props = {
  panel: Panel
  /** Position on the dashboard, used to label the controls. */
  number: number
  isFirst: boolean
  isLast: boolean
  onChange: (panel: Panel) => void
  onMove: (offset: -1 | 1) => void
  onRemove: () => void
}

/** Title, width, order and removal of one panel while editing. */
export function PanelControls({
  panel,
  number,
  isFirst,
  isLast,
  onChange,
  onMove,
  onRemove,
}: Props) {
  // An empty title falls back to the source name; show which one.
  const { data: sources } = useQuery(sourcesQuery)
  const sourceName =
    sources?.find((source) => source.id === panel.source_id)?.name ??
    panel.source_id

  return (
    <div className={styles.controls}>
      <input
        aria-label={`Title of panel ${number}`}
        placeholder={sourceName}
        value={panel.title ?? ''}
        maxLength={200}
        onChange={(event) =>
          onChange({ ...panel, title: event.target.value || null })
        }
      />
      <select
        aria-label={`Width of panel ${number}`}
        value={panel.width}
        onChange={(event) =>
          onChange({ ...panel, width: event.target.value as Panel['width'] })
        }
      >
        <option value="half">Half</option>
        <option value="full">Full</option>
      </select>
      <button
        type="button"
        aria-label={`Move panel ${number} up`}
        disabled={isFirst}
        onClick={() => onMove(-1)}
      >
        ↑
      </button>
      <button
        type="button"
        aria-label={`Move panel ${number} down`}
        disabled={isLast}
        onClick={() => onMove(1)}
      >
        ↓
      </button>
      <button
        type="button"
        aria-label={`Remove panel ${number}`}
        className={styles.remove}
        onClick={onRemove}
      >
        Remove
      </button>
    </div>
  )
}
