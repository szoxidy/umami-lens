export type Theme = 'light' | 'dark'
export type Page = 'overview' | 'realtime' | 'settings' | 'site'
export type RangeKey = '24h' | '7d' | '30d' | '90d'
export const metricTypes = ['path', 'entry', 'exit', 'referrer', 'channel', 'country', 'region', 'device', 'browser', 'os', 'event'] as const
export type MetricType = typeof metricTypes[number]
export type MetricFilter = { type: MetricType; value: string }

export type Website = {
  id: string
  name: string
  domain: string
  createdAt?: string
  shareId?: string
}

export type MetricPoint = {
  x: number
  y: number
}

export type StatComparison = {
  pageviews?: number
  visitors?: number
  visits?: number
  bounces?: number
  totaltime?: number
}

export type SiteStats = {
  pageviews: number
  visitors: number
  visits: number
  bounces: number
  totaltime: number
  comparison: StatComparison
}

export type MetricRow = {
  country?: string
  x: string
  y: number
}

export type Series = {
  views: MetricPoint[]
  visitors: MetricPoint[]
}

export type SiteSnapshot = {
  website: Website
  stats: SiteStats
  series: Series
  metrics: Record<MetricType, MetricRow[]>
  active: number
}

export type RealtimeSnapshot = {
  active: number
  activity: { type: 'event' | 'path'; value: string; time: number }[]
  countries: MetricRow[]
  urls: MetricRow[]
  referrers: MetricRow[]
  events: MetricRow[]
  series: Series
  totals: {
    views: number
    visitors: number
  }
  timestamp: number
}

export type AuthUser = {
  id: string
  username: string
  role?: string
  isAdmin?: boolean
  teams?: unknown[]
}

export type ApiResponse<T> = T | { data: T; count?: number }
