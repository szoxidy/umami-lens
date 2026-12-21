<script setup lang="ts">
import { ArrowRight, Eye, EyeOff, LineChart, ShieldCheck } from 'lucide-vue-next'
import { ref } from 'vue'
import BrandMark from '../components/BrandMark.vue'

defineProps<{ busy: boolean; error: string }>()
const emit = defineEmits<{ login: [username: string, password: string]; demo: [] }>()
const username = ref('')
const password = ref('')
const showPassword = ref(false)
</script>

<template>
  <main class="login-page">
    <div class="login-panel login-panel--intro"><BrandMark :size="44" class="login-brand-logo" /><span class="eyebrow">Open-source analytics workspace</span><h1>把站点数据<br /><em>看清楚。</em></h1><p>Umami Lens 将自托管 Umami 的核心数据整理成一张安静、清晰、适合日常判断的工作台。</p><div class="login-note"><LineChart :size="18" /><span>纯 SVG 趋势图，跟手查看每一个高峰。</span></div><div class="login-note"><ShieldCheck :size="18" /><span>连接你自己的 Umami 服务，数据留在你的环境。</span></div></div>
    <div class="login-panel login-panel--form"><div class="login-form"><div class="login-form__heading"><span class="eyebrow">连接 Umami</span><h2>登录你的工作台</h2><p>使用 Umami 账号继续。演示模式无需服务端。</p></div><form @submit.prevent="emit('login', username, password)"><label>用户名<input v-model="username" autocomplete="username" placeholder="输入用户名" required /></label><label>密码<div class="password-field"><input v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="输入密码" required /><button type="button" :aria-label="showPassword ? '隐藏密码' : '显示密码'" @click="showPassword = !showPassword"><EyeOff v-if="showPassword" :size="17" /><Eye v-else :size="17" /></button></div></label><p v-if="error" class="form-error">{{ error }}</p><button class="button button--primary button--full" type="submit" :disabled="busy">{{ busy ? '正在连接…' : '登录 Umami' }}<ArrowRight :size="17" /></button></form><div class="login-divider"><span>或者</span></div><button class="button button--secondary button--full" type="button" @click="emit('demo')">进入本地演示模式</button><small class="login-privacy">演示数据只存在于当前浏览器会话中</small></div></div>
  </main>
</template>
