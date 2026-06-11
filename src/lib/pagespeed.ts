// Folioreport — Google PageSpeed Insights data fetching
//
// Pulls Lighthouse category scores (0-100) for a URL using the public
// PageSpeed Insights REST API. On any failure this returns null rather
// than throwing, so report generation can degrade gracefully.

const PAGESPEED_ENDPOINT =
  'https://www.googleapis.com/pagespeedonline/v5/runPagespeed'

export interface PageSpeedResult {
  performance: number
  accessibility: number
  seo: number
  bestPractices: number
}

interface LighthouseCategory {
  score: number | null
}

interface PageSpeedApiResponse {
  lighthouseResult?: {
    categories?: {
      performance?: LighthouseCategory
      accessibility?: LighthouseCategory
      seo?: LighthouseCategory
      'best-practices'?: LighthouseCategory
    }
  }
}

/**
 * Lighthouse scores arrive as a 0-1 fraction (or null). Convert to a
 * rounded 0-100 integer, defaulting missing categories to 0.
 */
function toScore(category: LighthouseCategory | undefined): number {
  if (!category || category.score == null) return 0
  return Math.round(category.score * 100)
}

export async function fetchPageSpeedData(
  url: string
): Promise<PageSpeedResult | null> {
  const apiKey = process.env.PAGESPEED_API_KEY
  if (!apiKey) {
    console.error('fetchPageSpeedData: PAGESPEED_API_KEY is not set')
    return null
  }

  const params = new URLSearchParams({
    url,
    strategy: 'DESKTOP',
    key: apiKey,
  })
  // Request every Lighthouse category we care about (params are repeated).
  for (const category of ['PERFORMANCE', 'ACCESSIBILITY', 'SEO', 'BEST_PRACTICES']) {
    params.append('category', category)
  }

  try {
    const res = await fetch(`${PAGESPEED_ENDPOINT}?${params.toString()}`)

    if (!res.ok) {
      console.error(
        `fetchPageSpeedData: API responded ${res.status}`,
        await res.text()
      )
      return null
    }

    const data = (await res.json()) as PageSpeedApiResponse
    const categories = data.lighthouseResult?.categories

    if (!categories) {
      console.error('fetchPageSpeedData: response missing lighthouse categories')
      return null
    }

    return {
      performance: toScore(categories.performance),
      accessibility: toScore(categories.accessibility),
      seo: toScore(categories.seo),
      bestPractices: toScore(categories['best-practices']),
    }
  } catch (error) {
    console.error('fetchPageSpeedData: request failed', error)
    return null
  }
}
