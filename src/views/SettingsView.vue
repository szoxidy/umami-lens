<script setup lang="ts">
import { Check, Copy, Globe2, Pencil, Plus, RotateCcw, Save, Trash2 } from 'lucide-vue-next'
import { umamiBase } from '../api/client'
import { computed, ref, watch } from 'vue'
import ModalDialog from '../components/ModalDialog.vue'
import SiteAvatar from '../components/SiteAvatar.vue'
import type { Website } from '../types'

const props = defineProps<{ websites: Website[]; demo: boolean; busy: boolean; message: string }>()
const emit = defineEmits<{ add: [name: string, domain: string]; update: [id: string, name: string, domain: string]; reset: [site: Website]; remove: [site: Website]; password: [current: string, next: string]; select: [site: Website] }>()

const activeTab = ref<'sites' | 'account'>('sites')
const editing = ref<Website | null>(null)
const trackingSite = ref<Website | null>(null)
const modal = ref<'add' | 'edit' | 'reset' | 'delete' | 'tracking' | null>(null)
const name = ref('')
const domain = ref('')
const confirmName = ref('')
const currentPassword = ref('')
const newPassword = ref('')
const copied = ref(false)
const copyFailed = ref(false)
const connectionLabel = computed(() => props.demo ? '本地演示' : umamiBase.replace(/\/$/, '') + '/api')
const trackingCode = computed(() => {
  const script = document.createElement('script')
  script.defer = true
  script.src = (props.demo ? location.origin : umamiBase.replace(/\/$/, '')) + '/script.js'
  script.dataset.websiteId = trackingSite.value?.id
  return script.outerHTML
})

watch(() => props.message, message => {
  if (message) {
    currentPassword.value = ''
    newPassword.value = ''
  }
})

function openAdd() {
  editing.value = null
  name.value = ''
  domain.value = ''
  modal.value = 'add'
}

function openEdit(site: Website) {
  editing.value = site
  name.value = site.name
  domain.value = site.domain
  modal.value = 'edit'
}

function openTracking(site: Website) {
  trackingSite.value = site
  copied.value = false
  copyFailed.value = false
  modal.value = 'tracking'
}

function openDanger(site: Website, action: 'reset' | 'delete') {
  editing.value = site
  confirmName.value = ''
  modal.value = action
}

function confirmAction() {
  const site = editing.value
  if (!site || props.busy || confirmName.value !== site.name) return
  if (modal.value === 'reset') emit('reset', site)
  else if (modal.value === 'delete') emit('remove', site)
  modal.value = null
}

function submitWebsite() {
  if (editing.value) emit('update', editing.value.id, name.value, domain.value)
  else emit('add', name.value, domain.value)
  modal.value = null
}

async function copyScript() {
  copyFailed.value = false
  try {
    await navigator.clipboard.writeText(trackingCode.value)
    copied.value = true
  } catch {
    copied.value = false
    copyFailed.value = true
  }
}
</script>

<template>
  <section class="view-stack settings-view">
    <header class="page-heading"><h1>站点与设置</h1></header>
    <p v-if="message" class="success-banner"><Check :size="16" />{{ message }}</p>
    <nav class="settings-tabs" aria-label="设置分类">
      <button type="button" :class="{ active: activeTab === 'sites' }" @click="activeTab = 'sites'">站点管理</button>
      <button type="button" :class="{ active: activeTab === 'account' }" @click="activeTab = 'account'">账号安全</button>
    </nav>

    <div v-if="activeTab === 'sites'" class="settings-panel">
      <article class="settings-card settings-card--wide">
        <header class="card-heading">
          <h2>全部站点 <span class="settings-count">{{ websites.length }}</span></h2>
          <button class="button button--primary button--icon" :disabled="busy" type="button" @click="openAdd">
            <Plus :size="17" />添加站点
          </button>
        </header>
        <div class="website-list">
          <div v-for="site in websites" :key="site.id" class="website-row">
            <button class="website-row__main" type="button" @click="emit('select', site)">
              <SiteAvatar :name="site.name" :domain="site.domain" :size="36" :demo="demo" />
              <span><strong translate="no" class="notranslate">{{ site.name }}</strong><small translate="no" class="notranslate">{{ site.domain }}</small></span>
            </button>
            <div class="website-row__actions">
              <button :disabled="busy" class="settings-action" type="button" @click="openTracking(site)"><Copy :size="15" />追踪代码</button>
              <button :disabled="busy" class="settings-action" type="button" @click="openEdit(site)"><Pencil :size="15" />编辑</button>
              <button :disabled="busy" class="settings-action settings-action--danger" type="button" @click="openDanger(site, 'reset')"><RotateCcw :size="15" />重置</button>
              <button :disabled="busy" class="settings-action settings-action--danger" type="button" @click="openDanger(site, 'delete')"><Trash2 :size="15" />删除</button>
            </div>
          </div>
          <div v-if="!websites.length" class="settings-empty"><Globe2 :size="20" /><span>还没有站点，先添加一个站点。</span></div>
        </div>
      </article>
    </div>

    <div v-else class="settings-panel settings-panel--account">
      <article class="settings-card settings-card--account">
        <header class="card-heading"><div><h2>修改密码</h2><p class="settings-card__subline">更新 Umami 账号的登录密码。</p></div></header>
        <form class="account-form" @submit.prevent="emit('password', currentPassword, newPassword)">
          <label>当前密码<input v-model="currentPassword" type="password" autocomplete="current-password" required /></label>
          <label>新密码<input v-model="newPassword" type="password" autocomplete="new-password" minlength="8" required /></label>
          <button class="button button--primary button--icon" type="submit" :disabled="busy"><Save :size="16" />保存新密码</button>
        </form>
      </article>
      <article class="settings-card settings-card--account connection-card">
        <header class="card-heading"><div><h2>连接信息</h2></div><Globe2 :size="18" class="muted-icon" /></header>
        <div class="connection-row"><span>{{ demo ? '数据来源' : 'Umami API' }}</span><strong translate="no" class="notranslate">{{ connectionLabel }}</strong></div>

      </article>
    </div>

    <ModalDialog v-if="modal === 'add' || modal === 'edit'" :title="modal === 'add' ? '添加站点' : '编辑站点'" :description="modal === 'add' ? '填写站点名称和域名，保存后即可复制追踪代码。' : '更新名称和域名不会影响历史数据。'" @close="modal = null"><form class="modal-form" @submit.prevent="submitWebsite"><label>站点名称<input v-model.trim="name" translate="no" class="notranslate" required placeholder="例如 Product Docs" /></label><label>域名<input v-model.trim="domain" translate="no" class="notranslate" required placeholder="example.org" /></label><button class="button button--primary button--full" type="submit" :disabled="busy"><Save :size="16" />保存站点</button></form></ModalDialog>
    <ModalDialog v-if="modal === 'tracking'" title="追踪代码" @close="modal = null">
      <div class="tracking-modal">
        <p>将以下代码放入 <strong class="notranslate" translate="no">{{ trackingSite?.domain }}</strong> 的 &lt;head&gt; 中。</p>
        <pre translate="no" class="notranslate">{{ trackingCode }}</pre>
        <button class="button button--secondary button--full" type="button" @click="copyScript">
          <Check v-if="copied" :size="16" /><Copy v-else :size="16" />{{ copied ? '已复制追踪代码' : '复制追踪代码' }}
        </button>
        <p v-if="copyFailed" role="alert" class="form-error">无法访问剪贴板，请选中上方代码手动复制。</p>
      </div>
    </ModalDialog>
    <ModalDialog v-if="modal === 'reset' || modal === 'delete'" :title="modal === 'reset' ? '重置站点数据' : '删除站点'"
      :description="modal === 'reset' ? '所有历史数据将永久清除。' : '站点及其统计数据将永久删除。'" @close="modal = null">
      <form class="modal-form" @submit.prevent="confirmAction">
        <label>请输入站点名称 <strong class="notranslate" translate="no">{{ editing?.name }}</strong>
          <input v-model="confirmName" autocomplete="off" required />
        </label>
        <button class="button button--danger-solid button--full" type="submit" :disabled="busy || confirmName !== editing?.name">
          {{ modal === 'reset' ? '确认重置数据' : '确认删除站点' }}
        </button>
      </form>
    </ModalDialog>
  </section>
</template>
