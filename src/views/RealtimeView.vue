<script setup lang="ts">
import { Activity, Pause, Play, RefreshCw } from '@lucide/vue'
import { computed, ref } from 'vue'
import AnimatedValue from '../components/AnimatedValue.vue'
import DimensionIcon from '../components/DimensionIcon.vue'
import TrendChart from '../charts/TrendChart.vue'
import type { RealtimeSnapshot, Website } from '../types'
import { localizeMetric } from '../utils/labels'
import { formatNumber } from '../utils/format'

const props = defineProps<{ websites: Website[]; selected: Website; snapshot: RealtimeSnapshot; realtimeLoading: boolean; autoRefresh: boolean }>()
const emit = defineEmits<{ selectSite: [site: Website]; toggleAuto: []; refresh: [] }>()
const activeTab = ref<'visitors' | 'views'>('visitors')
const chartPrimary = computed(() => activeTab.value === 'visitors' ? props.snapshot.series.visitors : props.snapshot.series.views)
const chartSecondary = computed(() => activeTab.value === 'visitors' ? props.snapshot.series.views : props.snapshot.series.visitors)
</script>

<template>
  <section class="view-stack">
    <header class="page-heading"><div><h1>实时动态</h1><p>近 30 分钟 · <span translate="no" class="notranslate">{{ selected.name }}</span></p></div><div class="page-heading__actions"><select class="site-select" :value="selected.id" @change="emit('selectSite', websites.find((site) => site.id === ($event.target as HTMLSelectElement).value) || selected)"><option v-for="site in websites" :key="site.id" :value="site.id" translate="no" class="notranslate">{{ site.name }}</option></select><button class="button button--secondary button--icon" type="button" :class="{ 'button--live': autoRefresh }" @click="emit('toggleAuto')"><Pause v-if="autoRefresh" :size="15" /><Play v-else :size="15" />{{ autoRefresh ? '自动刷新中' : '开启 10 秒刷新' }}</button><button class="icon-button" type="button" aria-label="刷新实时数据" :disabled="realtimeLoading" @click="emit('refresh')"><RefreshCw :size="17" :class="{ spin: realtimeLoading }" /></button></div></header>
    <div class="realtime-kpis"><article class="realtime-kpi"><span>当前访客</span><strong><AnimatedValue :value="snapshot.active" /></strong><small>活跃访客</small></article><article class="realtime-kpi"><span>最近 30 分钟</span><strong><AnimatedValue :value="snapshot.totals.views" /></strong><small>页面浏览</small></article><article class="realtime-kpi realtime-kpi--pulse"><Activity :size="19" /><div><strong>{{ autoRefresh ? "自动刷新" : "手动刷新" }}</strong><small>{{ autoRefresh ? "每 10 秒更新" : "自动刷新已关闭" }}</small></div></article></div>
    <article class="chart-card"><header class="card-heading"><div><span class="eyebrow">实时趋势</span><h2>分钟级活动</h2></div><div class="segmented-control"><button :class="{ active: activeTab === 'visitors' }" type="button" @click="activeTab = 'visitors'">访客</button><button :class="{ active: activeTab === 'views' }" type="button" @click="activeTab = 'views'">浏览量</button></div></header><TrendChart :primary="chartPrimary" :secondary="chartSecondary" range="24h" :reversed="activeTab === 'visitors'" :height="230" /></article>
    <div class="realtime-grid">
      <article class="activity-card">
        <header class="card-heading"><h2>访问与事件</h2></header>
        <div v-for="(item, index) in snapshot.activity.slice(0, 20)" :key="index" class="activity-row">
          <DimensionIcon :type="item.type" :value="item.value" />
          <span translate="no" class="notranslate">{{ localizeMetric(item.type, item.value) }}</span>
          <strong>{{ new Date(item.time).toLocaleTimeString('zh-CN', { hour12: false }) }}</strong>
        </div>
        <template v-if="!snapshot.activity.length">
          <div v-for="row in snapshot.events" :key="row.x" class="activity-row">
            <DimensionIcon type="event" :value="row.x" />
            <span translate="no" class="notranslate">{{ localizeMetric('event', row.x) }}</span>
            <strong>{{ formatNumber(row.y) }}</strong>
          </div>
          <p v-if="!snapshot.events.length" class="list-empty">暂无记录</p>
        </template>
      </article>
      <article v-for="group in [
        { title: '访问页面', type: 'path', rows: snapshot.urls },
        { title: '国家与地区', type: 'country', rows: snapshot.countries },
      ] as const" :key="group.type" class="activity-card">
        <header class="card-heading"><h2>{{ group.title }}</h2></header>
        <div v-for="row in group.rows" :key="row.x" class="activity-row">
          <DimensionIcon :type="group.type" :value="row.x" />
          <span translate="no" class="notranslate">{{ localizeMetric(group.type, row.x) }}</span>
          <strong>{{ formatNumber(row.y) }}</strong>
        </div>
      </article>
    </div>
  </section>
</template>
