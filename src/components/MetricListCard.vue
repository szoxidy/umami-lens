<script setup lang="ts">
import { computed } from 'vue'
import type { MetricFilter, MetricRow, MetricType } from '../types'
import { localizeMetric, metricLabels } from '../utils/labels'
import { formatNumber, formatPercent } from '../utils/format'
import DimensionIcon from './DimensionIcon.vue'

const props = defineProps<{ interactive: boolean; type: MetricType; rows: MetricRow[]; active?: string; title?: string; loading?: boolean }>()
defineEmits<{ select: [filter: MetricFilter] }>()
const total = computed(() => props.rows.reduce((sum, row) => sum + row.y, 0))
</script>

<template>
  <article class="list-card">
    <header class="list-card__header"><h3><DimensionIcon :type="type" :size="20" />{{ title || metricLabels[type] }}</h3><div v-if="$slots['header-tabs']" class="list-card__tabs"><slot name="header-tabs" /></div></header>
    <button :disabled="!interactive" v-for="row in rows" :key="row.x" class="metric-row" :class="{ 'metric-row--active': active === row.x }" type="button" @click="$emit('select', { type, value: row.x })">
      <span class="metric-row__fill" :style="{ width: `${row.y * 100 / (total || 1)}%` }" />
      <span class="metric-row__name">
        <DimensionIcon :type="type" :value="row.x" />
        <span translate="no" class="notranslate" :title="localizeMetric(type, row.x)">{{ localizeMetric(type, row.x) }}</span>
      </span>
      <span class="metric-row__value">{{ formatNumber(row.y) }}</span>
      <span class="metric-row__percent">{{ formatPercent((row.y / Math.max(total, 1)) * 100) }}</span>
    </button>
    <p v-if="!rows.length && loading" class="list-empty">加载中…</p>
    <p v-else-if="!rows.length" class="list-empty">暂无数据</p>
  </article>
</template>
