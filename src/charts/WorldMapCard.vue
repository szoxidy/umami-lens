<script setup lang="ts">
import { Globe2, Minus, Plus, RotateCcw } from '@lucide/vue'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { WORLD_MAP_FEATURES } from '../data/worldMap'
import { countryFocusPreset, getRegionPoint, MAP_PRESETS, projectLonLat, type MapViewportPreset } from '../data/regionCoords'
import type { MetricRow } from '../types'
import { formatNumber, formatPercent } from '../utils/format'
import { localizeMetric, regionCountry } from '../utils/labels'
import DimensionIcon from '../components/DimensionIcon.vue'

const MAP_W = 960
const MAP_H = 460
const MIN_ZOOM = 1
const MAX_ZOOM = 6

const props = defineProps<{ countries: MetricRow[]; regions: MetricRow[] }>()
const emit = defineEmits<{ select: [filter: { type: 'country' | 'region'; value: string }]; needRegion: [] }>()

const mode = ref<'country' | 'region'>('country')
const hoveredCountry = ref<string>()
const hoveredRegion = ref<string>()
const tooltip = ref<{ x: number; y: number; name: string; visitors: number; share: number; sub?: string }>()
const mapHost = ref<HTMLElement>()
const svgRef = ref<SVGSVGElement>()
const ranking = ref<HTMLElement>()

// Track exact rendered SVG box so 1:1 panning, wheel zooming, and constant-px bubbles stay locked.
const stageW = ref(720)
const stageH = ref(340)
const hostLeft = ref(0)
const hostTop = ref(0)
let resizeObserver: ResizeObserver | undefined
const regionRequested = ref(false)
const zoom = ref(1)
const cx = ref(MAP_W / 2)
const cy = ref(MAP_H / 2)
const dragging = ref(false)

onMounted(() => {
   const el = mapHost.value
  if (!el) return
  const syncSize = () => {
    const rect = el.getBoundingClientRect()
    if (rect.width > 40 && rect.height > 40) {
      stageW.value = rect.width
      stageH.value = rect.height
       hostLeft.value = rect.left
       hostTop.value = rect.top
    }
  }
  syncSize()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncSize)
   resizeObserver.observe(el)
  }
})

watch(() => props.regions.length, length => { if (length) regionRequested.value = true })
watch(zoom, value => {
  if (value >= 1.65 && !regionRequested.value) {
    regionRequested.value = true
    emit('needRegion')
  }
})

let dragStart: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null
let animFrame = 0

function viewportSize(z: number) {
  const aspect = Math.max(1.1, stageW.value / Math.max(stageH.value, 1))
  const mapAspect = MAP_W / MAP_H
  // At zoom=1, fit the entire 960x460 world cleanly with matching container aspect ratio.
  const baseH = aspect >= mapAspect ? MAP_H : MAP_W / aspect
  const baseW = baseH * aspect
  return { w: baseW / z, h: baseH / z }
}

function clampViewport(nextZoom: number, nextCx: number, nextCy: number) {
  const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom))
  const { w, h } = viewportSize(z)
  const halfW = w / 2
  const halfH = h / 2
  const minX = Math.min(MAP_W / 2, halfW - 30)
  const maxX = Math.max(MAP_W / 2, MAP_W - halfW + 30)
  const minY = Math.min(MAP_H / 2, halfH - 20)
  const maxY = Math.max(MAP_H / 2, MAP_H - halfH + 20)
  const clampedX = z <= 1.001 ? MAP_W / 2 : Math.max(minX, Math.min(maxX, nextCx))
  const clampedY = z <= 1.001 ? MAP_H / 2 : Math.max(minY, Math.min(maxY, nextCy))
  return { z, cx: clampedX, cy: clampedY }
}

function setViewport(nextZoom: number, nextCx: number, nextCy: number) {
  cancelAnimationFrame(animFrame)
  const clamped = clampViewport(nextZoom, nextCx, nextCy)
  zoom.value = clamped.z
  cx.value = clamped.cx
  cy.value = clamped.cy
}

function animateViewport(target: { zoom: number; cx: number; cy: number }, duration = 280) {
  cancelAnimationFrame(animFrame)
  const end = clampViewport(target.zoom, target.cx, target.cy)
  const start = { z: zoom.value, cx: cx.value, cy: cy.value }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    zoom.value = end.z
    cx.value = end.cx
    cy.value = end.cy
    return
  }
  const t0 = performance.now()
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration)
    const ease = 1 - Math.pow(1 - p, 3)
    zoom.value = start.z + (end.z - start.z) * ease
    cx.value = start.cx + (end.cx - start.cx) * ease
    cy.value = start.cy + (end.cy - start.cy) * ease
    if (p < 1) animFrame = requestAnimationFrame(step)
  }
  animFrame = requestAnimationFrame(step)
}

onUnmounted(() => {
  cancelAnimationFrame(animFrame)
  resizeObserver?.disconnect()
})

const viewRect = computed(() => {
  const { w, h } = viewportSize(zoom.value)
  return { x: cx.value - w / 2, y: cy.value - h / 2, w, h }
})

const viewBox = computed(() => {
  const v = viewRect.value
  return `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`
})

// Exact SVG-units per CSS pixel so dots and labels maintain crisp constant visual size at any zoom.
const svgPerPx = computed(() => viewRect.value.h / Math.max(stageH.value, 1))

const rows = computed(() => [...(mode.value === 'country' ? props.countries : props.regions)].sort((a, b) => b.y - a.y))
const total = computed(() => rows.value.reduce((sum, row) => sum + row.y, 0))
const countryTotal = computed(() => props.countries.reduce((sum, row) => sum + row.y, 0))
const regionTotal = computed(() => props.regions.reduce((sum, row) => sum + row.y, 0))
const countries = computed(() => new Map(props.countries.map(row => [row.x.toUpperCase(), row])))

const [hkX, hkY] = projectLonLat(114.17, 22.32)
const [sgX, sgY] = projectLonLat(103.82, 1.35)
const microMarkers = [{ code: 'HK', name: '中国香港', x: hkX, y: hkY }, { code: 'SG', name: '新加坡', x: sgX, y: sgY }]
const showRegionDots = computed(() => props.regions.length > 0 && (mode.value === 'region' || zoom.value >= 1.65))

const shapes = computed(() => {
  const max = Math.max(1, ...props.countries.map(row => row.y))
  const dots = showRegionDots.value
    ? []
    : microMarkers.filter(marker => countries.value.has(marker.code)).map(marker => ({
        ...marker, d: `M${marker.x - 4.5},${marker.y}a4.5,4.5 0 1,0 9,0a4.5,4.5 0 1,0 -9,0`,
      }))
  return [...WORLD_MAP_FEATURES, ...dots].map(feature => {
    const row = countries.value.get(feature.code)
    const visitors = row?.y ?? 0
    const ratio = visitors / max
    const level = [0, .15, .35, .7].filter(threshold => ratio > threshold).length
    return { ...feature, visitors, level, value: row?.x ?? feature.code }
  })
})

const regionPoints = computed(() => {
  if (!showRegionDots.value) return []
  const sorted = [...props.regions].sort((a, b) => b.y - a.y)
  const max = Math.max(1, sorted[0]?.y ?? 1)
  const scale = svgPerPx.value
  const v = viewRect.value
  const padX = v.w * 0.06
  const padY = v.h * 0.08

  const raw = sorted.flatMap(row => {
    const pt = getRegionPoint(row.x)
    if (!pt) return []
    const [x, y] = pt
    const ratio = row.y / max
    const rPx = 3.8 + Math.sqrt(ratio) * 4.2
    const r = rPx * scale
    const sx = (x - v.x) / scale
    const sy = (y - v.y) / scale
    const inView = x >= v.x - padX && x <= v.x + v.w + padX && y >= v.y - padY && y <= v.y + v.h + padY
    return [{
      key: row.x,
      value: row.x,
      label: localizeMetric('region', row.x),
      country: row.country || regionCountry(row.x),
      x,
      y,
      sx,
      sy,
      rPx,
      r,
      inView,
      visitors: row.y,
      share: (row.y * 100) / (regionTotal.value || 1),
    }]
  })

  // Dynamically place non-overlapping labels in screen-pixel space for points currently inside the panned viewport.
  const boxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
  const fontPx = 11.5
  const labelH = 14
  const allowLabels = mode.value === 'region' || zoom.value >= 2.1

  return raw.map(point => {
    let showLabel = false
    let labelX = point.x
    let labelY = point.y - (point.rPx + 5) * scale
    let anchor: 'middle' | 'start' | 'end' = 'middle'

    if (allowLabels && point.inView) {
      const labelW = Math.max(24, point.label.length * 12)
      const candidates: Array<{ cx: number; cy: number; a: 'middle' | 'start' | 'end'; bx1: number; bx2: number; by1: number; by2: number }> = [
        { cx: point.sx, cy: point.sy - point.rPx - 5, a: 'middle', bx1: point.sx - labelW / 2, bx2: point.sx + labelW / 2, by1: point.sy - point.rPx - 5 - labelH, by2: point.sy - point.rPx - 2 },
        { cx: point.sx + point.rPx + 5, cy: point.sy + 4, a: 'start', bx1: point.sx + point.rPx + 4, bx2: point.sx + point.rPx + 6 + labelW, by1: point.sy - 7, by2: point.sy + 7 },
        { cx: point.sx, cy: point.sy + point.rPx + 13, a: 'middle', bx1: point.sx - labelW / 2, bx2: point.sx + labelW / 2, by1: point.sy + point.rPx + 2, by2: point.sy + point.rPx + 15 },
        { cx: point.sx - point.rPx - 5, cy: point.sy + 4, a: 'end', bx1: point.sx - point.rPx - 6 - labelW, bx2: point.sx - point.rPx - 4, by1: point.sy - 7, by2: point.sy + 7 },
      ]

      for (const cand of candidates) {
        if (cand.bx1 < 4 || cand.bx2 > stageW.value - 4 || cand.by1 < 38 || cand.by2 > stageH.value - 6) continue
        const hitsBox = boxes.some(b => !(cand.bx2 < b.x1 - 3 || cand.bx1 > b.x2 + 3 || cand.by2 < b.y1 - 2 || cand.by1 > b.y2 + 2))
        if (hitsBox) continue
        const hitsDot = raw.some(other => {
          if (other.key === point.key || !other.inView) return false
          const nearX = Math.max(cand.bx1, Math.min(other.sx, cand.bx2))
          const nearY = Math.max(cand.by1, Math.min(other.sy, cand.by2))
          return Math.hypot(other.sx - nearX, other.sy - nearY) < other.rPx + 2
        })
        if (hitsDot) continue
        boxes.push({ x1: cand.bx1, y1: cand.by1, x2: cand.bx2, y2: cand.by2 })
        labelX = v.x + cand.cx * scale
        labelY = v.y + cand.cy * scale
        anchor = cand.a
        showLabel = true
        break
      }
    }

    return {
      ...point,
      labelX,
      labelY,
      anchor,
      fontSize: fontPx * scale,
      showLabel,
    }
  })
})

const quickPresets = computed<MapViewportPreset[]>(() => {
  const list: MapViewportPreset[] = []
  const seen = new Set<string>()
  const codes = new Set<string>([
    ...props.regions.map(r => r.country || regionCountry(r.x) || ''),
    ...props.countries.map(c => c.x.toUpperCase()),
  ])
  for (const id of ['CN', 'US', 'EU', 'JP']) {
    const preset = MAP_PRESETS[id]
    const match = id === 'EU'
      ? ['GB', 'DE', 'FR', 'NL', 'IT', 'ES', 'SE', 'CH'].some(c => codes.has(c))
      : codes.has(id)
    if (match && !seen.has(preset.id)) {
      seen.add(preset.id)
      list.push(preset)
    }
  }
  return list.slice(0, 3)
})

function isPresetActive(preset: MapViewportPreset) {
  return Math.abs(zoom.value - preset.zoom) < 0.35 && Math.hypot(cx.value - preset.cx, cy.value - preset.cy) < 18
}

function rowCode({ x: value, country }: MetricRow) {
  return mode.value === 'country' ? value.toUpperCase() : country || regionCountry(value)
}

function clearHighlight() {
  hoveredCountry.value = undefined
  hoveredRegion.value = undefined
  tooltip.value = undefined
}

function highlightFromRow(row: MetricRow) {
  if (mode.value === 'region') {
    hoveredRegion.value = row.x
    hoveredCountry.value = rowCode(row)
  } else {
    hoveredCountry.value = row.x.toUpperCase()
    hoveredRegion.value = undefined
  }
  tooltip.value = undefined
}

function placeTooltip(event: PointerEvent, data: { name: string; visitors: number; share: number; sub?: string }) {
  tooltip.value = {
    x: Math.max(6, Math.min(stageW.value - 184, event.clientX - hostLeft.value + 14)),
    y: Math.max(6, Math.min(stageH.value - 76, event.clientY - hostTop.value + 14)),
    ...data,
  }
}

function showCountry(event: PointerEvent, feature: typeof shapes.value[number]) {
  if (event.pointerType === 'touch' || dragging.value) return
  if (hoveredCountry.value !== feature.code && mode.value === 'country') {
    const list = ranking.value
    const row = list?.querySelector<HTMLElement>(`[data-country="${feature.code}"]`)
    if (list && row && (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)) {
      list.scrollTop = row.offsetTop - list.clientHeight / 2
    }
  }
  hoveredCountry.value = feature.code
  hoveredRegion.value = undefined
  placeTooltip(event, {
    name: feature.name,
    visitors: feature.visitors,
    share: (feature.visitors * 100) / (countryTotal.value || 1),
  })
}

function showRegion(event: PointerEvent, point: typeof regionPoints.value[number]) {
  if (event.pointerType === 'touch' || dragging.value) return
  hoveredRegion.value = point.key
  hoveredCountry.value = point.country
  if (mode.value === 'region') {
    const list = ranking.value
    const row = list?.querySelector<HTMLElement>(`[data-region="${CSS.escape(point.key)}"]`)
    if (list && row && (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)) {
      list.scrollTop = row.offsetTop - list.clientHeight / 2
    }
  }
  placeTooltip(event, {
    name: point.label,
    visitors: point.visitors,
    share: point.share,
    sub: point.country ? localizeMetric('country', point.country) : undefined,
  })
}

function onSvgPointerMove(event: PointerEvent) {
  if (event.pointerType === 'touch' || dragging.value) return
  const target = (event.target as Element).closest('[data-region]') as SVGElement | null
  if (target?.dataset.region) {
    const point = regionPoints.value.find(item => item.key === target.dataset.region)
    if (point) showRegion(event, point)
    return
  }
  const country = (event.target as Element).closest('[data-country]') as SVGElement | null
  if (country?.dataset.country) {
    const feature = shapes.value.find(item => item.code === country.dataset.country)
    if (feature) showCountry(event, feature)
  }
}

function onSvgClick(event: MouseEvent) {
  const target = (event.target as Element).closest('[data-region]') as SVGElement | null
  if (target?.dataset.region) {
    const point = regionPoints.value.find(item => item.key === target.dataset.region)
    if (point) onRegionClick(point)
    return
  }
  const country = (event.target as Element).closest('[data-country]') as SVGElement | null
  if (country?.dataset.country) {
    const feature = shapes.value.find(item => item.code === country.dataset.country)
    if (feature) onCountryClick(feature)
  }
}

function onSvgDblClick(event: MouseEvent) {
  const country = (event.target as Element).closest('[data-country]') as SVGElement | null
  if (country?.dataset.country) {
    const feature = shapes.value.find(item => item.code === country.dataset.country)
    if (feature) onCountryDblClick(feature)
  }
}

function onCountryClick(feature: typeof shapes.value[number]) {
  if (dragStart?.moved) return
  clearHighlight()
  emit('select', { type: 'country', value: feature.value })
}

function onCountryDblClick(feature: typeof shapes.value[number]) {
  const preset = countryFocusPreset(feature.code)
  if (preset) animateViewport(preset)
  else animateViewport({ zoom: Math.min(MAX_ZOOM, zoom.value * 1.8), cx: cx.value, cy: cy.value })
}

function onRegionClick(point: typeof regionPoints.value[number]) {
  if (dragStart?.moved) return
  clearHighlight()
  emit('select', { type: 'region', value: point.value })
}

function zoomBy(factor: number) {
  animateViewport({ zoom: zoom.value * factor, cx: cx.value, cy: cy.value }, 220)
}

function resetView() {
  animateViewport(MAP_PRESETS.WORLD, 260)
}

function focusPreset(preset: MapViewportPreset) {
  animateViewport(preset, 300)
}

function onWheel(event: WheelEvent) {
  const svg = svgRef.value
  if (!svg) return
  const rect = svg.getBoundingClientRect()
  const rx = (event.clientX - rect.left) / rect.width
  const ry = (event.clientY - rect.top) / rect.height
  const cur = viewRect.value
  const mapX = cur.x + rx * cur.w
  const mapY = cur.y + ry * cur.h
  const factor = event.deltaY < 0 ? 1.24 : 1 / 1.24
  const nextZ = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom.value * factor))
  const nextSize = viewportSize(nextZ)
  const nextCx = mapX - (rx - 0.5) * nextSize.w
  const nextCy = mapY - (ry - 0.5) * nextSize.h
  setViewport(nextZ, nextCx, nextCy)
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  if ((event.target as HTMLElement)?.closest('.map-controls')) return
  dragStart = { x: event.clientX, y: event.clientY, cx: cx.value, cy: cy.value, moved: false }
  dragging.value = false
}

function onPointerMove(event: PointerEvent) {
  if (!dragStart || !svgRef.value) return
  const dx = event.clientX - dragStart.x
  const dy = event.clientY - dragStart.y
  if (!dragStart.moved && Math.hypot(dx, dy) > 4) {
    dragStart.moved = true
    dragging.value = true
    tooltip.value = undefined
  }
  if (!dragStart.moved) return
  const scale = svgPerPx.value
  setViewport(zoom.value, dragStart.cx - dx * scale, dragStart.cy - dy * scale)
}

function onPointerUp() {
  dragging.value = false
  if (dragStart?.moved) {
    window.setTimeout(() => { dragStart = null }, 0)
  } else {
    dragStart = null
  }
}

function changeMode(next: 'country' | 'region') {
  mode.value = next
  clearHighlight()
  if (ranking.value) ranking.value.scrollTop = 0
  if (next === 'region' && !regionRequested.value) {
    regionRequested.value = true
    emit('needRegion')
  }
  if (next === 'region' && zoom.value < 1.8) {
    const topRegion = [...props.regions].sort((a, b) => b.y - a.y)[0]
    const topCountry = topRegion?.country || (topRegion ? regionCountry(topRegion.x) : undefined)
    const preset = countryFocusPreset(topCountry)
    if (preset) animateViewport(preset, 320)
  } else if (next === 'country' && zoom.value > 1.2) {
    resetView()
  }
}
</script>

<template>
  <article class="world-map-card">
    <header class="world-map-card__header">
      <h2><Globe2 :size="18" />访客地理分布</h2>
      <div class="map-switcher">
        <button type="button" :aria-pressed="mode === 'country'" @click="changeMode('country')">国家 / 地区</button>
        <button type="button" :aria-pressed="mode === 'region'" @click="changeMode('region')">省份 / 州</button>
      </div>
    </header>
    <div class="world-map-layout">
      <div ref="mapHost" class="world-map-stage" :class="{ 'world-map-stage--zoomed': zoom > 1.05, 'world-map-stage--dragging': dragging }"
        @wheel.prevent="onWheel" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp" @pointerleave="onPointerUp(); clearHighlight()">
        <div class="map-controls" role="toolbar" aria-label="地图缩放与聚焦">
          <div v-if="quickPresets.length" class="map-presets">
            <button v-for="preset in quickPresets" :key="preset.id" type="button" class="map-preset-btn"
              :class="{ active: isPresetActive(preset) }"
              @click="focusPreset(preset)">{{ preset.label }}</button>
          </div>
          <div class="map-zoom-group">
            <button type="button" class="map-zoom-btn" aria-label="放大地图" :disabled="zoom >= MAX_ZOOM - 0.05" @click="zoomBy(1.45)"><Plus :size="14" /></button>
            <span class="map-zoom-level">{{ zoom.toFixed(1) }}×</span>
            <button type="button" class="map-zoom-btn" aria-label="缩小地图" :disabled="zoom <= MIN_ZOOM + 0.05" @click="zoomBy(1 / 1.45)"><Minus :size="14" /></button>
            <button type="button" class="map-zoom-btn" aria-label="重置世界视角" :disabled="zoom <= MIN_ZOOM + 0.05" @click="resetView"><RotateCcw :size="13" /></button>
          </div>
        </div>

        <svg ref="svgRef" :viewBox="viewBox" preserveAspectRatio="xMidYMid meet" role="group" aria-label="访客世界地图"
          @pointermove="onSvgPointerMove" @pointerleave="clearHighlight" @click="onSvgClick" @dblclick="onSvgDblClick">
          <g>
            <path v-for="feature in shapes" :key="feature.code" :d="feature.d" class="map-country"
              :data-country="feature.code" :data-level="feature.level" :aria-label="feature.name"
              :class="{ 'map-country--active': hoveredCountry === feature.code }" />
          </g>
          <g v-if="regionPoints.length" class="map-regions-layer">
            <g v-for="point in regionPoints" :key="point.key" class="map-region-point" :data-region="point.key"
              :class="{ 'map-region-point--active': hoveredRegion === point.key }">
              <circle :cx="point.x" :cy="point.y" :r="point.r * 1.65" class="map-region-halo" />
              <circle :cx="point.x" :cy="point.y" :r="point.r" class="map-region-dot" />
            </g>
            <text v-for="point in regionPoints.filter(p => p.showLabel || hoveredRegion === p.key)" :key="'lbl-' + point.key"
              :x="point.labelX" :y="point.labelY" class="map-region-label"
              :class="{ 'map-region-label--active': hoveredRegion === point.key }"
              :style="{ fontSize: point.fontSize + 'px', textAnchor: point.anchor }">{{ point.label }}</text>
          </g>
        </svg>

        <div v-if="tooltip" class="map-tooltip" :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }">
          <strong>{{ tooltip.name }}<small v-if="tooltip.sub"> · {{ tooltip.sub }}</small></strong>
          <span>{{ formatNumber(tooltip.visitors) }} 访客 · {{ formatPercent(tooltip.share) }}</span>
        </div>
        <div class="map-footer">
          <div class="map-legend">
            <span><i data-level="0" />无访问</span>
            <span>少<i v-for="level in 4" :key="level" :data-level="level" />多</span>
          </div>
          <span class="map-hint">滚轮缩放 · 拖拽平移</span>
        </div>
      </div>

      <aside class="map-ranking">
        <div class="map-ranking__heading"><span>{{ mode === 'country' ? '国家或地区' : '省份 / 州' }}</span><span>访客</span><span>占比</span></div>
        <div ref="ranking" class="map-ranking__list" :key="mode">
          <button v-for="row in rows" :key="(row.country || '') + row.x" class="metric-row map-ranking__row"
            :data-country="rowCode(row)" :data-region="mode === 'region' ? row.x : undefined"
            :class="{ active: mode === 'region' ? hoveredRegion === row.x : (tooltip && hoveredCountry === rowCode(row)) }"
            type="button"
            @pointerenter="highlightFromRow(row)" @pointerleave="clearHighlight()" @focus="highlightFromRow(row)"
            @blur="clearHighlight()" @click="clearHighlight(); emit('select', { type: mode, value: row.x })">
            <span class="metric-row__fill" :style="{ width: row.y * 100 / (total || 1) + '%' }" />
            <span class="metric-row__name"><DimensionIcon :type="mode" :value="row.x" />{{ localizeMetric(mode, row.x) || '未知' }}</span>
            <strong class="metric-row__value">{{ formatNumber(row.y) }}</strong>
            <span class="metric-row__percent">{{ formatPercent(row.y * 100 / (total || 1)) }}</span>
          </button>
          <p v-if="!rows.length" class="list-empty">暂无数据</p>
        </div>
      </aside>
    </div>
  </article>
</template>
