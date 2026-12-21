import { describe, expect, it } from 'vitest'
import { getRegionPoint } from '../data/regionCoords'
import { localizeMetric, regionCountry } from './labels'

describe('metric localization and region mapping', () => {
  it('normalizes lowercase Umami browser slugs and OS names', () => {
    expect(localizeMetric('browser', 'chrome')).toBe('Chrome')
    expect(localizeMetric('browser', 'chromium-webview')).toBe('Android WebView')
    expect(localizeMetric('browser', 'edge-chromium')).toBe('Edge')
    expect(localizeMetric('browser', 'ios')).toBe('Safari (iOS)')
    expect(localizeMetric('browser', 'ios-webview')).toBe('iOS WebView')
    expect(localizeMetric('browser', 'miui')).toBe('小米浏览器')
    expect(localizeMetric('os', 'Mac OS')).toBe('macOS')
    expect(localizeMetric('os', 'Android OS')).toBe('Android')
    expect(localizeMetric('os', 'Windows 10')).toBe('Windows 10')
  })

  it('localizes ISO-3166-2 region codes and resolves country & map coordinates', () => {
    expect(localizeMetric('region', 'CN-HN')).toBe('湖南')
    expect(localizeMetric('region', 'CN-GD')).toBe('广东')
    expect(localizeMetric('region', 'US-CA')).toBe('加利福尼亚')
    expect(localizeMetric('region', 'JP-13')).toBe('东京')
    expect(regionCountry('CN-HN')).toBe('CN')
    expect(regionCountry('US-NY')).toBe('US')
    expect(regionCountry('Guangdong')).toBe('CN')

    const hunan = getRegionPoint('CN-HN')
    const california = getRegionPoint('US-CA')
    expect(hunan).toBeDefined()
    expect(california).toBeDefined()
    expect(hunan![0]).toBeGreaterThan(700)
    expect(california![0]).toBeLessThan(260)
  })
})
