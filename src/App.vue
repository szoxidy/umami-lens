<script setup lang="ts">
import { Menu, Moon, Sun } from '@lucide/vue'
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import AppShell from './components/AppShell.vue'
import BrandMark from './components/BrandMark.vue'
import LoginView from './views/LoginView.vue'
import OverviewView from './views/OverviewView.vue'
import { ApiClient, cacheTtl, detailMetricTypes, isAbortError } from './api/client'
import { metricTypes } from './types'
import type { MetricFilter, MetricType, Page, RangeKey, RealtimeSnapshot, SiteSnapshot, Theme, Website } from './types'
import { dateRange, rangeUnit } from './utils/format'

const RealtimeView = defineAsyncComponent(() => import('./views/RealtimeView.vue'))
const SettingsView = defineAsyncComponent(() => import('./views/SettingsView.vue'))
const SiteDetailView = defineAsyncComponent(() => import('./views/SiteDetailView.vue'))

const api = new ApiClient()
const demoParam = new URLSearchParams(window.location.search).get('demo')
const defaultDemo = import.meta.env.VITE_DEFAULT_DEMO === 'true'
const isDemo = demoParam === '1' || (defaultDemo && demoParam !== '0')
const demoModulePromise = isDemo ? import('./demo/data') : undefined
let demoData: typeof import('./demo/data') | undefined
const page = ref<Page>('overview')
const theme = ref<Theme>((localStorage.getItem('umami-lens-theme') as Theme) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
const collapsed = ref(false)
const drawerOpen = ref(false)
const range = ref<RangeKey>('30d')
const periodOffset = ref(0)
const websites = ref<Website[]>([])
const snapshots = ref<Record<string, SiteSnapshot>>({})
const realtime = ref<Record<string, RealtimeSnapshot>>({})
const selectedSite = ref<Website | undefined>()
const loggedIn = ref(isDemo || api.isAuthenticated)
const loading = ref(false)
const detailLoading = ref(false)
const metricLoading = ref<MetricType>()
const realtimeLoading = ref(false)
const error = ref('')
const message = ref('')
const autoRefresh = ref(false)
let refreshTimer: number | undefined

const filteredSnapshot = ref<SiteSnapshot>()
const selectedSnapshot = computed(() => filteredSnapshot.value ?? (selectedSite.value ? snapshots.value[selectedSite.value.id] : undefined))
const selectedRealtime = computed(() => selectedSite.value ? realtime.value[selectedSite.value.id] : undefined)
const rangeLabel = computed(() => {
  const labels: Record<RangeKey, string> = { '24h': '最近 24 小时', '7d': '最近 7 天', '30d': '最近 30 天', '90d': '最近 90 天' }
  if (!periodOffset.value) return labels[range.value]
  const { startAt, endAt } = dateRange(range.value, periodOffset.value)
  return new Date(startAt).toLocaleDateString() + ' – ' + new Date(endAt).toLocaleDateString()
})
const refreshAt = ref(new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }))

watch(theme, (value) => { document.documentElement.dataset.theme = value; localStorage.setItem('umami-lens-theme', value) }, { immediate: true })
watch(page, value => {
  if (value !== 'realtime') autoRefresh.value = false
  message.value = ''
  error.value = ''
})
watch(autoRefresh, enabled => {
  if (enabled) refreshTimer = window.setInterval(loadRealtime, 10000)
  else window.clearInterval(refreshTimer)
})
watch(page, (value) => { if (value === 'realtime') loadRealtime() })
watch([range, periodOffset], () => {
  if (!loggedIn.value) return
  if (isDemo) {
    if (demoData) snapshots.value = Object.fromEntries(websites.value.map((site, index) =>
      [site.id, demoData!.demoPeriod(demoData!.demoSnapshots[site.id], index, range.value, periodOffset.value)]))
  } else loadAnalytics()
})

async function start(): Promise<void> {
  if (!loggedIn.value) return
  if (isDemo) {
    demoData = await demoModulePromise
    websites.value = demoData?.demoWebsites ?? []
    snapshots.value = { ...(demoData?.demoSnapshots ?? {}) }
    realtime.value = Object.fromEntries(websites.value.map(site => [site.id, demoData!.createDemoRealtime(site.id)]))
    selectedSite.value = websites.value[0]
    return
  }
  if (api.isAuthenticated) {
    try {
      await loadWebsites()
    } catch (cause) {
      if ((cause as { status?: number }).status === 401) {
        api.logout()
        loggedIn.value = false
      } else {
        reportError(cause)
      }
    }
  }
}

async function login(username: string, password: string): Promise<void> {
  error.value = ''
  loading.value = true
  try {
    const result = await api.login(username, password)
    if (result.requiresTwoFactor && result.partialToken) {
      const code = window.prompt('请输入 Umami 双因素验证码')
      if (!code) throw new Error('需要双因素验证码')
      await api.verifyTwoFactor(result.partialToken, code)
    }
    loggedIn.value = true
    await loadWebsites()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '登录失败，请检查连接配置'
  } finally {
    loading.value = false
  }
}

function enterDemo(): void {
  window.location.assign('?demo=1')
}

async function loadWebsites(): Promise<void> {
  websites.value = await api.getWebsites()
  selectedSite.value = websites.value.find((site) => site.id === selectedSite.value?.id) || websites.value[0]
  await loadAnalytics()
}

let analyticsRequest = 0
let detailRequest = 0
let detailLoadedKey = ''

async function loadSiteDetailMetrics(site: Website): Promise<void> {
  if (isDemo) return
  const request = ++detailRequest
  const { startAt, endAt } = dateRange(range.value, periodOffset.value)
  const loadedKey = `${site.id}:${range.value}:${periodOffset.value}`
  if (detailLoadedKey === loadedKey) return
  detailLoading.value = true
  try {
    const metrics = await api.getSiteMetrics(site, startAt, endAt, [], detailMetricTypes, cacheTtl(range.value, periodOffset.value))
    if (request !== detailRequest) return
    const existing = snapshots.value[site.id]
    if (existing) {
      snapshots.value = { ...snapshots.value, [site.id]: { ...existing, metrics: { ...existing.metrics, ...metrics } } }
    }
    detailLoadedKey = loadedKey
  } catch (cause) {
    if (request === detailRequest && !isAbortError(cause)) reportError(cause)
  } finally {
    if (request === detailRequest) detailLoading.value = false
  }
}

async function loadAnalytics(forceRefresh = false): Promise<void> {
  if (forceRefresh) api.clearCache()
  detailLoadedKey = ''
  const request = ++analyticsRequest
  loading.value = true
  error.value = ''
  snapshots.value = {}
  try {
    const { startAt, endAt } = dateRange(range.value, periodOffset.value)
    const ttlMs = cacheTtl(range.value, periodOffset.value)
    await Promise.allSettled(websites.value.map(async site => {
      try {
        const item = isDemo
          ? demoData!.demoPeriod(demoData!.demoSnapshots[site.id], websites.value.indexOf(site), range.value, periodOffset.value)
          : await api.getOverviewSnapshot(site, startAt, endAt, rangeUnit(range.value), ttlMs)
        if (request === analyticsRequest) snapshots.value = { ...snapshots.value, [item.website.id]: item }
      } catch (cause) {
        if (request === analyticsRequest && !isAbortError(cause)) reportError(cause)
      }
    }))
    if (request !== analyticsRequest) return
    refreshAt.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
    if (page.value === 'site' && selectedSite.value) {
      void loadSiteDetailMetrics(selectedSite.value)
    }
  } catch (cause) {
    if (request === analyticsRequest && !isAbortError(cause)) reportError(cause)
  } finally {
    if (request === analyticsRequest) loading.value = false
  }
}

function reportError(cause: unknown) {
  error.value = cause instanceof Error ? cause.message : '请求失败，请稍后重试'
}

let filterRequest = 0
async function applyFilters(filters: MetricFilter[]) {
  const request = ++filterRequest
  const site = selectedSite.value
  error.value = ''
  filteredSnapshot.value = undefined
  if (!site || !filters.length) return
  if (isDemo) {
    filteredSnapshot.value = demoData!.filterDemo(snapshots.value[site.id], filters)
    return
  }
  const { startAt, endAt } = dateRange(range.value, periodOffset.value)
  try {
    const result = await api.getSnapshot(site, startAt, endAt, rangeUnit(range.value), filters, cacheTtl(range.value, periodOffset.value))
    if (request === filterRequest) filteredSnapshot.value = result
  } catch (cause) {
    if (request === filterRequest && !isAbortError(cause)) reportError(cause)
  }
}

async function loadRealtime(): Promise<void> {
  const site = selectedSite.value
  if (!site || document.hidden) return
  error.value = ''
  realtimeLoading.value = true
  try {
    realtime.value[site.id] = isDemo ? demoData!.createDemoRealtime(site.id) : await api.getRealtime(site.id)
  } catch (cause) {
    if (!isAbortError(cause)) reportError(cause)
  } finally {
    realtimeLoading.value = false
  }
}

function navigate(next: Page): void {
  drawerOpen.value = false
  if (page.value === 'site' && next !== 'site') applyFilters([])
  page.value = next
  window.scrollTo(0, 0)
}
function openSite(site: Website): void {
  if (site.id !== selectedSite.value?.id) applyFilters([])
  selectedSite.value = site
  navigate('site')
  void loadSiteDetailMetrics(site)
}
function selectSite(site: Website): void {
  selectedSite.value = site
  if (page.value === 'realtime') loadRealtime()
}
function prefetchSite(site: Website): void {
  if (isDemo || !loggedIn.value) return
  const { startAt, endAt } = dateRange(range.value, periodOffset.value)
  void api.getSiteMetrics(site, startAt, endAt, [], detailMetricTypes, cacheTtl(range.value, periodOffset.value), 'prefetch').catch(() => undefined)
}
async function loadMetric(type: MetricType): Promise<void> {
  const site = selectedSite.value
  if (!site || isDemo) return
  const { startAt, endAt } = dateRange(range.value, periodOffset.value)
  metricLoading.value = type
  try {
    const metrics = await api.getSiteMetrics(site, startAt, endAt, [], [type], cacheTtl(range.value, periodOffset.value), `metric:${type}`)
    const existing = snapshots.value[site.id]
    if (existing) snapshots.value = { ...snapshots.value, [site.id]: { ...existing, metrics: { ...existing.metrics, ...metrics } } }
  } catch (cause) {
    if (!isAbortError(cause)) reportError(cause)
  } finally {
    if (metricLoading.value === type) metricLoading.value = undefined
  }
}
function toggleTheme(): void { theme.value = theme.value === 'dark' ? 'light' : 'dark' }
function logout(): void {
  if (isDemo) {
    window.location.assign(defaultDemo ? `${window.location.pathname}?demo=0` : window.location.pathname)
    return
  }
  api.logout()
  detailLoadedKey = ''
  loggedIn.value = false
  navigate('overview')
  websites.value = []
  snapshots.value = {}
  realtime.value = {}
  selectedSite.value = undefined
}

const saving = ref(false)
async function save(action: () => Promise<void>, success: string) {
  saving.value = true
  error.value = ''
  message.value = ''
  try {
    await action()
    message.value = success
    if (!isDemo) await loadWebsites()
  } catch (cause) {
    reportError(cause)
  } finally {
    saving.value = false
  }
}

function addWebsite(name: string, domain: string) {
  return save(async () => {
    if (isDemo) {
      const website = { id: `demo-${Date.now()}`, name, domain }
      websites.value.push(website)
      demoData!.demoSnapshots[website.id] = { ...demoData!.demoSnapshots['demo-docs'], website }
      snapshots.value[website.id] = demoData!.demoPeriod(demoData!.demoSnapshots[website.id], websites.value.length - 1, range.value, periodOffset.value)
      selectedSite.value = website
    } else await api.addWebsite(name, domain)
  }, '站点已添加')
}

function updateWebsite(id: string, name: string, domain: string) {
  return save(async () => {
    if (isDemo) Object.assign(snapshots.value[id].website, { name, domain })
    else await api.updateWebsite(id, name, domain)
  }, '站点信息已更新')
}

function resetWebsite(site: Website) {
  return save(async () => {
    if (isDemo) {
      const snapshot = snapshots.value[site.id]
      snapshot.stats = { pageviews: 0, visitors: 0, visits: 0, totaltime: 0, bounces: 0, comparison: {} }
      snapshot.series = { views: [], visitors: [] }
      snapshot.metrics = { ...snapshot.metrics }
      for (const type of metricTypes) snapshot.metrics[type] = []
      demoData!.demoSnapshots[site.id] = snapshot
    } else await api.resetWebsite(site.id)
  }, '站点数据已重置')
}

function removeWebsite(site: Website) {
  return save(async () => {
    if (isDemo) {
      websites.value = websites.value.filter(item => item.id !== site.id)
      if (selectedSite.value?.id === site.id) selectedSite.value = websites.value[0]
    } else await api.deleteWebsite(site.id)
  }, '站点已删除')
}

async function updatePassword(current: string, next: string) {
  saving.value = true
  message.value = ''
  error.value = ''
  try {
    if (!isDemo) await api.updatePassword(current, next)
    message.value = isDemo ? '演示模式下仅预览密码修改流程' : '密码已更新'
  } catch (cause) {
    reportError(cause)
  } finally {
    saving.value = false
  }
}

function handleVisibilityChange(): void {
  if (page.value === 'realtime' && !document.hidden) void loadRealtime()
}

onMounted(start)
onMounted(() => document.addEventListener('visibilitychange', handleVisibilityChange))
onUnmounted(() => {
  window.clearInterval(refreshTimer)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<template>
  <LoginView v-if="!loggedIn" :busy="loading" :error="error" @login="login" @demo="enterDemo" />
  <div v-else class="app-shell">
    <AppShell :page="page" :collapsed="collapsed && !drawerOpen" :drawer-open="drawerOpen" :theme="theme" :demo="isDemo"
      :selected-site="selectedSite" :websites="websites" @navigate="navigate" @toggle-collapse="collapsed = !collapsed"
      @toggle-theme="toggleTheme" @logout="logout" @close-drawer="drawerOpen = false" @select-site="openSite" @prefetch-site="prefetchSite" />
    <main class="main-content">
      <header class="mobile-topbar">
        <button class="icon-button" type="button" aria-label="打开导航" @click="drawerOpen = true"><Menu :size="20" /></button>
        <div class="mobile-brand notranslate" translate="no"><BrandMark :size="24" /><strong>Umami Lens</strong></div>
        <button class="icon-button" type="button" aria-label="切换主题" @click="toggleTheme">
          <Sun v-if="theme === 'dark'" :size="18" /><Moon v-else :size="18" />
        </button>
      </header>
      <p v-if="error" role="alert" class="form-error">{{ error }}</p>
      <Transition name="view-fade">
        <OverviewView v-if="page === 'overview'" key="overview" :websites="websites" :snapshots="snapshots" :range="range"
          :range-label="rangeLabel" :loading="loading" :refresh-at="refreshAt" :offset="periodOffset" :demo="isDemo"
          @range="range = $event; periodOffset = 0" @shift="periodOffset += $event"
          @refresh="isDemo ? refreshAt = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }) : loadAnalytics(true)"
          @open-site="openSite" />
        <SiteDetailView v-else-if="page === 'site' && selectedSite && selectedSnapshot" key="site"
          :site="selectedSite" :snapshot="selectedSnapshot" :range="range" :range-label="rangeLabel" :demo="isDemo" :loading="detailLoading" :loading-metric="metricLoading"
          @filters="applyFilters" @metric="loadMetric" @back="navigate('overview')" />
        <RealtimeView v-else-if="page === 'realtime' && selectedSite && selectedRealtime" key="realtime"
          :websites="websites" :selected="selectedSite" :snapshot="selectedRealtime" :realtime-loading="realtimeLoading"
          :auto-refresh="autoRefresh" @select-site="selectSite" @toggle-auto="autoRefresh = !autoRefresh" @refresh="loadRealtime" />
        <SettingsView v-else-if="page === 'settings'" key="settings" :websites="websites" :demo="isDemo" :busy="saving" :message="message"
          @add="addWebsite" @update="updateWebsite" @reset="resetWebsite" @remove="removeWebsite"
          @password="updatePassword" @select="openSite" />
        <div v-else key="empty" class="empty-state"><h2>{{ selectedSite ? '正在准备数据' : '请先添加站点' }}</h2></div>
      </Transition>
    </main>
  </div>
</template>
