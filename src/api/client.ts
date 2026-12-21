import { normalizeActivity, normalizeRealtimeCounts, normalizePoints, normalizeMetricRows, normalizeStats, normalizeWebsites } from '../utils/normalize'
import { metricTypes, type AuthUser, type MetricFilter, type RealtimeSnapshot, type SiteSnapshot, type Website } from '../types'

const proxy = import.meta.env.DEV && import.meta.env.VITE_PROXY_TARGET?.trim()
const configuredBase = proxy ? '' : import.meta.env.VITE_UMAMI_URL?.trim().replace(/\/+$/, '') || ''
export const umamiBase = proxy || configuredBase || window.location.origin

const CACHE_TTL_MS = 60_000

function emptyMetrics(): SiteSnapshot['metrics'] {
  const metrics = {} as SiteSnapshot['metrics']
  for (const type of metricTypes) metrics[type] = []
  return metrics
}

export class ApiClient {
  private token: string | null = localStorage.getItem('umami-lens-token')
  private cache = new Map<string, { data: unknown; expiresAt: number }>()
  private inFlight = new Map<string, Promise<unknown>>()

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

  async verifySession(): Promise<AuthUser> {
    return this.request<AuthUser>('/api/auth/verify', { method: 'POST' })
  }

  logout(): void {
    this.token = null
    this.clearCache()
    localStorage.removeItem('umami-lens-token')
  }

  async getWebsites(): Promise<Website[]> {
    return normalizeWebsites(await this.request('/api/me/websites?includeTeams=true&pageSize=100'))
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

  async getOverviewSnapshot(website: Website, startAt: number, endAt: number, unit: string): Promise<SiteSnapshot> {
    const prefix = `/api/websites/${website.id}`
    const query = this.buildQuery(startAt, endAt)
    const [stats, series, active] = await Promise.all([
      this.requestCached(`${prefix}/stats?${query}&compare=prev`),
      this.requestCached<Record<string, unknown>>(`${prefix}/pageviews?${query}&unit=${unit}`),
      this.getActive(website.id),
    ])
    return {
      website, active, metrics: emptyMetrics(), stats: normalizeStats(stats),
      series: { views: normalizePoints(series.pageviews), visitors: normalizePoints(series.sessions) },
    }
  }

  async getSiteMetrics(website: Website, startAt: number, endAt: number, filters: MetricFilter[] = []): Promise<SiteSnapshot['metrics']> {
    const prefix = `/api/websites/${website.id}`
    const query = this.buildQuery(startAt, endAt, filters)
    const metrics = emptyMetrics()
    await Promise.all(metricTypes.map(async type => {
      const limit = type === 'country' ? 250 : 15
      metrics[type] = normalizeMetricRows(await this.requestCached(`${prefix}/metrics?${query}&type=${type}&limit=${limit}`))
    }))
    return metrics
  }

  async getSnapshot(website: Website, startAt: number, endAt: number, unit: string, filters: MetricFilter[] = []): Promise<SiteSnapshot> {
    const prefix = `/api/websites/${website.id}`
    const query = this.buildQuery(startAt, endAt, filters)
    const [stats, series, active, metrics] = await Promise.all([
      this.requestCached(`${prefix}/stats?${query}&compare=prev`),
      this.requestCached<Record<string, unknown>>(`${prefix}/pageviews?${query}&unit=${unit}`),
      this.getActive(website.id),
      this.getSiteMetrics(website, startAt, endAt, filters),
    ])
    return {
      website, active, metrics, stats: normalizeStats(stats),
      series: { views: normalizePoints(series.pageviews), visitors: normalizePoints(series.sessions) },
    }
  }

  async getActive(id: string): Promise<number> {
    const payload = await this.requestCached<Record<string, unknown>>(`/api/websites/${id}/active`, 15_000)
    return Number(payload.visitors) || 0
  }

  async getRealtime(id: string): Promise<RealtimeSnapshot> {
    const [payload, active] = await Promise.all([
      this.request<Record<string, unknown>>(`/api/realtime/${id}`),
      this.getActive(id),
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

  private requestCached<T>(path: string, ttlMs = CACHE_TTL_MS): Promise<T> {
    const hit = this.cache.get(path)
    if (hit && hit.expiresAt > Date.now()) return Promise.resolve(hit.data as T)
    const pending = this.inFlight.get(path)
    if (pending) return pending as Promise<T>
    const promise = this.request<T>(path).then(data => {
      this.cache.set(path, { data, expiresAt: Date.now() + ttlMs })
      return data
    }).finally(() => {
      this.inFlight.delete(path)
    })
    this.inFlight.set(path, promise)
    return promise
  }

  private setToken(token: string): void {
    this.token = token
    localStorage.setItem('umami-lens-token', token)
  }

  private async request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}) },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const message = payload && typeof payload === 'object' && 'message' in payload ? String((payload as Record<string, unknown>).message) : `请求失败（${response.status}）`
      throw new Error(message)
    }
    return payload as T
  }
}
