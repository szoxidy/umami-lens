import { describe, expect, it } from 'vitest'
import { dateRange, formatDuration, rangeDuration, rangeUnit } from './format'

describe('format utilities', () => {
  it('formats durations without clipping units', () => {
    expect(formatDuration(90)).toBe('1m 30s')
    expect(formatDuration(223)).toBe('3m 43s')
    expect(formatDuration(3720)).toBe('1h 2m')
  })

  it('creates adjacent date ranges for each unit', () => {
    const now = Date.UTC(2026, 0, 8, 12, 34, 59, 999)
    const current = dateRange('7d', 0, now)
    const previous = dateRange('7d', 1, now)
    expect(current.endAt - current.startAt).toBe(7 * 24 * 60 * 60 * 1000)
    expect(previous.endAt).toBe(current.startAt)
    expect(rangeUnit('24h')).toBe('hour')
    expect(rangeUnit('30d')).toBe('day')
  })

  it('aligns the current end to a stable bucket while preserving adjacent periods', () => {
    const now = Date.UTC(2026, 0, 8, 12, 34, 59, 999)
    expect(dateRange('24h', 0, now).endAt).toBe(Date.UTC(2026, 0, 8, 12, 34))
    expect(dateRange('30d', 0, now).endAt).toBe(Date.UTC(2026, 0, 8, 12, 30))
    const current = dateRange('30d', 0, now)
    const previous = dateRange('30d', 1, now)
    expect(current.endAt - current.startAt).toBe(rangeDuration('30d'))
    expect(previous.endAt).toBe(current.startAt)
    expect(dateRange('30d', 1, now)).toEqual(dateRange('30d', 1, now - 1))
  })
})
