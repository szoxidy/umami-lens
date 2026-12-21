<script setup lang="ts">
import { computed } from 'vue'
import { createChartScale, smoothPath } from '../charts/chartMath'
import type { MetricPoint } from '../types'

const props = defineProps<{ points: MetricPoint[]; color?: string }>()
const scale = computed(() => createChartScale(props.points.map((point) => point.y), 160, 42, 3))
const path = computed(() => smoothPath(props.points.map((point, index) => ({ x: scale.value.x(index, props.points.length), y: scale.value.y(point.y) }))))
</script>

<template>
  <svg class="sparkline" viewBox="0 0 160 42" preserveAspectRatio="none" aria-hidden="true">
    <path :d="path" :style="{ stroke: color || 'var(--accent)' }" />
  </svg>
</template>
