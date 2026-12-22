import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClient } from './client'
import type { Website } from '../types'

const siteA: Website = { id: 'site-a', name: 'A', domain: 'a.example.test' }
const siteB: Website = { id: 'site-b', name: 'B', domain: 'b.example.test' }

function response(payload: unknown): Response {
  return new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

function payloadFor(url: string): unknown {
  if (url.includes('/stats?')) return { pageviews: 10, visitors: 5, visits: 6, bounces: 2, totaltime: 120, comparison: {} }
  if (url.includes('/pageviews?')) return { pageviews: [{ x: 1, y: 2 }], sessions: [{ x: 1, y: 1 }] }
  if (url.includes('/metrics?')) return [{ x: 'value', y: 1 }]
  return null
}

afterEach(() => vi.restoreAllMocks())

describe('ApiClient request scheduling', () => {
  it('reuses A -> B -> A overview data without extra fetches', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => response(payloadFor(String(input))))
    vi.stubGlobal('fetch', fetchMock)
    const client = new ApiClient('/umami')

    await client.getOverviewSnapshot(siteA, 0, 100, 'day')
    await client.getOverviewSnapshot(siteB, 0, 100, 'day')
    await client.getOverviewSnapshot(siteA, 0, 100, 'day')

    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('aborts the previous site-detail batch on a fast site switch', async () => {
    let firstSignal: AbortSignal | undefined
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('site-a')) {
        firstSignal = init?.signal ?? undefined
        return new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true })
        })
      }
      return Promise.resolve(response([{ x: 'value', y: 1 }]))
    })
    vi.stubGlobal('fetch', fetchMock)
    const client = new ApiClient('/umami')

    const first = client.getSiteMetrics(siteA, 0, 100, [], ['path'])
    await client.getSiteMetrics(siteB, 0, 100, [], ['path'])
    await expect(first).rejects.toMatchObject({ name: 'AbortError' })
    expect(firstSignal?.aborted).toBe(true)
  })

  it('loads five detail dimensions cold and one hidden dimension on demand', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => response(payloadFor(String(input))))
    vi.stubGlobal('fetch', fetchMock)
    const client = new ApiClient('/umami')

    await client.getSiteMetrics(siteA, 0, 100)
    expect(fetchMock).toHaveBeenCalledTimes(5)

    await client.getSiteMetrics(siteA, 0, 100, [], ['os'])
    expect(fetchMock).toHaveBeenCalledTimes(6)
    await client.getSiteMetrics(siteA, 0, 100, [], ['os'])
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })
})
