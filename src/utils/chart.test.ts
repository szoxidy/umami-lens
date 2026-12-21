import { describe, expect, it } from 'vitest'
import { createChartScale } from '../charts/chartMath'

describe('SVG chart scale', () => {
  it('generates integer y-axis ticks', () => {
    const scale = createChartScale([3, 17, 42, 61], 260, 120)
    expect(scale.ticks.every((tick) => Number.isInteger(tick))).toBe(true)
    expect(scale.ticks.length).toBeGreaterThanOrEqual(3)
    expect(scale.y(61)).toBeLessThan(scale.y(3))
  })
})
