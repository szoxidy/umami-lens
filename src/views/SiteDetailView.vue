<script setup lang="ts">
import { ArrowLeft, Filter, X } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import TrendChart from '../charts/TrendChart.vue'
import WorldMapCard from '../charts/WorldMapCard.vue'
import MetricCard from '../components/MetricCard.vue'
import MetricListCard from '../components/MetricListCard.vue'
import SiteAvatar from '../components/SiteAvatar.vue'
import type { MetricFilter, MetricType, RangeKey, SiteSnapshot, Website } from '../types'
import { localizeMetric, metricLabels } from '../utils/labels'

const props = defineProps<{ site: Website; snapshot: SiteSnapshot; range: RangeKey; rangeLabel: string; demo: boolean }>()
const emit = defineEmits<{ back: []; filters: [filters: MetricFilter[]] }>()
const filters = ref<MetricFilter[]>([])
const groups = [
  { title: '页面', tabs: ['path', 'entry', 'exit'] },
  { title: '来源', tabs: ['referrer', 'channel'] },
  { title: '设备与环境', tabs: ['browser', 'os', 'device'] },
  { title: '行为事件', tabs: ['event'] },
] as const
const selected = ref<MetricType[]>(groups.map(group => group.tabs[0]))
const averageDuration = computed(() => props.snapshot.stats.totaltime / Math.max(props.snapshot.stats.visits, 1))

watch(() => props.site.id, () => {
  filters.value = []
})

function setFilters(next: MetricFilter[]) {
  filters.value = next
  emit('filters', next)
}

function selectFilter(filter: MetricFilter) {
  const pageTypes = ['path', 'entry', 'exit']
  const other = filters.value.filter(item => pageTypes.includes(filter.type)
    ? !pageTypes.includes(item.type)
    : item.type !== filter.type)
  const active = filters.value.some(item => item.type === filter.type && item.value === filter.value)
  setFilters(active ? other : [...other, filter])
}
</script>

<template>
  <section class="view-stack">
    <Transition name="site-swap" mode="out-in">
      <header :key="site.id" class="page-heading page-heading--site">
        <div class="page-heading__site-title">
          <button class="icon-button" aria-label="返回总览" type="button" @click="emit('back')"><ArrowLeft :size="18" /></button>
          <SiteAvatar :name="site.name" :domain="site.domain" :size="36" :demo="demo" />
          <div>
            <h1 translate="no" class="notranslate">{{ site.name }}</h1>
            <p><span translate="no" class="notranslate">{{ site.domain }}</span> · {{ rangeLabel }}</p>
          </div>
        </div>
        <span class="online-pill online-pill--large" :class="{ 'online-pill--empty': !snapshot.active }">
          {{ snapshot.active ? `当前 ${snapshot.active} 位访客` : '当前无访客' }}
        </span>
      </header>
    </Transition>
    <div v-if="filters.length" class="filter-bar">
      <Filter :size="16" />
      <button v-for="filter in filters" :key="filter.type" class="filter-chip" type="button" @click="selectFilter(filter)">
        {{ metricLabels[filter.type] }} · <span class="notranslate" translate="no">{{ localizeMetric(filter.type, filter.value) }}</span>
        <X :size="13" />
      </button>
      <button class="filter-clear" type="button" @click="setFilters([])">清除全部</button>
    </div>
    <div class="metric-grid metric-grid--five">
      <MetricCard label="访客" :value="snapshot.stats.visitors" :previous="snapshot.stats.comparison.visitors" icon="visitors" />
      <MetricCard label="访问次数" :value="snapshot.stats.visits" :previous="snapshot.stats.comparison.visits" icon="visits" />
      <MetricCard label="浏览量" :value="snapshot.stats.pageviews" :previous="snapshot.stats.comparison.pageviews" icon="pageviews" />
      <MetricCard label="跳出率" :value="(snapshot.stats.bounces / Math.max(snapshot.stats.visits, 1)) * 100" :previous="snapshot.stats.comparison.visits ? (Number(snapshot.stats.comparison.bounces || 0) / Number(snapshot.stats.comparison.visits)) * 100 : undefined" percentage icon="bounce" />
      <MetricCard label="平均访问时长" :value="averageDuration" :previous="snapshot.stats.comparison.visits ? Number(snapshot.stats.comparison.totaltime || 0) / Number(snapshot.stats.comparison.visits) : undefined" :duration="true" icon="duration" />
    </div>
    <Transition name="site-swap" mode="out-in">
      <div :key="site.id" class="site-detail-body">
        <article class="chart-card">
          <header class="card-heading">
            <h2>流量趋势</h2>
            <div class="chart-legend"><span><i class="legend-dot legend-dot--primary" />浏览量</span><span><i class="legend-dot legend-dot--secondary" />访客</span></div>
          </header>
          <TrendChart :primary="snapshot.series.views" :secondary="snapshot.series.visitors" :range="range" />
        </article>
        <div class="section-heading"><h2>访问明细</h2></div>
        <WorldMapCard :countries="snapshot.metrics.country" :regions="snapshot.metrics.region" @select="selectFilter" />
        <div class="detail-grid">
          <MetricListCard v-for="(group, index) in groups" :key="group.title"
            :type="selected[index]" :title="group.title" :rows="snapshot.metrics[selected[index]]"
            :active="filters.find(filter => filter.type === selected[index])?.value"
            :interactive="demo || selected[index] !== 'channel'" @select="selectFilter">
            <template v-if="group.tabs.length > 1" #header-tabs>
              <button v-for="tab in group.tabs" :key="tab" :aria-pressed="selected[index] === tab"
                type="button" @click="selected[index] = tab">{{ metricLabels[tab] }}</button>
            </template>
          </MetricListCard>
        </div>
      </div>
    </Transition>
  </section>
</template>
