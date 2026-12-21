<script setup lang="ts">
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, RefreshCw } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import TrendChart from '../charts/TrendChart.vue'
import AnimatedValue from '../components/AnimatedValue.vue'
import MetricCard from '../components/MetricCard.vue'
import SparklineChart from '../components/SparklineChart.vue'
import SiteAvatar from '../components/SiteAvatar.vue'
import type { MetricPoint, RangeKey, SiteSnapshot, Website } from '../types'
import { formatChange } from '../utils/format'

const props = defineProps<{ websites: Website[]; snapshots: Record<string, SiteSnapshot>; range: RangeKey; rangeLabel: string; loading: boolean; refreshAt: string; offset: number; demo?: boolean }>()
const emit = defineEmits<{ range: [value: RangeKey]; shift: [direction: number]; refresh: []; openSite: [site: Website] }>()
const snapshots = computed(() => props.websites.map((site) => props.snapshots[site.id]).filter(Boolean))
const aggregate = computed(() => snapshots.value.reduce((total, item) => ({
  pageviews: total.pageviews + item.stats.pageviews,
  visitors: total.visitors + item.stats.visitors,
  visits: total.visits + item.stats.visits,
  bounces: total.bounces + item.stats.bounces,
  totaltime: total.totaltime + item.stats.totaltime,
  previousPageviews: total.previousPageviews + Number(item.stats.comparison.pageviews || 0),
  previousVisitors: total.previousVisitors + Number(item.stats.comparison.visitors || 0),
  previousVisits: total.previousVisits + Number(item.stats.comparison.visits || 0),
  previousBounces: total.previousBounces + Number(item.stats.comparison.bounces || 0),
  previousTotaltime: total.previousTotaltime + Number(item.stats.comparison.totaltime || 0),
}), { pageviews: 0, visitors: 0, visits: 0, bounces: 0, totaltime: 0, previousPageviews: 0, previousVisitors: 0, previousVisits: 0, previousBounces: 0, previousTotaltime: 0 }))
const compare = ref(false)
const timestamps = computed(() => {
  const times = snapshots.value.flatMap(({ series }) => [...series.views, ...series.visitors].map(point => point.x))
  return [...new Set(times)].sort((a, b) => a - b)
})

function align(points: MetricPoint[]) {
  const counts = new Map<number, number>()
  for (const { x, y } of points) counts.set(x, (counts.get(x) ?? 0) + y)
  return timestamps.value.map(x => ({ x, y: counts.get(x) ?? 0 }))
}

const views = computed(() => align(snapshots.value.flatMap(item => item.series.views)))
const visitors = computed(() => align(snapshots.value.flatMap(item => item.series.visitors)))
const siteSeries = computed(() => snapshots.value.map((item, index) => ({
  label: item.website.name,
  color: siteColors[index % siteColors.length],
  points: align(item.series.visitors),
})))
const bounceRate = computed(() => aggregate.value.visits ? (aggregate.value.bounces / aggregate.value.visits) * 100 : 0)
const previousBounceRate = computed(() => aggregate.value.previousVisits ? (aggregate.value.previousBounces / aggregate.value.previousVisits) * 100 : 0)
const averageDuration = computed(() => aggregate.value.visits ? aggregate.value.totaltime / aggregate.value.visits : 0)
const previousAverageDuration = computed(() => aggregate.value.previousVisits ? aggregate.value.previousTotaltime / aggregate.value.previousVisits : 0)
const siteColors = ['#3478f6', '#7c5cff', '#de6b48', '#2d9d78', '#c98b2e', '#c05b87']
</script>

<template>
  <section class="view-stack">
    <header class="page-heading"><div><h1>全站总览</h1><p>{{ rangeLabel }} · 最后更新 {{ refreshAt }}</p></div><div class="page-heading__actions"><div class="range-switcher"><button v-for="item in (['24h', '7d', '30d', '90d'] as RangeKey[])" :key="item" :class="{ 'range-switcher__active': range === item }" type="button" @click="emit('range', item)">{{ item === '24h' ? '24 小时' : item === '7d' ? '7 天' : item === '30d' ? '30 天' : '90 天' }}</button></div><div class="period-actions"><button class="icon-button" aria-label="上一个周期" type="button" @click="emit('shift', 1)"><ArrowLeft :size="17" /></button><button class="icon-button" :disabled="!offset" aria-label="下一个周期" type="button" @click="emit('shift', -1)"><ArrowRight :size="17" /></button><button class="button button--secondary button--icon" type="button" :disabled="loading" @click="emit('refresh')"><RefreshCw :size="16" :class="{ 'spin': loading }" />刷新</button></div></div></header>
    <div class="metric-grid metric-grid--five"><MetricCard label="访客" :value="aggregate.visitors" :previous="aggregate.previousVisitors" icon="visitors" /><MetricCard label="访问次数" :value="aggregate.visits" :previous="aggregate.previousVisits" icon="visits" /><MetricCard label="浏览量" :value="aggregate.pageviews" :previous="aggregate.previousPageviews" icon="pageviews" /><MetricCard label="跳出率" :value="bounceRate" :previous="previousBounceRate" percentage icon="bounce" /><MetricCard label="平均访问时长" :value="averageDuration" :previous="previousAverageDuration" :duration="true" icon="duration" /></div>
    <article class="chart-card">
      <header class="card-heading chart-heading">
        <h2>{{ compare ? '访客趋势' : '流量趋势' }}</h2>
        <div class="segmented-control">
          <button :class="{ active: !compare }" :aria-pressed="!compare" @click="compare = false">全站聚合</button>
          <button :class="{ active: compare }" :aria-pressed="compare" @click="compare = true">按站点对比</button>
        </div>
      </header>
      <div v-if="compare" class="chart-legend chart-legend--sites">
        <span v-for="(item, index) in siteSeries" :key="index" class="notranslate" translate="no">
          <i class="legend-dot" :style="{ background: item.color }" />{{ item.label }}
        </span>
      </div>
      <div v-else class="chart-legend chart-legend--sites">
        <span><i class="legend-dot legend-dot--primary" />浏览量</span>
        <span><i class="legend-dot legend-dot--secondary" />访客</span>
      </div>
      <TrendChart :primary="views" :secondary="visitors" :range="range" :comparison="compare ? siteSeries : undefined" />
    </article>
    <div class="section-heading"><h2>全部站点</h2><span class="section-heading__meta">{{ websites.length }} 个站点</span></div>
    <div class="site-grid"><button v-for="(snapshot, index) in snapshots" :key="snapshot.website.id" class="site-card" type="button" @click="emit('openSite', snapshot.website)"><header class="site-card__header"><div class="site-card__identity"><SiteAvatar :name="snapshot.website.name" :domain="snapshot.website.domain" :size="32" :demo="demo" /><span><h3 translate="no" class="notranslate">{{ snapshot.website.name }}</h3><small translate="no" class="notranslate">{{ snapshot.website.domain }}</small></span></div><span class="online-pill" :class="{ 'online-pill--empty': snapshot.active === 0 }">{{ snapshot.active > 0 ? `当前 ${snapshot.active} 位访客` : '当前无访客' }}</span></header><div class="site-card__stats"><div><small>访客</small><strong><AnimatedValue :value="snapshot.stats.visitors" /></strong></div><div><small>访问次数</small><strong><AnimatedValue :value="snapshot.stats.visits" /></strong></div><div><small>浏览量</small><strong><AnimatedValue :value="snapshot.stats.pageviews" /></strong></div><div><small>跳出率</small><strong><AnimatedValue :value="(snapshot.stats.bounces / Math.max(snapshot.stats.visits, 1)) * 100" mode="percent" /></strong></div><div><small>平均时长</small><strong><AnimatedValue :value="snapshot.stats.totaltime / Math.max(snapshot.stats.visits, 1)" mode="duration" /></strong></div></div><div class="site-card__footer"><SparklineChart :points="snapshot.series.views" :color="siteColors[index % siteColors.length]" /><span :class="formatChange(snapshot.stats.visitors, Number(snapshot.stats.comparison.visitors || 0)) >= 0 ? 'trend-up' : 'trend-down'"><ArrowUpRight v-if="formatChange(snapshot.stats.visitors, Number(snapshot.stats.comparison.visitors || 0)) >= 0" :size="14" /><ArrowDownRight v-else :size="14" /><AnimatedValue :value="Math.abs(formatChange(snapshot.stats.visitors, Number(snapshot.stats.comparison.visitors || 0)))" mode="percent" /></span></div></button></div>
  </section>
</template>
