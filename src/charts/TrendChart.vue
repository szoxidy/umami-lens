<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createChartScale, smoothPath } from './chartMath'
import type { MetricPoint, RangeKey } from '../types'
import { formatNumber, toDateLabel } from '../utils/format'

const props = withDefaults(defineProps<{
  primary: MetricPoint[]
  secondary: MetricPoint[]
  range?: RangeKey
  height?: number
  compact?: boolean
  reversed?: boolean
  comparison?: { label: string; color: string; points: MetricPoint[] }[]
}>(), { range: '30d', height: 270, compact: false })

const host = ref<HTMLElement | null>(null)
const width = ref(720)
const height = ref(props.height)
const cursor = ref<number | null>(null)
const pointerIndex = computed(() => {
  const { left, right } = chartPadding.value
  const ratio = ((cursor.value ?? left) - left) / (width.value - left - right)
  return Math.round(ratio * Math.max(0, props.primary.length - 1))
})
let observer: ResizeObserver | undefined

const values = computed(() => props.comparison
  ? props.comparison.flatMap(item => item.points.map(point => point.y))
  : [...props.primary, ...props.secondary].map(point => point.y))
const lines = computed(() => props.comparison?.map(item => ({
  ...item,
  path: smoothPath(item.points.map(({ y }, index) => ({ x: scale.value.x(index, item.points.length), y: scale.value.y(y) }))),
})))
const chartPadding = computed(() => props.compact ? { left: 5, right: 5, top: 5, bottom: 5 } : { left: Math.max(52, 12 + formatNumber(Math.max(...values.value, 0) * 2).length * 6), right: 18, top: 12, bottom: 28 })
const scale = computed(() => createChartScale(values.value, width.value, height.value, chartPadding.value))
const primaryPoints = computed(() => props.primary.map((point, index) => ({ x: scale.value.x(index, props.primary.length), y: scale.value.y(point.y) })))
const secondaryPoints = computed(() => props.secondary.map((point, index) => ({ x: scale.value.x(index, props.secondary.length), y: scale.value.y(point.y) })))
const primaryPath = computed(() => smoothPath(primaryPoints.value))
const secondaryPath = computed(() => smoothPath(secondaryPoints.value))
const primaryArea = computed(() => areaPath(primaryPoints.value, height.value, scale.value.padding.bottom))
const xTicks = computed(() => {
  if (props.compact || !props.primary.length) return []
  const count = Math.min(5, Math.floor(width.value / 70), props.primary.length)
  const indices = Array.from({ length: count }, (_, index) => Math.round((index * (props.primary.length - 1)) / Math.max(1, count - 1)))
  return indices.map((index) => ({ index, x: scale.value.x(index, props.primary.length), label: toDateLabel(props.primary[index].x, props.range) }))
})
const selected = computed(() => cursor.value === null ? null : props.primary[pointerIndex.value] ? { primary: props.primary[pointerIndex.value], secondary: props.secondary[pointerIndex.value] } : null)

function updatePointer(event: PointerEvent): void {
  const box = (event.currentTarget as SVGElement).getBoundingClientRect()
  const { left, right } = chartPadding.value
  cursor.value = Math.min(width.value - right, Math.max(left, event.clientX - box.left))
}

function clearPointer(): void {
  cursor.value = null
}

function areaPath(points: Array<{ x: number; y: number }>, height: number, padding: number): string {
  if (!points.length) return ''
  return `${smoothPath(points)} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`
}

onMounted(() => {
  if (!host.value) return
  observer = new ResizeObserver(([entry]) => {
    width.value = entry.contentRect.width
    height.value = entry.contentRect.height
  })
  observer.observe(host.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="host" class="trend-chart" :class="{ 'trend-chart--compact': compact }">
    <svg preserveAspectRatio="none" :viewBox="`0 0 ${width} ${height}`" role="img" aria-label="访客与浏览量趋势图" @pointerdown="updatePointer" @pointercancel="clearPointer" @pointermove="updatePointer" @pointerleave="clearPointer">
      <defs>
        <linearGradient id="area-primary" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="var(--chart-primary)" stop-opacity=".18" />
          <stop offset="100%" stop-color="var(--chart-primary)" stop-opacity="0" />
        </linearGradient>
      </defs>
      <g v-if="!compact" class="chart-grid">
        <line v-for="tick in scale.ticks" :key="tick" :x1="scale.padding.left" :x2="width - scale.padding.right" :y1="scale.y(tick)" :y2="scale.y(tick)" />
        <text v-for="tick in scale.ticks" :key="`label-${tick}`" :x="scale.padding.left - 9" :y="scale.y(tick) + 4" text-anchor="end">{{ formatNumber(tick) }}</text>
        <text v-for="tick in xTicks" :key="`x-label-${tick.index}`" :x="tick.x" :y="height - 7" text-anchor="middle">{{ tick.label }}</text>
      </g>
      <template v-if="lines">
        <path v-for="(line, index) in lines" :key="index" :d="line.path" :stroke="line.color" class="chart-line" />
      </template>
      <template v-else>
        <path v-if="primaryArea" :d="primaryArea" fill="url(#area-primary)" class="chart-area" />
        <path :d="primaryPath" class="chart-line chart-line--primary" />
        <path :d="secondaryPath" class="chart-line chart-line--secondary" />
      </template>
      <g v-if="selected && !compact" class="chart-focus">
        <line :x1="cursor ?? 0" :x2="cursor ?? 0" y1="10" :y2="height - scale.padding.bottom" />
        <template v-if="!lines">
          <circle :cx="scale.x(pointerIndex, primary.length)" :cy="scale.y(selected.primary.y)" r="4" class="focus-dot focus-dot--primary" />
          <circle v-if="selected.secondary" :cx="scale.x(pointerIndex, primary.length)" :cy="scale.y(selected.secondary.y)" r="4" class="focus-dot focus-dot--secondary" />
        </template>
      </g>
    </svg>
    <div v-if="selected && !compact" class="chart-tooltip" :style="{ left: Math.max(86, Math.min(width - 86, cursor ?? 0)) + 'px' }">
      <strong>{{ toDateLabel(selected.primary.x, range) }}</strong>
      <template v-if="lines">
        <span v-for="(line, index) in lines" :key="index" class="notranslate" translate="no">
          <i class="legend-dot" :style="{ background: line.color }" />{{ line.label }} {{ formatNumber(line.points[pointerIndex].y) }}
        </span>
      </template>
      <template v-else>
        <span><i class="legend-dot legend-dot--primary" />{{ reversed ? '访客' : '浏览量' }} {{ formatNumber(selected.primary.y) }}</span>
        <span v-if="selected.secondary"><i class="legend-dot legend-dot--secondary" />{{ reversed ? '浏览量' : '访客' }} {{ formatNumber(selected.secondary.y) }}</span>
      </template>
    </div>
  </div>
</template>
