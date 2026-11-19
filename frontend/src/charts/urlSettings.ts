/**
 * Chart settings live in the URL (?chart=line&x=day&y=temp&group=station),
 * so a chart can be bookmarked, shared and survives a reload. Dashboards
 * store the same settings as JSON.
 */
import type { Column, Row } from '../api/client'
import {
  CHART_TYPES,
  type ChartSettings,
  type ChartType,
  defaultSettings,
  groupCandidates,
  yCandidates,
} from './chartOptions'

const KEYS = { type: 'chart', x: 'x', y: 'y', group: 'group' } as const

/** Settings as found in a URL or a saved dashboard: maybe partial or stale. */
type RawSettings = {
  type: string | null
  x: string | null
  y: string[]
  group: string | null
}

/** Reads chart settings from the URL; see `resolveSettings` for the rules. */
export function readChartSettings(
  params: URLSearchParams,
  columns: Column[],
  rows: Row[],
): ChartSettings | null {
  const raw: RawSettings = {
    type: params.get(KEYS.type),
    x: params.get(KEYS.x),
    y: params.getAll(KEYS.y),
    group: params.get(KEYS.group),
  }
  // Once the chart has been adjusted, a missing group means "no grouping";
  // before that, the default grouping applies.
  return resolveSettings(raw, params.has(KEYS.type), columns, rows)
}

/** Reads chart settings saved in a dashboard panel (untrusted JSON). */
export function readStoredChartSettings(
  stored: unknown,
  columns: Column[],
  rows: Row[],
): ChartSettings | null {
  const fields: Record<string, unknown> =
    typeof stored === 'object' && stored !== null ? { ...stored } : {}
  const text = (key: string) => {
    const value = fields[key]
    return typeof value === 'string' ? value : null
  }
  const y = fields.y
  const raw: RawSettings = {
    type: text('type'),
    x: text('x'),
    y: Array.isArray(y)
      ? y.filter((item): item is string => typeof item === 'string')
      : [],
    group: text('group'),
  }
  return resolveSettings(raw, true, columns, rows)
}

/**
 * Anything missing or invalid – such as a column that no longer exists –
 * falls back to the defaults instead of failing, since URLs and dashboards
 * outlive the data they were made for.
 */
function resolveSettings(
  raw: RawSettings,
  adjusted: boolean,
  columns: Column[],
  rows: Row[],
): ChartSettings | null {
  const defaults = defaultSettings(columns, rows)
  if (defaults === null) return null

  const names = new Set(columns.map((column) => column.name))
  const numeric = new Set(yCandidates(columns).map((column) => column.name))
  const groupable = new Set(
    groupCandidates(columns).map((column) => column.name),
  )

  const { type, x } = raw
  const y = [...new Set(raw.y)].filter((name) => numeric.has(name))
  const group = adjusted ? raw.group : defaults.group

  const settings: ChartSettings = {
    type: isChartType(type) ? type : defaults.type,
    x: x !== null && names.has(x) ? x : defaults.x,
    y: y.length > 0 ? y : defaults.y,
    group: null,
  }
  // Grouping splits a single y column; with several it is dropped.
  if (
    group !== null &&
    groupable.has(group) &&
    group !== settings.x &&
    settings.y.length === 1
  ) {
    settings.group = group
  }
  return settings
}

/** Returns `params` with the chart settings replaced; other keys are kept. */
export function writeChartSettings(
  params: URLSearchParams,
  settings: ChartSettings,
): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const key of Object.values(KEYS)) next.delete(key)
  next.set(KEYS.type, settings.type)
  next.set(KEYS.x, settings.x)
  for (const column of settings.y) next.append(KEYS.y, column)
  if (settings.group !== null) next.set(KEYS.group, settings.group)
  return next
}

function isChartType(value: string | null): value is ChartType {
  return CHART_TYPES.some((type) => type === value)
}
