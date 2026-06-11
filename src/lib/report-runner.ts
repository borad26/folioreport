// Folioreport — unattended report runner (server-only)
//
// Drives the full "generate → render → email" pipeline for a single client
// without an authenticated session, using the service-role client so it works
// from the monthly Vercel Cron job. The interactive equivalents live in
// `@/lib/actions/reports` (those are auth-scoped and redirect, which is wrong
// for a background job).

import { nanoid } from 'nanoid'
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchPageSpeedData } from '@/lib/pagespeed'
import { checkUptime } from '@/lib/uptime'
import { fetchAnalyticsData } from '@/lib/analytics'
import { uploadReportPDF } from '@/lib/pdf'
import { sendReportEmail } from '@/lib/email'
import type { Client, Report } from '@/types'

/** Format a Date as the GA4-required YYYY-MM-DD string (UTC). */
function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/**
 * Generate, render, and email this month's report for a single client.
 *
 * Mirrors the interactive `generateReport` + `sendReport` flow but runs through
 * the service-role client (no auth session). Throws on any failure so the cron
 * caller can count it as failed; marks the report row 'failed' when the PDF
 * can't be produced.
 */
export async function runMonthlyReport(client: Client): Promise<void> {
  const supabase = createAdminClient()

  // PageSpeed and uptime are independent — run them together. Each resolves to
  // null (or a "down" reading) on failure rather than throwing.
  const [pageSpeed, uptime] = await Promise.all([
    fetchPageSpeedData(client.website_url),
    checkUptime(client.website_url),
  ])

  // Pull GA4 metrics only when the client is fully connected. Reporting window
  // is the current month to date.
  let analytics = null
  if (client.ga_refresh_token && client.ga_property_id) {
    const now = new Date()
    const startDate = toIsoDate(
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    )
    const endDate = toIsoDate(now)

    analytics = await fetchAnalyticsData(
      client.ga_refresh_token,
      client.ga_property_id,
      startDate,
      endDate
    )
  }

  // Reporting period, stored as YYYY-MM and formatted for display at render.
  const now = new Date()
  const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`

  const { data: report, error: insertError } = await supabase
    .from('reports')
    .insert({
      client_id: client.id,
      user_id: client.user_id,
      month,
      status: 'generated',
      public_slug: nanoid(10),
      performance_score: pageSpeed?.performance ?? null,
      accessibility_score: pageSpeed?.accessibility ?? null,
      seo_score: pageSpeed?.seo ?? null,
      best_practices_score: pageSpeed?.bestPractices ?? null,
      ga_sessions: analytics?.sessions ?? null,
      ga_users: analytics?.users ?? null,
      ga_bounce_rate: analytics?.bounceRate ?? null,
      uptime_ms: uptime?.responseTimeMs ?? null,
    })
    .select('*')
    .single()

  if (insertError || !report) {
    throw new Error(
      `Failed to save report: ${insertError?.message ?? 'unknown error'}`
    )
  }

  // The email links to and attaches the hosted PDF, so we need a real URL here.
  const pdfUrl = await uploadReportPDF(report as Report, client)
  if (!pdfUrl) {
    await supabase
      .from('reports')
      .update({ status: 'failed' })
      .eq('id', report.id)
    throw new Error('Failed to render report PDF')
  }

  await supabase
    .from('reports')
    .update({ pdf_url: pdfUrl })
    .eq('id', report.id)

  // Throws on failure — leaves the row 'generated' so it can be retried/sent
  // manually from the dashboard.
  await sendReportEmail(report as Report, client, pdfUrl)

  await supabase
    .from('reports')
    .update({ status: 'sent', sent_at: new Date().toISOString() })
    .eq('id', report.id)
}
