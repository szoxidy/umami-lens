import { normalizeActivity, normalizeMetricRows, normalizePoints, normalizeRealtimeCounts, normalizeStats, normalizeWebsites } from '../utils/normalize'
import { metricTypes, type AuthUser, type MetricFilter, type MetricType, type RangeKey, type RealtimeSnapshot, type SiteSnapshot, type Website } from '../types'

const proxy = import.meta.env.DEV && import.meta.env.VITE_PROXY_TARGET?.trim()
const configuredBase = proxy ? '' : import.meta.env.VITE_UMAMI_URL?.trim().replace(/\/+$/, '') || ''
const browserOrigin = typeof window === 'undefined' ? '' : window.location.origin
export const umamiBase = proxy || configuredBase || browserOrigin

const DEFAULT_TTL_MS = 60_000
const REALTIME_TTL_MS = 5_000
const MAX_CACHE_ENTRIES = 160
export const detailMetricTypes: MetricType[] = ['country', 'path', 'referrer', 'browser', 'event']

export function cacheTtl(range: RangeKey, offset = 0): number {
  if (offset > 0) return 10 * 60_000
  return range === '24h' ? 30_000 : 60_000
}

export function isAbortError(cause: unknown): boolean {
  return (typeof DOMException !== 'undefined' && cause instanceof DOMException && cause.name === 'AbortError')
    || (cause instanceof Error && cause.name === 'AbortError')
}

function emptyMetrics(): SiteSnapshot['metrics'] {
  const metrics = {} as SiteSnapshot['metrics']
  for (const type of metricTypes) metrics[type] = []
  return metrics
}

type CacheEntry = { data: unknown; freshUntil: number; staleUntil: number }
type RequestContext = { controller: AbortController; slot: string; pending: number }

export class ApiClient {
  private token: string | null = typeof localStorage === 'undefined' ? null : localStorage.getItem('umami-lens-token')
  private cache = new Map<string, CacheEntry>()
  private inFlight = new Map<string, { promise: Promise<unknown>; signal: AbortSignal }>()
  private slots = new Map<string, AbortController>()

  constructor(private readonly baseUrl = configuredBase) {}

  clearCache(): void {
    this.cache.clear()
  }

  get isAuthenticated(): boolean {
    return Boolean(this.token)
  }

  async login(username: string, password: string): Promise<{ user?: AuthUser; requiresTwoFactor?: boolean; partialToken?: string }> {
    const payload = await this.request<unknown>('/api/auth/login', { method: 'POST', body: { username, password } })
    const source = payload as Record<string, unknown>
    if (source.token && typeof source.token === 'string') this.setToken(source.token)
    return {
      user: source.user as AuthUser | undefined,
      requiresTwoFactor: source.requiresTwoFactor === true,
      partialToken: typeof source.partialToken === 'string' ? source.partialToken : undefined,
    }
  }

  async verifyTwoFactor(token: string, code: string): Promise<AuthUser | undefined> {
    const payload = await this.request<Record<string, unknown>>('/api/2fa/verify', { method: 'POST', body: { token, code } })
    if (typeof payload.token === 'string') this.setToken(payload.token)
    return payload.user as AuthUser | undefined
  }

  logout(): void {
    this.token = null
    this.clearCache()
    for (const controller of this.slots.values()) controller.abort()
    this.slots.clear()
    if (typeof localStorage !== 'undefined') localStorage.removeItem('umami-lens-token')
  }

  async getWebsites(): Promise<Website[]> {
    return normalizeWebsites(await this.request('/api/me/websites?includeTeams=true&pageSize=100'))
  }

  async getOverviewSnapshot(website: Website, startAt: number, endAt: number, unit: string, ttlMs = DEFAULT_TTL_MS): Promise<SiteSnapshot> {
    const prefix = `/api/websites/${website.id}`
    const query = this.buildQuery(startAt, endAt)
    const context = this.beginRequest(`overview:${website.id}`)
    const [stats, series] = await Promise.all([
      this.requestCached(`${prefix}/stats?${query}&compare=prev`, ttlMs, context),
      this.requestCached<Record<string, unknown>>(`${prefix}/pageviews?${query}&unit=${unit}`, ttlMs, context),
    ])
    return {
      website, metrics: emptyMetrics(), stats: normalizeStats(stats),
      series: { views: normalizePoints(series.pageviews), visitors: normalizePoints(series.sessions) },
    }
  }

  async getSiteMetrics(website: Website, startAt: number, endAt: number, filters: MetricFilter[] = [], types: MetricType[] = detailMetricTypes, ttlMs = DEFAULT_TTL_MS, slot = 'siteDetail'): Promise<Partial<SiteSnapshot['metrics']>> {
    const context = this.beginRequest(slot)
    return this.loadSiteMetrics(website, startAt, endAt, filters, types, ttlMs, context)
  }

  async getSnapshot(website: Website, startAt: number, endAt: number, unit: string, filters: MetricFilter[] = [], ttlMs = DEFAULT_TTL_MS): Promise<SiteSnapshot> {
    const prefix = `/api/websites/${website.id}`
    const query = this.buildQuery(startAt, endAt, filters)
    const context = this.beginRequest('filters')
    const types = [...new Set([...detailMetricTypes, ...filters.map(filter => filter.type)])]
    const [stats, series, partialMetrics] = await Promise.all([
      this.requestCached(`${prefix}/stats?${query}&compare=prev`, ttlMs, context),
      this.requestCached<Record<string, unknown>>(`${prefix}/pageviews?${query}&unit=${unit}`, ttlMs, context),
      this.loadSiteMetrics(website, startAt, endAt, filters, types, ttlMs, context),
    ])
    return {
      website, metrics: { ...emptyMetrics(), ...partialMetrics }, stats: normalizeStats(stats),
      series: { views: normalizePoints(series.pageviews), visitors: normalizePoints(series.sessions) },
    }
  }

  async getActive(id: string, context?: RequestContext): Promise<number> {
    const payload = await this.requestCached<Record<string, unknown>>(`/api/websites/${id}/active`, REALTIME_TTL_MS, context)
    return Number(payload.visitors) || 0
  }

  async getRealtime(id: string): Promise<RealtimeSnapshot> {
    const context = this.beginRequest('realtime')
    const [payload, active] = await Promise.all([
      this.requestCached<Record<string, unknown>>(`/api/realtime/${id}`, REALTIME_TTL_MS, context),
      this.getActive(id, context),
    ])
    const series = payload.series as Record<string, unknown> | undefined
    return {
      active, activity: normalizeActivity(payload.events),
      countries: normalizeRealtimeCounts(payload.countries),
      urls: normalizeRealtimeCounts(payload.urls),
      referrers: normalizeRealtimeCounts(payload.referrers),
      events: normalizeMetricRows(payload.events),
      series: { views: normalizePoints(series?.views), visitors: normalizePoints(series?.visitors) },
      totals: { views: Number((payload.totals as Record<string, unknown> | undefined)?.views) || 0, visitors: Number((payload.totals as Record<string, unknown> | undefined)?.visitors) || 0 },
      timestamp: Number(payload.timestamp) || Date.now(),
    }
  }

  async addWebsite(name: string, domain: string): Promise<Website> {
    this.clearCache()
    return this.request<Website>('/api/websites', { method: 'POST', body: { name, domain } })
  }

  async updateWebsite(id: string, name: string, domain: string): Promise<Website> {
    this.clearCache()
    return this.request<Website>(`/api/websites/${id}`, { method: 'POST', body: { name, domain } })
  }

  async resetWebsite(id: string): Promise<void> {
    this.clearCache()
    await this.request(`/api/websites/${id}/reset`, { method: 'POST' })
  }

  async deleteWebsite(id: string): Promise<void> {
    this.clearCache()
    await this.request(`/api/websites/${id}`, { method: 'DELETE' })
  }

  async updatePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.request('/api/me/password', { method: 'POST', body: { currentPassword, newPassword } })
  }

  private async loadSiteMetrics(website: Website, startAt: number, endAt: number, filters: MetricFilter[], types: MetricType[], ttlMs: number, context: RequestContext): Promise<Partial<SiteSnapshot['metrics']>> {
    const prefix = `/api/websites/${website.id}`
    const query = this.buildQuery(startAt, endAt, filters)
    const metrics: Partial<SiteSnapshot['metrics']> = {}
    await Promise.all(types.map(async type => {
      const limit = type === 'country' ? 250 : 15
      metrics[type] = normalizeMetricRows(await this.requestCached(`${prefix}/metrics?${query}&type=${type}&limit=${limit}`, ttlMs, context))
    }))
    return metrics
  }

  private buildQuery(startAt: number, endAt: number, filters: MetricFilter[] = []): URLSearchParams {
    const query = new URLSearchParams({
      startAt: String(startAt), endAt: String(endAt), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    for (const { type, value } of filters) {
      const field = type === 'entry' || type === 'exit' ? 'path' : type
      query.set(field, value ? `eq.${value}` : 'ns.')
    }
    return query
  }

  private beginRequest(slot: string): RequestContext {
    this.slots.get(slot)?.abort()
    const context = { slot, controller: new AbortController(), pending: 0 }
    this.slots.set(slot, context.controller)
    return context
  }

  private requestCached<T>(path: string, ttlMs = DEFAULT_TTL_MS, context = this.beginRequest(path)): Promise<T> {
    const now = Date.now()
    const hit = this.cache.get(path)
    if (hit) {
      this.cache.delete(path)
      this.cache.set(path, hit)
      if (hit.freshUntil > now) return Promise.resolve(hit.data as T)
      if (hit.staleUntil > now) {
        void this.fetchCached<T>(path, ttlMs, context).catch(() => undefined)
        return Promise.resolve(hit.data as T)
      }
      this.cache.delete(path)
    }
    return this.fetchCached<T>(path, ttlMs, context)
  }

  private fetchCached<T>(path: string, ttlMs: number, context: RequestContext): Promise<T> {
    const existing = this.inFlight.get(path)
    if (existing && !existing.signal.aborted) return existing.promise as Promise<T>
    if (existing) this.inFlight.delete(path)
    context.pending += 1
    const promise = this.request<T>(path, { signal: context.controller.signal }).then(data => {
      const now = Date.now()
      this.cache.delete(path)
      this.cache.set(path, { data, freshUntil: now + ttlMs, staleUntil: now + ttlMs * 4 })
      while (this.cache.size > MAX_CACHE_ENTRIES) this.cache.delete(this.cache.keys().next().value as string)
      return data
    }).finally(() => {
      if (this.inFlight.get(path)?.promise === promise) this.inFlight.delete(path)
      context.pending -= 1
      if (context.pending === 0 && this.slots.get(context.slot) === context.controller) this.slots.delete(context.slot)
    })
    this.inFlight.set(path, { promise, signal: context.controller.signal })
    return promise
  }

  private setToken(token: string): void {
    this.token = token
    if (typeof localStorage !== 'undefined') localStorage.setItem('umami-lens-token', token)
  }

  private async request<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}) },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const message = payload && typeof payload === 'object' && 'message' in payload ? String((payload as Record<string, unknown>).message) : `请求失败（${response.status}）`
      const error = new Error(message) as Error & { status?: number }
      error.status = response.status
      throw error
    }
    return payload as T
  }
}
