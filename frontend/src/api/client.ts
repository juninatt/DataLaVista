import createClient from 'openapi-fetch'

import type { components, paths } from './schema'

export type SourceSummary = components['schemas']['SourceSummary']
export type DatasetResponse = components['schemas']['DatasetResponse']
export type Column = components['schemas']['Column']
export type ColumnType = components['schemas']['ColumnType']
export type Value = components['schemas']['Value']
export type Row = DatasetResponse['rows'][number]
export type DashboardSummary = components['schemas']['DashboardSummary']
export type Dashboard = components['schemas']['Dashboard']
export type DashboardInput = components['schemas']['DashboardInput']
// Panels as returned (all fields present) and as sent (defaults optional).
export type Panel = components['schemas']['Panel-Output']
export type PanelInput = components['schemas']['Panel-Input']

/** An unsuccessful API response, with the backend's explanation. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const api = createClient<paths>({
  // Absolute, so requests also work outside the browser (in tests).
  baseUrl: window.location.origin,
  // Looked up on every call rather than captured once, so test tools that
  // replace fetch (MSW) see the requests.
  fetch: (request) => globalThis.fetch(request),
})

export async function fetchSources(): Promise<SourceSummary[]> {
  const { data, error, response } = await api.GET('/api/sources')
  if (data === undefined) throw toApiError(response, error)
  return data
}

export async function fetchDataset(sourceId: string): Promise<DatasetResponse> {
  const { data, error, response } = await api.GET('/api/datasets/{source_id}', {
    params: { path: { source_id: sourceId } },
  })
  if (data === undefined) throw toApiError(response, error)
  return data
}

export async function fetchDashboards(): Promise<DashboardSummary[]> {
  const { data, error, response } = await api.GET('/api/dashboards')
  if (data === undefined) throw toApiError(response, error)
  return data
}

export async function fetchDashboard(id: number): Promise<Dashboard> {
  const { data, error, response } = await api.GET(
    '/api/dashboards/{dashboard_id}',
    {
      params: { path: { dashboard_id: id } },
    },
  )
  if (data === undefined) throw toApiError(response, error)
  return data
}

export async function createDashboard(
  input: DashboardInput,
): Promise<Dashboard> {
  const { data, error, response } = await api.POST('/api/dashboards', {
    body: input,
  })
  if (data === undefined) throw toApiError(response, error)
  return data
}

export async function replaceDashboard(
  id: number,
  input: DashboardInput,
): Promise<Dashboard> {
  const { data, error, response } = await api.PUT(
    '/api/dashboards/{dashboard_id}',
    {
      params: { path: { dashboard_id: id } },
      body: input,
    },
  )
  if (data === undefined) throw toApiError(response, error)
  return data
}

export async function deleteDashboard(id: number): Promise<void> {
  const { error, response } = await api.DELETE(
    '/api/dashboards/{dashboard_id}',
    {
      params: { path: { dashboard_id: id } },
    },
  )
  if (!response.ok) throw toApiError(response, error)
}

function toApiError(response: Response, error: unknown): ApiError {
  return new ApiError(response.status, describe(error) ?? response.statusText)
}

// FastAPI errors look like {"detail": "..."}, or {"detail": [{"msg": ...}]}
// for invalid request parameters.
function describe(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('detail' in error)) {
    return undefined
  }
  const { detail } = error
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((issue: unknown) =>
        typeof issue === 'object' && issue !== null && 'msg' in issue
          ? String(issue.msg)
          : String(issue),
      )
      .join('; ')
  }
  return undefined
}
