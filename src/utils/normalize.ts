import type { ApiResponse, MetricRow, RealtimeSnapshot, SiteStats, Website } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function normalizeList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (isRecord(payload) && Array.isArray(payload.data)) return payload.data as T[]
  return []
}

export function normalizeWebsites(payload: unknown): Website[] {
  return normalizeList<Website>(payload).filter((website) => {
    return isRecord(website) && typeof website.id === 'string' && typeof website.name === 'string' && typeof website.domain === 'string'
  })
}

export function normalizeStats(payload: unknown): SiteStats {
  const source = isRecord(payload) ? payload : {}
  const comparison = isRecord(source.comparison) ? source.comparison : {}
  return {
    pageviews: toNumber(source.pageviews),
    visitors: toNumber(source.visitors),
    visits: toNumber(source.visits),
    bounces: toNumber(source.bounces),
    totaltime: toNumber(source.totaltime),
    comparison: {
      pageviews: toOptionalNumber(comparison.pageviews),
      visitors: toOptionalNumber(comparison.visitors),
      visits: toOptionalNumber(comparison.visits),
      bounces: toOptionalNumber(comparison.bounces),
      totaltime: toOptionalNumber(comparison.totaltime),
    },
  }
}

export function normalizePoints(payload: unknown): Array<{ x: number; y: number }> {
  return normalizeList<unknown>(payload).flatMap(point => {
    if (!isRecord(point)) return []
    const [time, count] = Array.isArray(point) ? point : [point.x, point.y]
    const x = typeof time === 'string' && !Number.isFinite(Number(time)) ? Date.parse(time) : Number(time)
    const y = Number(count)
    return time != null && count != null && Number.isFinite(x) && Number.isFinite(y) ? [{ x, y }] : []
  })
}

export function normalizeMetricRows(payload: unknown): MetricRow[] {
  return normalizeList<unknown>(payload).flatMap((value) => {
    if (!isRecord(value) || typeof value.x !== 'string' || (typeof value.y !== 'number' && typeof value.y !== 'string') || value.y === '') return []
    const y = Number(value.y)
    if (!Number.isFinite(y)) return []
    const row: MetricRow = { x: value.x, y }
    if (typeof value.country === 'string') row.country = value.country.toUpperCase()
    return [row]
  })
}

export function normalizeEnvelope<T>(payload: unknown): T | null {
  if (isRecord(payload) && 'data' in payload) return payload as ApiResponse<T> as T
  return payload as T ?? null
}

function toNumber(value: unknown): number {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function toOptionalNumber(value: unknown): number | undefined {
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

export function normalizeRealtimeCounts(payload: unknown): MetricRow[] {
  if (!isRecord(payload) || Array.isArray(payload) || Array.isArray(payload.data)) return normalizeMetricRows(payload)
  const rows = Object.entries(payload).map(([x, y]) => ({ x, y }))
  return normalizeMetricRows(rows).sort((a, b) => b.y - a.y)
}

export function normalizeActivity(payload: unknown): RealtimeSnapshot['activity'] {
  const activity: RealtimeSnapshot['activity'] = []
  for (const item of normalizeList<unknown>(payload)) {
    if (!isRecord(item) || item.__type === 'session') continue
    const type = item.eventName ? 'event' : 'path'
    const value = item.eventName || item.urlPath
    const time = typeof item.createdAt === 'number' ? item.createdAt : Date.parse(String(item.createdAt))
    if (typeof value === 'string' && Number.isFinite(time)) activity.push({ type, value, time })
  }
  return activity
}
