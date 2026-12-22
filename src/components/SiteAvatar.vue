<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const faviconIndexCache = new Map<string, number>()

const props = withDefaults(defineProps<{
  name: string
  domain?: string
  size?: number
  demo?: boolean
}>(), { size: 28, demo: false })

const host = computed(() => {
  const raw = (props.domain ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].split(':')[0]
  if (!raw || !raw.includes('.') || /\s/.test(raw) || raw.endsWith('.example.org') || raw === 'localhost') return ''
  return raw
})

interface Candidate {
  src: string
  padded: boolean
}

// Direct site-root favicon discovery only (avoids third-party 404 gray placeholder icons).
const candidates = computed<Candidate[]>(() => {
  if (props.demo || !host.value) return []
  const h = host.value
  return [
    { src: `https://${h}/favicon.png`, padded: false },
    { src: `https://${h}/favicon.jpg`, padded: false },
    { src: `https://${h}/favicon.svg`, padded: true },
    { src: `https://${h}/favicon.ico`, padded: true },
    { src: `https://${h}/apple-touch-icon.png`, padded: false },
  ]
})

const index = ref(faviconIndexCache.get(host.value) ?? 0)
const loaded = ref(false)

watch(candidates, () => {
  index.value = faviconIndexCache.get(host.value) ?? 0
  loaded.value = false
})

const current = computed(() => candidates.value[index.value])
const initial = computed(() => Array.from(props.name.trim() || props.domain?.trim() || '?')[0]?.toUpperCase() || '?')
const hue = computed(() => {
  const key = props.domain || props.name || ''
  const hash = Array.from(key).reduce((total, ch) => total + ch.codePointAt(0)!, 0)
  return 202 + (hash % 120)
})

function onLoad(event: Event) {
  const img = event.target as HTMLImageElement
  if (img.naturalWidth >= 12 && img.naturalHeight >= 12) {
    loaded.value = true
    faviconIndexCache.set(host.value, index.value)
  }
  else onError()
}

function onError() {
  loaded.value = false
  if (index.value + 1 < candidates.value.length) index.value += 1
  else {
    index.value = candidates.value.length
    faviconIndexCache.set(host.value, index.value)
  }
}
</script>

<template>
  <span class="site-avatar notranslate" :class="{ 'site-avatar--loaded': loaded, 'site-avatar--padded': loaded && current?.padded }"
    translate="no" aria-hidden="true" :style="{ width: size + 'px', height: size + 'px', '--hue': hue }">
    <span v-if="!loaded" class="site-avatar__initial">{{ initial }}</span>
    <img v-if="current" :src="current.src" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"
      class="site-avatar__img" :class="{ 'site-avatar__img--ready': loaded, 'site-avatar__img--contain': current.padded }"
      @load="onLoad" @error="onError" />
  </span>
</template>
