import { describe, expect, it } from 'vitest'
import { normalizeActivity, normalizeRealtimeCounts, normalizeMetricRows, normalizePoints, normalizeStats, normalizeWebsites } from './normalize'
import { localizeMetric } from './labels'

describe('external response normalization', () => {
  it('keeps object and tuple trend points, including zero traffic', () => {
    expect(normalizePoints([{ x: '2026-01-01T00:00:00Z', y: '7' }, [123, 0], { x: 'bad', y: 1 }]))
      .toEqual([{ x: Date.UTC(2026, 0, 1), y: 7 }, { x: 123, y: 0 }])
  })

  it('keeps region ownership, realtime counts and event order', () => {
    expect(normalizeMetricRows([{ x: 'Ontario', y: 3, country: 'ca' }])).toEqual([{ x: 'Ontario', y: 3, country: 'CA' }])
    expect(normalizeRealtimeCounts({ CN: 8, JP: 16 })).toEqual([{ x: 'JP', y: 16 }, { x: 'CN', y: 8 }])
    expect(normalizeActivity([
      { __type: 'event', eventName: 'copy', createdAt: 2000 },
      { __type: 'pageview', urlPath: '/', createdAt: 1000 },
      { __type: 'session', urlPath: '/', createdAt: 1000 },
    ])).toEqual([{ type: 'event', value: 'copy', time: 2000 }, { type: 'path', value: '/', time: 1000 }])
  })

  it('accepts both bare and wrapped website arrays', () => {
    expect(normalizeWebsites([{ id: 'a', name: 'Docs', domain: 'docs.example' }])).toHaveLength(1)
    expect(normalizeWebsites({ data: [{ id: 'a', name: 'Docs', domain: 'docs.example' }] })).toHaveLength(1)
    expect(normalizeWebsites({ data: [{ id: 3, name: 'invalid' }] })).toEqual([])
  })

  it('normalizes stats and ignores malformed values', () => {
    expect(normalizeStats({ pageviews: '12480', visitors: 800, comparison: { visitors: 720 } })).toEqual({
      pageviews: 12480,
      visitors: 800,
      visits: 0,
      bounces: 0,
      totaltime: 0,
      comparison: { pageviews: undefined, visitors: 720, visits: undefined, bounces: undefined, totaltime: undefined },
    })
  })

  it('normalizes metric rows and localizes common values', () => {
    expect(normalizeMetricRows([{ x: 'Guangdong', y: '40' }, { x: 'bad', y: null }])).toEqual([{ x: 'Guangdong', y: 40 }])
    expect(localizeMetric('region', 'Guangdong')).toBe('广东')
    expect(localizeMetric('device', 'mobile')).toBe('移动端')
    expect(localizeMetric('country', 'CN')).toBe('中国')
  })
})
