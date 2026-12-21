export type ChartScale = {
  min: number
  max: number
  ticks: number[]
  padding: {
    left: number
    right: number
    top: number
    bottom: number
  }
  x: (index: number, count: number) => number
  y: (value: number) => number
}

export function createChartScale(values: number[], width: number, height: number, padding: number | ChartScale['padding'] = 10): ChartScale {
  const source = values.length ? values : [0]
  const rawMin = Math.min(...source)
  const rawMax = Math.max(...source)
  const span = Math.max(1, rawMax - rawMin)
  const step = tickStep(span * 1.24)
  const min = Math.max(0, Math.floor((rawMin - span * 0.12) / step) * step)
  const max = Math.ceil((rawMax + span * 0.12) / step) * step
  const inset = typeof padding === 'number' ? { left: padding, right: padding, top: padding, bottom: padding } : padding
  const ticks: number[] = []
  for (let value = min; value <= max; value += step) ticks.push(Math.round(value))
  return {
    min,
    max,
    ticks,
    padding: inset,
    x: (index, count) => inset.left + (index / Math.max(1, count - 1)) * (width - inset.left - inset.right),
    y: (value) => height - inset.bottom - ((value - min) / Math.max(1, max - min)) * (height - inset.top - inset.bottom),
  }
}

function tickStep(span: number): number {
  const rough = span / 4
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, rough)))
  const normalized = rough / magnitude
  if (normalized <= 1) return magnitude
  if (normalized <= 2) return 2 * magnitude
  if (normalized <= 5) return 5 * magnitude
  return 10 * magnitude
}

export function smoothPath(points: Array<{ x: number; y: number }>): string {
  if (!points.length) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  return points.reduce((path, point, index, list) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = list[index - 1]
    const controlX = (previous.x + point.x) / 2
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`
  }, '')
}
