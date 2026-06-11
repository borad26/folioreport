'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { nanoid } from 'nanoid'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchPageSpeedData } from '@/lib/pagespeed'
import { checkUptime } from '@/lib/uptime'
import { fetchAnalyticsData } from '@/lib/analytics'
import { uploadReportPDF } from '@/lib/pdf'
import { sendReportEmail } from '@/lib/email'
import {
  NOTES_MAX_LENGTH,
  MAX_COMPLETED_TASKS,
  TASK_LABEL_MAX_LENGTH,
} from '@/lib/constants'
import type { Client, Report, ReportWithClient } from '@/types'

export type GenerateReportState = {
  error?: string
}

export type SendReportState = {
  error?: string
  success?: boolean
}

/**
 * Format a Date as the GA4-required YYYY-MM-DD string (UTC).
 */
function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/**
 * Generate a report for one of the current user's clients.
 *
 * Runs PageSpeed + uptime checks in parallel, optionally pulls GA4 analytics
 * when the client is connected, then persists a row with status 'generated'
 * and redirects back to the client detail page.
 *
 * Returns a state object with `error` set if generation fails before the
 * redirect; on success it redirects and does not return.
 */
export async function generateReport(
  clientId: string,
  notes?: string,
  completedTasks?: string[]
): Promise<GenerateReportState | void> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to generate a report.' }
  }

  // Fetch the client. RLS already scopes this to the owner, but filter on
  // user_id explicitly as a defence-in-depth measure.
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .eq('user_id', user.id)
    .single()

  if (clientError || !client) {
    return { error: 'Client not found.' }
  }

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

  // Optional notes — trim, cap to the limit, and store null when empty.
  const trimmedNotes = (notes ?? '').trim().slice(0, NOTES_MAX_LENGTH)
  const reportNotes = trimmedNotes.length > 0 ? trimmedNotes : null

  // Optional completed-tasks checklist — keep non-empty trimmed labels, cap the
  // label length and total count, and store null when nothing was checked.
  const cleanedTasks = (Array.isArray(completedTasks) ? completedTasks : [])
    .map((t) => (typeof t === 'string' ? t.trim().slice(0, TASK_LABEL_MAX_LENGTH) : ''))
    .filter((t) => t.length > 0)
    .slice(0, MAX_COMPLETED_TASKS)
  const reportTasks = cleanedTasks.length > 0 ? cleanedTasks : null

  const { data: report, error: insertError } = await supabase
    .from('reports')
    .insert({
      client_id: client.id,
      user_id: user.id,
      month,
      status: 'generated',
      public_slug: nanoid(10),
      notes: reportNotes,
      completed_tasks: reportTasks,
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
    return { error: `Failed to save report: ${insertError?.message ?? 'unknown error'}` }
  }

  // Render and store the PDF. A failure here shouldn't sink the whole report —
  // it just leaves pdf_url null, and sending later will regenerate it.
  const pdfUrl = await uploadReportPDF(report as Report, client as Client)
  if (pdfUrl) {
    await supabase.from('reports').update({ pdf_url: pdfUrl }).eq('id', report.id)
  }

  revalidatePath(`/dashboard/clients/${clientId}`)
  redirect(`/dashboard/clients/${clientId}`)
}

/**
 * Email a generated report to its client and mark it 'sent'.
 *
 * Ensures a PDF exists (regenerating it if the earlier upload failed), sends
 * the email, then records status 'sent' and the timestamp. Returns an error
 * state on failure rather than throwing.
 */
export async function sendReport(reportId: string): Promise<SendReportState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to send a report.' }
  }

  // Fetch the report (scoped to the owner) plus the client it belongs to.
  const { data: report, error: reportError } = await supabase
    .from('reports')
    .select('*')
    .eq('id', reportId)
    .eq('user_id', user.id)
    .single()

  if (reportError || !report) {
    return { error: 'Report not found.' }
  }

  const { data: client, error: clientError } = await supabase
    .from('clients')
    .select('*')
    .eq('id', report.client_id)
    .eq('user_id', user.id)
    .single()

  if (clientError || !client) {
    return { error: 'Client not found.' }
  }

  // Make sure we have a PDF to link/attach; regenerate if the original upload
  // didn't land.
  let pdfUrl = report.pdf_url as string | null
  if (!pdfUrl) {
    pdfUrl = await uploadReportPDF(report as Report, client as Client)
    if (pdfUrl) {
      await supabase.from('reports').update({ pdf_url: pdfUrl }).eq('id', report.id)
    }
  }

  if (!pdfUrl) {
    return { error: 'Could not generate the report PDF. Please try again.' }
  }

  try {
    await sendReportEmail(report as Report, client as Client, pdfUrl)
  } catch (error) {
    console.error('sendReport: email failed', error)
    const message = error instanceof Error ? error.message : 'Failed to send email.'
    return { error: message }
  }

  const { error: updateError } = await supabase
    .from('reports')
    .update({ status: 'sent', sent_at: new Date().toISOString() })
    .eq('id', report.id)

  if (updateError) {
    return { error: `Email sent, but failed to update status: ${updateError.message}` }
  }

  revalidatePath(`/dashboard/clients/${report.client_id}`)
  return { success: true }
}

/**
 * Fetch every report for one of the current user's clients, newest first.
 * Returns an empty array if unauthenticated or on error.
 */
export async function getReports(clientId: string): Promise<Report[]> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return []

  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching reports:', error.message)
    return []
  }

  return (data as Report[]) ?? []
}

/**
 * Fetch a single report by its public slug, joined with the minimal client
 * fields needed to render the public page.
 *
 * Uses the service-role client so anonymous visitors can view the report
 * without tripping RLS. Only ever filtered by the unguessable slug.
 */
export async function getPublicReport(
  slug: string
): Promise<ReportWithClient | null> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('reports')
    .select('*, clients(name, logo_url, website_url)')
    .eq('public_slug', slug)
    .single()

  if (error) {
    // A missing row surfaces here as PGRST116 — that's an expected "not found".
    if (error.code !== 'PGRST116') {
      console.error('Error fetching public report:', error.message)
    }
    return null
  }

  return data as ReportWithClient
}
