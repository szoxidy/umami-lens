<script setup lang="ts">
import { Menu, Moon, Sun } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AppShell from './components/AppShell.vue'
import BrandMark from './components/BrandMark.vue'
import LoginView from './views/LoginView.vue'
import OverviewView from './views/OverviewView.vue'
import RealtimeView from './views/RealtimeView.vue'
import SettingsView from './views/SettingsView.vue'
import SiteDetailView from './views/SiteDetailView.vue'
import { ApiClient } from './api/client'
import { createDemoRealtime, demoSnapshots, demoWebsites, demoPeriod, filterDemo } from './demo/data'
import { metricTypes } from './types'
import type { AuthUser, MetricFilter, Page, RangeKey, RealtimeSnapshot, SiteSnapshot, Theme, Website } from './types'
import { dateRange, rangeUnit } from './utils/format'

const api = new ApiClient()
const isDemo = new URLSearchParams(window.location.search).get('demo') === '1'
const page = ref<Page>('overview')
const theme = ref<Theme>((localStorage.getItem('umami-lens-theme') as Theme) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
const collapsed = ref(false)
const drawerOpen = ref(false)
const range = ref<RangeKey>('30d')
const periodOffset = ref(0)
const websites = ref<Website[]>(isDemo ? demoWebsites : [])
const snapshots = ref<Record<string, SiteSnapshot>>(isDemo ? { ...demoSnapshots } : {})
const realtime = ref<Record<string, RealtimeSnapshot>>(isDemo ? Object.fromEntries(demoWebsites.map((site) => [site.id, createDemoRealtime(site.id)])) : {})
const selectedSite = ref<Website | undefined>(websites.value[0])
const user = ref<AuthUser | undefined>()
const loggedIn = ref(isDemo || api.isAuthenticated)
const loading = ref(false)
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
    snapshots.value = Object.fromEntries(websites.value.map((site, index) =>
      [site.id, demoPeriod(demoSnapshots[site.id], index, range.value, periodOffset.value)]))
  } else loadAnalytics()
})

async function start(): Promise<void> {
  if (!loggedIn.value) return
  if (!isDemo && api.isAuthenticated) {
    try {
      user.value = await api.verifySession()
      await loadWebsites()
    } catch {
      api.logout()
      loggedIn.value = false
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
      user.value = await api.verifyTwoFactor(result.partialToken, code)
    } else {
      user.value = result.user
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

async function loadSiteDetailMetrics(site: Website): Promise<void> {
  if (isDemo) return
  const request = ++detailRequest
  const { startAt, endAt } = dateRange(range.value, periodOffset.value)
  try {
    const metrics = await api.getSiteMetrics(site, startAt, endAt)
    if (request !== detailRequest) return
    const existing = snapshots.value[site.id]
    if (existing) {
      snapshots.value = { ...snapshots.value, [site.id]: { ...existing, metrics } }
    }
  } catch (cause) {
    if (request === detailRequest) reportError(cause)
  }
}

async function loadAnalytics(forceRefresh = false): Promise<void> {
  if (forceRefresh) api.clearCache()
  const request = ++analyticsRequest
  loading.value = true
  error.value = ''
  try {
    const { startAt, endAt } = dateRange(range.value, periodOffset.value)
    const data = await Promise.all(websites.value.map(site => api.getOverviewSnapshot(site, startAt, endAt, rangeUnit(range.value))))
    if (request !== analyticsRequest) return
    snapshots.value = Object.fromEntries(data.map(item => [item.website.id, item]))
    refreshAt.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
    if (page.value === 'site' && selectedSite.value) {
      void loadSiteDetailMetrics(selectedSite.value)
    }
  } catch (cause) {
    if (request === analyticsRequest) reportError(cause)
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
    filteredSnapshot.value = filterDemo(snapshots.value[site.id], filters)
    return
  }
  const { startAt, endAt } = dateRange(range.value, periodOffset.value)
  try {
    const result = await api.getSnapshot(site, startAt, endAt, rangeUnit(range.value), filters)
    if (request === filterRequest) filteredSnapshot.value = result
  } catch (cause) {
    if (request === filterRequest) reportError(cause)
  }
}

async function loadRealtime(): Promise<void> {
  const site = selectedSite.value
  if (!site) return
  error.value = ''
  try {
    realtime.value[site.id] = isDemo ? createDemoRealtime(site.id) : await api.getRealtime(site.id)
  } catch (cause) {
    reportError(cause)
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
function toggleTheme(): void { theme.value = theme.value === 'dark' ? 'light' : 'dark' }
function logout(): void {
  if (isDemo) {
    window.location.assign(window.location.pathname)
    return
  }
  api.logout()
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
      demoSnapshots[website.id] = { ...demoSnapshots['demo-docs'], website }
      snapshots.value[website.id] = demoPeriod(demoSnapshots[website.id], websites.value.length - 1, range.value, periodOffset.value)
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
      snapshot.active = 0
      snapshot.metrics = { ...snapshot.metrics }
      for (const type of metricTypes) snapshot.metrics[type] = []
      demoSnapshots[site.id] = snapshot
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

onMounted(start)
onUnmounted(() => window.clearInterval(refreshTimer))
</script>

<template>
  <LoginView v-if="!loggedIn" :busy="loading" :error="error" @login="login" @demo="enterDemo" />
  <div v-else class="app-shell">
    <AppShell :page="page" :collapsed="collapsed && !drawerOpen" :drawer-open="drawerOpen" :theme="theme" :demo="isDemo"
      :selected-site="selectedSite" :websites="websites" @navigate="navigate" @toggle-collapse="collapsed = !collapsed"
      @toggle-theme="toggleTheme" @logout="logout" @close-drawer="drawerOpen = false" @select-site="openSite" />
    <main class="main-content">
      <header class="mobile-topbar">
        <button class="icon-button" type="button" aria-label="打开导航" @click="drawerOpen = true"><Menu :size="20" /></button>
        <div class="mobile-brand notranslate" translate="no"><BrandMark :size="24" /><strong>Umami Lens</strong></div>
        <button class="icon-button" type="button" aria-label="切换主题" @click="toggleTheme">
          <Sun v-if="theme === 'dark'" :size="18" /><Moon v-else :size="18" />
        </button>
      </header>
      <p v-if="error" role="alert" class="form-error">{{ error }}</p>
      <Transition name="view-fade" mode="out-in">
        <OverviewView v-if="page === 'overview'" key="overview" :websites="websites" :snapshots="snapshots" :range="range"
          :range-label="rangeLabel" :loading="loading" :refresh-at="refreshAt" :offset="periodOffset" :demo="isDemo"
          @range="range = $event; periodOffset = 0" @shift="periodOffset += $event"
          @refresh="isDemo ? refreshAt = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }) : loadAnalytics(true)"
          @open-site="openSite" />
        <SiteDetailView v-else-if="page === 'site' && selectedSite && selectedSnapshot" key="site"
          :site="selectedSite" :snapshot="selectedSnapshot" :range="range" :range-label="rangeLabel" :demo="isDemo"
          @filters="applyFilters" @back="navigate('overview')" />
        <RealtimeView v-else-if="page === 'realtime' && selectedSite && selectedRealtime" key="realtime"
          :websites="websites" :selected="selectedSite" :snapshot="selectedRealtime" :refreshing="loading"
          :auto-refresh="autoRefresh" @select-site="selectSite" @toggle-auto="autoRefresh = !autoRefresh" @refresh="loadRealtime" />
        <SettingsView v-else-if="page === 'settings'" key="settings" :websites="websites" :demo="isDemo" :busy="saving" :message="message"
          @add="addWebsite" @update="updateWebsite" @reset="resetWebsite" @remove="removeWebsite"
          @password="updatePassword" @select="openSite" />
        <div v-else key="empty" class="empty-state"><h2>{{ selectedSite ? '正在准备数据' : '请先添加站点' }}</h2></div>
      </Transition>
    </main>
  </div>
</template>
