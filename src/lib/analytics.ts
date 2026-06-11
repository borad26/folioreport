// Folioreport — Google Analytics (GA4) data fetching
//
// Uses a client's stored OAuth refresh token to mint a short-lived access
// token, then queries the Analytics Data API v1beta for aggregate metrics
// and the top pages. Returns null on any failure instead of throwing.

const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token'
const ANALYTICS_DATA_BASE = 'https://analyticsdata.googleapis.com/v1beta'

export interface TopPage {
  path: string
  views: number
}

export interface AnalyticsResult {
  sessions: number
  users: number
  bounceRate: number
  topPages: TopPage[]
}

interface RunReportResponse {
  rows?: {
    dimensionValues?: { value: string }[]
    metricValues?: { value: string }[]
  }[]
}

/**
 * Exchange a long-lived refresh token for a short-lived access token.
 * Returns null if the exchange fails (e.g. revoked grant).
 */
async function getAccessToken(refreshToken: string): Promise<string | null> {
  try {
    const res = await fetch(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    })

    if (!res.ok) {
      console.error(
        `fetchAnalyticsData: token refresh responded ${res.status}`,
        await res.text()
      )
      return null
    }

    const data = (await res.json()) as { access_token?: string }
    return data.access_token ?? null
  } catch (error) {
    console.error('fetchAnalyticsData: token refresh failed', error)
    return null
  }
}

/**
 * Run a single GA4 report. Returns the parsed response or null on failure.
 */
async function runReport(
  accessToken: string,
  propertyId: string,
  body: Record<string, unknown>
): Promise<RunReportResponse | null> {
  try {
    const res = await fetch(
      `${ANALYTICS_DATA_BASE}/properties/${propertyId}:runReport`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    )

    if (!res.ok) {
      console.error(
        `fetchAnalyticsData: runReport responded ${res.status}`,
        await res.text()
      )
      return null
    }

    return (await res.json()) as RunReportResponse
  } catch (error) {
    console.error('fetchAnalyticsData: runReport failed', error)
    return null
  }
}

export async function fetchAnalyticsData(
  refreshToken: string,
  propertyId: string,
  startDate: string,
  endDate: string
): Promise<AnalyticsResult | null> {
  const accessToken = await getAccessToken(refreshToken)
  if (!accessToken) return null

  const dateRanges = [{ startDate, endDate }]

  // Two reports: aggregate totals, and the top 5 pages by views.
  const [totals, pages] = await Promise.all([
    runReport(accessToken, propertyId, {
      dateRanges,
      metrics: [
        { name: 'sessions' },
        { name: 'totalUsers' },
        { name: 'bounceRate' },
      ],
    }),
    runReport(accessToken, propertyId, {
      dateRanges,
      dimensions: [{ name: 'pagePath' }],
      metrics: [{ name: 'screenPageViews' }],
      orderBys: [
        { metric: { metricName: 'screenPageViews' }, desc: true },
      ],
      limit: 5,
    }),
  ])

  if (!totals || !pages) return null

  const totalsRow = totals.rows?.[0]?.metricValues ?? []
  const sessions = Number(totalsRow[0]?.value ?? 0)
  const users = Number(totalsRow[1]?.value ?? 0)
  const bounceRate = Number(totalsRow[2]?.value ?? 0)

  const topPages: TopPage[] = (pages.rows ?? []).map((row) => ({
    path: row.dimensionValues?.[0]?.value ?? '',
    views: Number(row.metricValues?.[0]?.value ?? 0),
  }))

  return { sessions, users, bounceRate, topPages }
}
