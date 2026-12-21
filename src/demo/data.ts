import { metricTypes, type MetricFilter } from '../types'
import type { MetricRow, RangeKey, RealtimeSnapshot, Series, SiteSnapshot, Website } from '../types'
import { regionCountry } from '../utils/labels'

const now = Date.now()
const colors = ['#3478f6', '#7c5cff', '#de6b48', '#2d9d78', '#c98b2e', '#c05b87']

export const demoWebsites: Website[] = [
  { id: 'demo-docs', name: 'Product Docs', domain: 'docs.example.org' },
  { id: 'demo-store', name: 'Field Store', domain: 'shop.example.org' },
  { id: 'demo-blog', name: 'Studio Journal', domain: 'journal.example.org' },
  { id: 'demo-status', name: 'Status Page', domain: 'status.example.org' },
  { id: 'demo-community', name: 'Community Hub', domain: 'community.example.org' },
  { id: 'demo-campaign', name: 'Launch Campaign', domain: 'launch.example.org' },
]

export const demoSnapshots: Record<string, SiteSnapshot> = Object.fromEntries(demoWebsites.map((website, index) => {
  const base = 520 + index * 180
  const average = 90 + index * 22
  const previousAverage = 84 + index * 20
  const stats = { pageviews: base * 12, visitors: base, visits: base * 2, bounces: Math.round(base * 0.28), totaltime: base * 2 * average, comparison: { pageviews: base * 10.6, visitors: base * 0.92, visits: base * 1.85, bounces: base * 0.3, totaltime: base * 1.85 * previousAverage } }
  return [website.id, { website, stats, series: createSeries(base * 12 / 30, index), metrics: createMetrics(index), active: index === 3 ? 0 : 3 + index * 2 }]
}))

export function createDemoRealtime(siteId: string): RealtimeSnapshot {
  const index = demoWebsites.findIndex((site) => site.id === siteId)
  const base = 16 + Math.max(index, 0) * 5
  const timestamp = Date.now()
  const activity: RealtimeSnapshot['activity'] = [
    { type: 'path', value: '/pricing', time: timestamp - 5000 },
    { type: 'event', value: 'reading_depth', time: timestamp - 19000 },
    { type: 'path', value: '/docs/getting-started', time: timestamp - 31000 },
    { type: 'event', value: 'copy_script', time: timestamp - 68000 },
    { type: 'path', value: '/', time: timestamp - 96000 },
  ]
  return { activity, active: demoSnapshots[siteId].active, countries: metricRows(['CN', 'US', 'JP', 'DE'], [base * 2.8, base * 1.6, base * 0.8, base * 0.4]), urls: metricRows(['/pricing', '/', '/docs/getting-started', '/changelog'], [24, 19, 12, 8]), referrers: metricRows(['direct', 'search', 'github.com', 'newsletter'], [26, 14, 10, 6]), events: metricRows(['signup', 'download', 'copy_script', 'search'], [12, 9, 6, 4]), series: createSeries(base, index, 30, 60000, Date.now()), totals: { views: base * 4, visitors: base }, timestamp }
}

export function demoPeriod(snapshot: SiteSnapshot, index: number, range: RangeKey, offset: number) {
  const hours = range === '24h'
  const count = parseInt(range)
  const step = hours ? 3600000 : 86400000
  const end = now - count * step * offset
  const factor = (hours ? 1 / 30 : count / 30) * (1 - (offset % 6) * 0.05)
  const stats = snapshot.stats
  const scale = (n: number) => Math.round(n * factor)
  const comparison = Object.fromEntries(Object.entries(stats.comparison).map(([key, n]) => [key, scale(n)]))
  const metrics = { ...snapshot.metrics }
  for (const type of metricTypes) {
    metrics[type] = metrics[type].map(row => ({ ...row, y: scale(row.y) })).filter(row => row.y > 0)
  }
  return {
    ...snapshot, metrics,
    series: createSeries(scale(stats.pageviews) / count, index + offset, count, step, end),
    stats: {
      visitors: scale(stats.visitors), visits: scale(stats.visits), pageviews: scale(stats.pageviews),
      bounces: scale(stats.bounces), totaltime: scale(stats.totaltime), comparison,
    },
  }
}

function createSeries(base: number, seed: number, count = 30, step = 86400000, end = now): Series {
  const start = end - (count - 1) * step
  return {
    views: Array.from({ length: count }, (_, index) => ({ x: start + index * step, y: Math.round(base * (1.05 + Math.sin(index * 0.7 + seed) * 0.18 + (index % 4) * 0.03)) })),
    visitors: Array.from({ length: count }, (_, index) => ({ x: start + index * step, y: Math.round(base * (0.48 + Math.sin(index * 0.62 + seed * 0.5) * 0.1 + (index % 5) * 0.02)) })),
  }
}

function createMetrics(seed: number): SiteSnapshot['metrics'] {
  return {
    path: metricRows(['/docs/getting-started', '/pricing', '/', '/guides/teams', '/changelog', '/blog'], [42 + seed, 31, 24, 18, 14, 8]),
    entry: metricRows(['/', '/docs/getting-started', '/pricing', '/blog', '/guides/teams'], [51, 24, 20, 11, 7]),
    exit: metricRows(['/pricing', '/checkout', '/changelog', '/', '/docs/getting-started'], [37, 29, 21, 15, 9]),
    channel: metricRows(['direct', 'organicSearch', 'referral', 'email', 'organicSocial'], [48, 32 - seed, 22, 14, 9]),
    referrer: metricRows(['direct', 'google.com', 'github.com', 'newsletter', 'x.com', 'bing.com'], [48, 30 - seed, 22, 14, 9, 2]),
    country: metricRows(['CN', 'US', 'JP', 'SG', 'GB', 'DE', 'FR', 'CA', 'AU', 'KR', 'NL', 'BR', 'HK', 'TW'], [56, 34, 18, 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2]),
    region: metricRows(['CN-GD', 'CN-BJ', 'CN-ZJ', 'CN-SH', 'CN-SC', 'CN-HN', 'US-CA', 'US-NY', 'JP-13'], [28, 22, 18, 15, 11, 9, 14, 8, 6]),
    device: metricRows(['desktop', 'mobile', 'laptop', 'tablet'], [52, 42, 10, 8]),
    browser: metricRows(['Chrome', 'Safari', 'Firefox', 'Edge', 'WeChat', 'Brave'], [61, 27, 10, 7, 4, 2]),
    os: metricRows(['Windows', 'macOS', 'Android', 'iOS', 'Linux', 'HarmonyOS'], [39, 26, 23, 17, 5, 3]),
    event: metricRows(['reading_depth', 'effective_stay', 'copy_script', 'outbound', 'cross_site', 'anomaly'], [22, 17, 13, 11, 7, 3]),
  }
}

function metricRows(labels: string[], values: number[]): MetricRow[] {
  return labels.map((x, index) => ({ x, y: values[index] ?? 0 }))
}

export const demoPalette = colors

// Demo data contains aggregate counts. Estimate intersections from dimension shares.
export function filterDemo(snapshot: SiteSnapshot, filters: MetricFilter[]): SiteSnapshot {
  const { metrics, stats, series } = snapshot
  const share = filters.reduce((ratio, { type, value }) => {
    const rows = metrics[type]
    const total = rows.reduce((sum, row) => sum + row.y, 0)
    return ratio * (rows.find(row => row.x === value)?.y ?? 0) / Math.max(total, 1)
  }, 1)
  const count = (value: number) => Math.round(value * share)
  const scale = <T extends { y: number }>(rows: T[]) => rows.map(row => ({ ...row, y: count(row.y) }))
  const filtered = { ...metrics }
  for (const type of metricTypes) {
    const filter = filters.find(item => item.type === type)
    filtered[type] = filter
      ? metrics[type].filter(row => row.x === filter.value).map(row => ({ ...row, y: count(stats.visitors) }))
      : scale(metrics[type]).filter(row => row.y)
  }
  const country = filters.find(filter => filter.type === 'country')
  if (country) filtered.region = filtered.region.filter(row => regionCountry(row.x) === country.value.toUpperCase())
  const comparison = Object.fromEntries(Object.entries(stats.comparison).map(([key, value]) => [key, count(value)]))
  return {
    ...snapshot, metrics: filtered,
    stats: {
      visitors: count(stats.visitors), pageviews: count(stats.pageviews), visits: count(stats.visits),
      bounces: count(stats.bounces), totaltime: count(stats.totaltime), comparison,
    },
    series: { views: scale(series.views), visitors: scale(series.visitors) },
  }
}
