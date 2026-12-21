<script setup lang="ts">
import {
  Activity, AppWindow, ArrowDownLeft, ArrowUpRight, BookOpen, Clock3, Copy, Download, ExternalLink,
  Eye, FileText, Globe2, Laptop, Link2, Mail, MapPin, MessageCircle, Monitor, MousePointerClick,
  Search, Send, Smartphone, Tablet, TrendingDown, TriangleAlert, Users, Waypoints,
} from 'lucide-vue-next'
import { computed, type Component } from 'vue'
import type { MetricType } from '../types'
import { regionCountry } from '../utils/labels'

const props = withDefaults(defineProps<{ type: MetricType | 'site' | 'kpi'; value?: string; size?: number }>(), { size: 18 })

const flags = new Set('CN US JP HK TW SG GB DE FR CA AU KR NL RU IN BR SE CH MX VN ID PK TH MY IT ES PL FI NO DK BE AT IE'.split(' '))

const brandAssets = new Set([
  'android', 'apple', 'arc', 'baidu', 'bilibili', 'bing', 'brave', 'chrome',
  'cloudflare', 'deepseek', 'duckduckgo', 'edge', 'firefox', 'gemini', 'google',
  'linux', 'miui', 'opera', 'qq', 'safari', 'samsung', 'vivaldi', 'wechat',
  'windows', 'x', 'zhihu',
])

const flagCode = computed(() => {
  if (!props.value) return ''
  if (props.type === 'country') return props.value.trim().toUpperCase()
  if (props.type === 'region') return regionCountry(props.value) ?? ''
  return ''
})

function resolveReferrer(raw: string): { brand: string; label: string } {
  const host = raw.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].split(':')[0]
  if (!host || host === '(none)' || host === '(direct)' || host === 'direct') return { brand: 'direct', label: 'direct' }
  if (host === 'newsletter' || host === 'email' || host.startsWith('mail.')) return { brand: 'email', label: host }
  if (host === 'search') return { brand: 'search', label: host }
  if (host === 'gemini.google.com') return { brand: 'gemini', label: host }
  if (/(^|\.)google\.[a-z.]+$/.test(host)) return { brand: 'google', label: host }
  if (/(^|\.)bing\.com$/.test(host)) return { brand: 'bing', label: host }
  if (/(^|\.)baidu\.com$/.test(host)) return { brand: 'baidu', label: host }
  if (/(^|\.)github\.com$/.test(host)) return { brand: 'github', label: host }
  if (/(^|\.)(x\.com|twitter\.com|t\.co)$/.test(host)) return { brand: 'x', label: host }
  if (/(^|\.)duckduckgo\.com$/.test(host)) return { brand: 'duckduckgo', label: host }
  if (/(^|\.)brave\.com$/.test(host)) return { brand: 'brave', label: host }
  if (/(^|\.)vercel\.(app|com)$/.test(host)) return { brand: 'vercel', label: host }
  if (/(^|\.)deepseek\.com$/.test(host)) return { brand: 'deepseek', label: host }
  if (/(^|\.)cloudflare\.com$/.test(host)) return { brand: 'cloudflare', label: host }
  if (/(^|\.)bilibili\.com$/.test(host)) return { brand: 'bilibili', label: host }
  if (/(^|\.)zhihu\.com$/.test(host)) return { brand: 'zhihu', label: host }
  const clean = host.replace(/^(www|m|cn|en)\./, '')
  return { brand: '', label: clean || host }
}

function resolveBrowser(raw: string): string {
  const key = raw.trim().toLowerCase()
  if (!key) return ''
  if (key.includes('edge') || key === 'edg') return 'edge'
  if (key.includes('chrome') || key === 'crios' || key.includes('chromium')) return 'chrome'
  if (key.includes('safari') || key === 'ios' || key === 'ios-webview') return 'safari'
  if (key.includes('firefox') || key === 'fxios') return 'firefox'
  if (key.includes('opera')) return 'opera'
  if (key === 'arc') return 'arc'
  if (key.includes('brave')) return 'brave'
  if (key.includes('miui')) return 'miui'
  if (key.includes('wechat') || key.includes('micromessenger')) return 'wechat'
  if (key.includes('samsung')) return 'samsung'
  if (key.includes('vivaldi')) return 'vivaldi'
  if (key.includes('qq')) return 'qq'
  if (key.includes('baidu')) return 'baidu'
  if (key.includes('duckduckgo')) return 'duckduckgo'
  return key
}

function resolveOs(raw: string): string {
  const key = raw.trim().toLowerCase()
  if (!key) return ''
  if (key.startsWith('win')) return 'windows'
  if (key.includes('mac') || key.includes('os x') || key.includes('darwin') || key === 'ios') return 'apple'
  if (key.startsWith('android')) return 'android'
  if (key.includes('harmony')) return 'harmonyos'
  if (key.includes('chrome')) return 'chrome'
  if (key.includes('linux') || key.includes('ubuntu') || key.includes('debian') || key.includes('fedora')) return 'linux'
  return key
}

const brand = computed(() => {
  const raw = props.value ?? ''
  if (props.type === 'browser') return resolveBrowser(raw)
  if (props.type === 'os') return resolveOs(raw)
  if (props.type === 'referrer') return resolveReferrer(raw).brand
  return raw.trim()
})

const assetSrc = computed(() => {
  if (!brand.value || !brandAssets.has(brand.value)) return ''
  return `${import.meta.env.BASE_URL}icons/${brand.value}.svg`
})

const seedText = computed(() => {
  if (props.type === 'referrer' && props.value) return resolveReferrer(props.value).label
  return props.value ?? ''
})

const icons: Record<string, Component> = {
  visitors: Users, visits: MousePointerClick, pageviews: Eye, bounce: TrendingDown, duration: Clock3,
  path: FileText, entry: ArrowDownLeft, exit: ArrowUpRight, referrer: Link2, channel: Waypoints,
  country: Globe2, region: MapPin, browser: AppWindow, device: Monitor, os: Laptop, event: Activity,
  desktop: Monitor, mobile: Smartphone, tablet: Tablet, laptop: Laptop,
  direct: Globe2, search: Search, organicSearch: Search, email: Mail, newsletter: Mail, organicSocial: MessageCircle,
  signup: Users, copy_script: Copy, copy: Copy, download: Download, share: Send,
  reading_depth: BookOpen, effective_stay: Clock3, outbound: ExternalLink, cross_site: Waypoints, anomaly: TriangleAlert,
}

const icon = computed(() => Object.hasOwn(icons, brand.value) ? icons[brand.value] : icons[props.type])
const initial = computed(() => Array.from(seedText.value)[0]?.toUpperCase() || '?')
const hue = computed(() => {
  const hash = Array.from(seedText.value).reduce((total, char) => total + char.codePointAt(0)!, 0)
  return props.type === 'site' ? 196 + hash % 80 : hash % 360
})

const hStripes: Record<string, string[]> = {
  DE: ['#30333a', '#dd4242', '#ffc840'],
  NL: ['#d34146', '#ffffff', '#305aab'],
  RU: ['#ffffff', '#305aab', '#db4448'],
  IN: ['#ff9d44', '#ffffff', '#219354'],
  ID: ['#dc343b', '#ffffff'],
  PL: ['#ffffff', '#dc3545'],
  AT: ['#dd3b3e', '#ffffff', '#dd3b3e'],
  ES: ['#d6353a', '#f7c936', '#d6353a'],
  TH: ['#d93840', '#ffffff', '#29448c', '#ffffff', '#d93840'],
}

const vStripes: Record<string, string[]> = {
  FR: ['#244994', '#ffffff', '#ed4b4a'],
  IT: ['#259457', '#ffffff', '#dd3f43'],
  IE: ['#259457', '#ffffff', '#f58932'],
  BE: ['#282b30', '#f6ce3b', '#dd3f43'],
  MX: ['#1f8753', '#ffffff', '#d63742'],
}
</script>

<template>
  <span class="dimension-icon notranslate" translate="no" aria-hidden="true"
    :style="{ width: size + 'px', height: size + 'px', '--hue': hue }">
    <!-- Country or Region flag -->
    <svg v-if="(type === 'country' || type === 'region') && flags.has(flagCode)" class="flag" viewBox="0 0 24 24" fill="white">
      <template v-if="flagCode === 'CN'">
        <path fill="#e63938" d="M0 0H24V24H0Z" />
        <path fill="#ffe059" d="M7 4l1.1 3.1h3.2L8.7 9l1 3.2L7 10.3l-2.7 1.9 1-3.2-2.6-1.9h3.2zM12 3h2v2h-2zm3 3h2v2h-2zm0 4h2v2h-2zm-3 3h2v2h-2z" />
      </template>
      <template v-else-if="flagCode === 'US'">
        <path stroke="#cf414d" stroke-width="2" d="M0 1H24M0 5H24M0 9H24M0 13H24M0 17H24M0 21H24" />
        <path fill="#355599" d="M0 0H13V12H0Z" />
        <path stroke="white" stroke-width="1.5" stroke-dasharray="1.5 2" d="M3 4H12M2 7H12M3 10H12" />
      </template>
      <circle v-else-if="flagCode === 'JP'" fill="#cf2847" cx="12" cy="12" r="5.7" />
      <template v-else-if="flagCode === 'HK'">
        <path fill="#de3243" d="M0 0H24V24H0Z" />
        <path v-for="i in 5" :key="i" :transform="`rotate(${72*i} 12 12)`" d="M12 12Q6 6 14 4Q12 6 14 8Q15 11 12 12" />
      </template>
      <template v-else-if="flagCode === 'TW'">
        <path fill="#db3947" d="M0 0H24V24H0Z" /><path fill="#29469c" d="M0 0H14V13H0Z" />
        <circle cx="8" cy="7.5" r="2.5" /><circle cx="8" cy="7.5" r="3.8" stroke="white" stroke-dasharray="1" fill="none" />
      </template>
      <template v-else-if="flagCode === 'SG'">
        <path fill="#ec4051" d="M0 0H24V12H0Z" /><circle cx="8" cy="7" r="4" />
        <circle cx="9.6" cy="6.5" r="3.6" fill="#ec4051" />
        <path d="M11 4h1.3v1.3H11zM9 6h1.3v1.3H9zm4 0h1.3v1.3H13zm-3 2h1.3v1.3H10zm2.5 0h1.3v1.3h-1.3z" />
      </template>
      <template v-else-if="flagCode === 'GB' || flagCode === 'AU'">
        <path fill="#2c478b" d="M0 0H24V24H0Z" />
        <g :transform="flagCode === 'AU' ? 'scale(.54)' : undefined">
          <path stroke="white" stroke-width="5" d="M0 4L24 20M0 20L24 4" />
          <path stroke="#d63348" stroke-width="2" d="M0 4L24 20M0 20L24 4" />
          <path stroke="white" stroke-width="7" d="M12 0V24M0 12H24" />
          <path stroke="#d63348" stroke-width="4" d="M12 0V24M0 12H24" />
        </g>
        <path v-if="flagCode === 'AU'" d="M7 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM17 6h2v2h-2zm-3 5h2v2h-2zm5-1h2v2h-2zm-2 6h2v2h-2z" />
      </template>
      <path v-else-if="flagCode === 'CA'" fill="#df3343" d="M0 0H5V24H0ZM19 0H24V24H19ZM12 4l2 5 2-1-1 4 3-1-2 3 1 1-4.4 1v4h-1.2v-4L7 15l1-1-2-3 3 1-1-4 2 1z" />
      <g v-else-if="flagCode === 'KR'" transform="rotate(32 12 12)">
        <circle cx="12" cy="12" r="5" fill="#d73d55" /><path fill="#2853a0" d="M7 12a2.5 2.5 0 0 0 5 0a2.5 2.5 0 0 1 5 0a5 5 0 0 1-10 0" />
        <path stroke="#252934" d="M2 10h4m-4 2h4m-4 2h4m12-4h4m-4 2h4m-4 2h4M10 3h4m-4 2h4m-4 14h4m-4 2h4" />
      </g>
      <template v-else-if="flagCode === 'BR'">
        <path fill="#22945b" d="M0 0H24V24H0Z" /><path fill="#ffda49" d="M1 12L12 4L23 12L12 20Z" />
        <circle cx="12" cy="12" r="4.6" fill="#234592" /><path stroke="white" fill="none" d="M8 11Q12 10 16 14" />
      </template>
      <template v-else-if="flagCode === 'SE'"><path fill="#1869a5" d="M0 0H24V24H0Z" /><path stroke="#ffcd33" stroke-width="4" d="M9 0V24M0 12H24" /></template>
      <template v-else-if="flagCode === 'FI'"><path fill="#ffffff" d="M0 0H24V24H0Z" /><path stroke="#1d56a5" stroke-width="4" d="M9 0V24M0 12H24" /></template>
      <template v-else-if="flagCode === 'DK'"><path fill="#d42b3c" d="M0 0H24V24H0Z" /><path stroke="#ffffff" stroke-width="3.6" d="M9 0V24M0 12H24" /></template>
      <template v-else-if="flagCode === 'NO'"><path fill="#d42b3c" d="M0 0H24V24H0Z" /><path stroke="#ffffff" stroke-width="5" d="M9 0V24M0 12H24" /><path stroke="#1f3b7c" stroke-width="2.6" d="M9 0V24M0 12H24" /></template>
      <template v-else-if="flagCode === 'CH'"><path fill="#df3939" d="M0 0H24V24H0Z" /><path stroke="white" stroke-width="4" d="M12 5V19M5 12H19" /></template>
      <template v-else-if="flagCode === 'VN'">
        <path fill="#da251d" d="M0 0H24V24H0Z" />
        <path fill="#ffde00" d="M12 5.5l1.8 5.1h5.4l-4.4 3.2 1.7 5.2-4.5-3.2-4.5 3.2 1.7-5.2-4.4-3.2h5.4z" />
      </template>
      <template v-else-if="flagCode === 'PK'">
        <path fill="#116a3d" d="M0 0H24V24H0Z" /><path fill="#ffffff" d="M0 0H6.5V24H0Z" />
        <circle cx="15" cy="12" r="4.6" fill="#ffffff" /><circle cx="16.8" cy="10.8" r="4.2" fill="#116a3d" />
      </template>
      <template v-else-if="flagCode === 'MY'">
        <path stroke="#cf3342" stroke-width="2" d="M0 1H24M0 5H24M0 9H24M0 13H24M0 17H24M0 21H24" />
        <path fill="#1c3b7a" d="M0 0H13V12H0Z" />
        <circle cx="5.5" cy="6" r="3.4" fill="#ffcf33" /><circle cx="6.8" cy="6" r="3" fill="#1c3b7a" />
      </template>
      <template v-else-if="vStripes[flagCode]">
        <rect v-for="(color, index) in vStripes[flagCode]" :key="index" :fill="color" :x="index * 8" width="8" height="24" />
        <circle v-if="flagCode === 'MX'" cx="12" cy="12" r="2.2" fill="#8b5a2b" />
      </template>
      <template v-else-if="hStripes[flagCode]">
        <rect v-for="(color, index) in hStripes[flagCode]" :key="index" :fill="color" width="24" :height="24 / hStripes[flagCode].length" :y="index * (24 / hStripes[flagCode].length)" />
        <circle v-if="flagCode === 'IN'" cx="12" cy="12" r="2.6" fill="none" stroke="#224891" stroke-width="1.5" />
      </template>
    </svg>
    <span v-else-if="type === 'country' && value" class="initial initial--code">{{ flagCode.slice(0, 2) || '?' }}</span>
    <span v-else-if="type === 'region' && flagCode" class="initial initial--code">{{ flagCode.slice(0, 2) }}</span>
    <span v-else-if="type === 'site'" class="initial">{{ initial }}</span>

    <!-- Official self-hosted brand SVGs (browsers, OS, search/referrers) -->
    <img v-else-if="assetSrc" :src="assetSrc" alt="" decoding="async" class="dimension-icon__asset" />

    <!-- Theme-adaptive monochrome official brand marks -->
    <svg v-else-if="brand === 'github'" viewBox="0 0 1024 1024" fill="currentColor">
      <path d="M512 42.667A464.64 464.64 0 0 0 42.667 502.187 460.373 460.373 0 0 0 363.52 938.667c23.467 4.266 32-9.814 32-22.187v-78.08c-130.56 27.733-158.293-61.44-158.293-61.44a122.027 122.027 0 0 0-52.054-67.413c-42.666-28.16 3.414-27.734 3.414-27.734a98.56 98.56 0 0 1 71.68 47.36 101.12 101.12 0 0 0 136.533 37.974 99.413 99.413 0 0 1 29.867-61.44c-104.107-11.52-213.334-50.774-213.334-226.987a177.067 177.067 0 0 1 47.36-124.16 161.28 161.28 0 0 1 4.694-121.173s39.68-12.374 128 46.933a455.68 455.68 0 0 1 234.666 0c89.6-59.307 128-46.933 128-46.933a161.28 161.28 0 0 1 4.694 121.173A177.067 177.067 0 0 1 810.667 477.867c0 176.64-110.08 215.466-213.334 226.986a106.667 106.667 0 0 1 32 85.334v125.866c0 14.934 8.534 26.88 32 22.187A460.8 460.8 0 0 0 981.333 502.187 464.64 464.64 0 0 0 512 42.667" />
    </svg>
    <svg v-else-if="brand === 'vercel'" viewBox="0 0 48 48" fill="currentColor">
      <path d="m24 7 19 34H5L24 7Z" />
    </svg>
    <svg v-else-if="brand === 'harmonyos'" viewBox="0 0 24 24" fill="none" stroke-width="2.6">
      <circle cx="12" cy="10" r="7.5" stroke="currentColor" /><path stroke="#447aea" stroke-linecap="round" d="M7.5 21H16.5" />
    </svg>

    <span v-else-if="type === 'referrer' && value && !Object.hasOwn(icons, brand)" class="initial">{{ initial }}</span>
    <component v-else :is="icon" :size="size - 2" :stroke-width="1.85" />
  </span>
</template>
