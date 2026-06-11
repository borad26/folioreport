// Folioreport — basic uptime / response-time check
//
// Issues a single request to a URL with a 10s timeout and reports whether
// it responded and how long it took. Returns null only if measurement
// itself is impossible; a failed/timed-out request still resolves with
// isUp: false so callers can record a "down" data point.

const TIMEOUT_MS = 10_000

export interface UptimeResult {
  isUp: boolean
  responseTimeMs: number
}

export async function checkUptime(url: string): Promise<UptimeResult | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)

  const start = performance.now()
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow',
    })
    const responseTimeMs = Math.round(performance.now() - start)

    return {
      // Treat any non-5xx response as "up" — the site answered.
      isUp: res.status < 500,
      responseTimeMs,
    }
  } catch (error) {
    // Network error or timeout (AbortError) — the site is effectively down.
    const responseTimeMs = Math.round(performance.now() - start)
    console.error('checkUptime: request failed', error)
    return { isUp: false, responseTimeMs }
  } finally {
    clearTimeout(timeout)
  }
}
