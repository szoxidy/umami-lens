<script setup lang="ts">
import { BarChart3, ChevronLeft, ChevronRight, Clock3, LogOut, Moon, Settings, Sun, X } from '@lucide/vue'
import { onUnmounted } from 'vue'
import BrandMark from './BrandMark.vue'
import SiteAvatar from './SiteAvatar.vue'
import type { Page, Theme, Website } from '../types'

defineProps<{ page: Page; collapsed: boolean; drawerOpen: boolean; theme: Theme; demo?: boolean; selectedSite?: Website; websites: Website[] }>()
const emit = defineEmits<{ navigate: [page: Page]; toggleCollapse: []; toggleTheme: []; logout: []; closeDrawer: []; selectSite: [site: Website]; prefetchSite: [site: Website] }>()

const prefetchTimers = new Map<string, number>()
function schedulePrefetch(site: Website): void {
  window.clearTimeout(prefetchTimers.get(site.id))
  prefetchTimers.set(site.id, window.setTimeout(() => emit('prefetchSite', site), 100))
}
onUnmounted(() => prefetchTimers.forEach(timer => window.clearTimeout(timer)))
</script>

<template>
  <aside class="sidebar" :class="{ 'sidebar--collapsed': collapsed, 'sidebar--open': drawerOpen }">
    <div class="sidebar__brand"><BrandMark :size="28" /><div v-if="!collapsed"><strong translate="no" class="notranslate">Umami Lens</strong></div><button v-if="drawerOpen" class="icon-button sidebar__close" aria-label="关闭导航" @click="emit('closeDrawer')"><X :size="18" /></button></div>
    <nav class="sidebar__nav" aria-label="主导航">
      <button class="nav-item" :class="{ 'nav-item--active': page === 'overview' }" aria-label="总览" type="button" @click="emit('navigate', 'overview')"><BarChart3 :size="19" /><span v-if="!collapsed">总览</span></button>
      <button class="nav-item" :class="{ 'nav-item--active': page === 'realtime' }" aria-label="实时动态" type="button" @click="emit('navigate', 'realtime')"><Clock3 :size="19" /><span v-if="!collapsed">实时动态</span></button>
      <button class="nav-item" :class="{ 'nav-item--active': page === 'settings' }" aria-label="站点与设置" type="button" @click="emit('navigate', 'settings')"><Settings :size="19" /><span v-if="!collapsed">站点与设置</span></button>
    </nav>
    <div v-if="!collapsed" class="sidebar__section"><span class="sidebar__label">站点</span><div class="sidebar__sites"><button v-for="site in websites" :key="site.id" class="site-nav" :class="{ 'site-nav--active': page === 'site' && selectedSite?.id === site.id }" type="button" @pointerenter="schedulePrefetch(site)" @focus="schedulePrefetch(site)" @click="emit('selectSite', site)"><SiteAvatar :name="site.name" :domain="site.domain" :size="20" :demo="demo" /><span translate="no" class="notranslate">{{ site.name }}</span></button></div></div>
    <div class="sidebar__footer"><button class="nav-item" type="button" :aria-label="theme === 'dark' ? '切换浅色模式' : '切换深色模式'" @click="emit('toggleTheme')"><Sun v-if="theme === 'dark'" :size="19" /><Moon v-else :size="19" /><span v-if="!collapsed">{{ theme === 'dark' ? '浅色模式' : '深色模式' }}</span></button><button class="nav-item" type="button" @click="emit('logout')"><LogOut :size="19" /><span v-if="!collapsed">{{ demo ? '退出演示' : '退出登录' }}</span></button><button v-if="!drawerOpen" class="collapse-button" type="button" :aria-label="collapsed ? '展开导航' : '收起导航'" @click="emit('toggleCollapse')"><ChevronRight v-if="collapsed" :size="17" /><ChevronLeft v-else :size="17" /><span v-if="!collapsed">收起导航</span></button></div>
  </aside>
  <div v-if="drawerOpen" class="sidebar-scrim" @click="emit('closeDrawer')" />
</template>
