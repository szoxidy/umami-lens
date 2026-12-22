import type { RangeKey } from '../types'

const numberFormatter = new Intl.NumberFormat('zh-CN')

export function formatNumber(value: number): string {
  return numberFormatter.format(Math.round(value))
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 10) / 10}%`
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remainder = total % 60
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${remainder}s`
  return `${remainder}s`
}

export function formatChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100
  return ((current - previous) / Math.abs(previous)) * 100
}

export function rangeDuration(range: RangeKey): number {
  return { '24h': 24 * 60 * 60 * 1000, '7d': 7 * 24 * 60 * 60 * 1000, '30d': 30 * 24 * 60 * 60 * 1000, '90d': 90 * 24 * 60 * 60 * 1000 }[range]
}

export function rangeUnit(range: RangeKey): 'hour' | 'day' {
  return range === '24h' ? 'hour' : 'day'
}

export function dateRange(range: RangeKey, offset = 0, now = Date.now()): { startAt: number; endAt: number } {
  const duration = rangeDuration(range)
  const bucket = range === '24h' ? 60_000 : 5 * 60_000
  const stableEnd = Math.floor(now / bucket) * bucket
  const endAt = stableEnd - offset * duration
  return { startAt: endAt - duration, endAt }
}

export function toDateLabel(timestamp: number, range: RangeKey): string {
  const date = new Date(timestamp)
  if (range === '24h') {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  }
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
}
