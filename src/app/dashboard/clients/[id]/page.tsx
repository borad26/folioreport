import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getClient } from '@/lib/actions/clients'
import { getReports } from '@/lib/actions/reports'
import { GenerateReportButton } from './generate-report-button'
import { GaPropertyForm } from './ga-property-form'
import { SendReportButton } from './send-report-button'
import { AutoSendToggle } from './auto-send-toggle'
import { ClientToolbar } from './client-toolbar'
import type { Report } from '@/types'

const STATUS_STYLES: Record<Report['status'], string> = {
  pending: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)] border-[var(--color-warning)]/20',
  generated: 'bg-[var(--color-success)]/10 text-[var(--color-success)] border-[var(--color-success)]/20',
  sent: 'bg-[var(--color-primary)]/10 text-[var(--color-primary-light)] border-[var(--color-primary)]/20',
  failed: 'bg-[var(--color-error)]/10 text-[var(--color-error)] border-[var(--color-error)]/20',
}

/** Format a stored "YYYY-MM" reporting period as e.g. "June 2026". */
function formatMonth(month: string): string {
  const [year, m] = month.split('-').map(Number)
  if (!year || !m) return month
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** Colour a 0-100 Lighthouse score: green ≥ 90, amber ≥ 50, red below. */
function scoreColor(score: number | null): string {
  if (score == null) return 'var(--color-text-muted)'
  if (score >= 90) return 'var(--color-success)'
  if (score >= 50) return 'var(--color-warning)'
  return 'var(--color-error)'
}

/**
 * Performance trend versus the previous report. Returns null when either score
 * is missing or the delta rounds to zero (nothing meaningful to show).
 */
function ScoreTrend({
  current,
  previous,
}: {
  current: number | null
  previous: number | null
}) {
  if (current == null || previous == null) return null
  const delta = current - previous
  if (delta === 0) return null

  const up = delta > 0
  const color = up ? 'var(--color-success)' : 'var(--color-error)'

  return (
    <span
      className="inline-flex items-center gap-0.5 text-[10px] font-semibold tabular-nums"
      style={{ color }}
      title={`${up ? 'Up' : 'Down'} ${Math.abs(delta)} from last report`}
    >
      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
        {up ? (
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        ) : (
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        )}
      </svg>
      {up ? '+' : '−'}
      {Math.abs(delta)}
    </span>
  )
}

export default async function ClientDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ ga?: string }>
}) {
  const { id } = await params
  const { ga } = await searchParams
  const client = await getClient(id)

  if (!client) {
    redirect('/dashboard')
  }

  const reports = await getReports(id)

  const gaConnected = Boolean(client.ga_refresh_token)

  const hostname = (() => {
    try {
      return new URL(client.website_url).hostname.replace('www.', '')
    } catch {
      return client.website_url
    }
  })()

  const initial = client.name.charAt(0).toUpperCase()
  const createdDate = new Date(client.created_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back link */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] transition-colors mb-6 group"
      >
        <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back to dashboard
      </Link>

      {/* Client Header Card */}
      <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          {/* Logo / Avatar */}
          {client.logo_url ? (
            <img
              src={client.logo_url}
              alt={`${client.name} logo`}
              className="w-16 h-16 rounded-xl object-cover border border-[var(--color-border)]"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-linear-to-br from-[var(--color-primary)]/20 to-[var(--color-accent)]/20 flex items-center justify-center text-2xl font-bold text-[var(--color-primary)] shrink-0">
              {initial}
            </div>
          )}

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-[var(--color-text-primary)] truncate">
                {client.name}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--color-success)]/10 text-[var(--color-success)] border border-[var(--color-success)]/20 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)] animate-pulse-glow" />
                Active
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[var(--color-text-muted)]">
              {/* Website */}
              <a
                href={client.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[var(--color-primary)] transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.172 13.828a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.102 1.101" />
                </svg>
                {hostname}
              </a>

              {/* Email */}
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                {client.client_email}
              </span>

              {/* Created date */}
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Added {createdDate}
              </span>
            </div>
          </div>

          {/* Edit / Delete */}
          <div className="shrink-0">
            <ClientToolbar
              clientId={client.id}
              name={client.name}
              websiteUrl={client.website_url}
              clientEmail={client.client_email}
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3 mb-8">
        <GenerateReportButton clientId={client.id} />

        {/* Google Analytics connection */}
        {gaConnected ? (
          <span className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[var(--color-success)]/10 text-[var(--color-success)] border border-[var(--color-success)]/20 font-semibold text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Google Analytics Connected
          </span>
        ) : (
          <a
            href={`/api/google/auth?client_id=${client.id}`}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-primary)] font-semibold text-sm hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-surface-raised)] transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.84 21.27a2.7 2.7 0 0 1-2.69 2.46h-.18a2.7 2.7 0 0 1-2.52-2.86V2.91A2.7 2.7 0 0 1 20.07.18a2.7 2.7 0 0 1 2.8 2.7zM4.07 18.05a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4m8.04-9.6a2.71 2.71 0 0 0-2.69 2.95v9.99a2.71 2.71 0 0 0 5.4-.32v-9.9a2.71 2.71 0 0 0-2.71-2.72" />
            </svg>
            Connect Google Analytics
          </a>
        )}
      </div>

      {/* OAuth result feedback */}
      {ga === 'connected' && (
        <div className="flex items-center gap-2 mb-8 -mt-4 text-sm text-[var(--color-success)]">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          Google Analytics was connected successfully.
        </div>
      )}
      {ga === 'error' && (
        <div className="flex items-center gap-2 mb-8 -mt-4 text-sm text-[var(--color-error)]">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Could not connect Google Analytics. Please try again.
        </div>
      )}

      {/* GA4 Property ID — only relevant once the account is connected */}
      {gaConnected && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">
            Google Analytics
          </h2>
          <GaPropertyForm
            clientId={client.id}
            currentPropertyId={client.ga_property_id}
          />
        </div>
      )}

      {/* Automation */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">
          Automation
        </h2>
        <AutoSendToggle clientId={client.id} enabled={client.auto_send_enabled} />
      </div>

      {/* Past Reports Section */}
      <div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">
          Past Reports
        </h2>

        {reports.length > 0 ? (
          <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl divide-y divide-[var(--color-border)] overflow-hidden">
            {reports.map((report, index) => {
              // Reports are newest-first, so the next item is the prior month —
              // used to show a performance trend arrow.
              const previous = reports[index + 1]
              return (
                <div
                  key={report.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-6 hover:bg-[var(--color-surface-overlay)]/40 transition-colors"
                >
                  {/* Month + year */}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                      {formatMonth(report.month)}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Generated{' '}
                      {new Date(report.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  {/* Performance score + trend */}
                  <div className="hidden sm:flex flex-col items-end shrink-0">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="text-sm font-semibold tabular-nums"
                        style={{ color: scoreColor(report.performance_score) }}
                      >
                        {report.performance_score ?? '—'}
                      </span>
                      <ScoreTrend
                        current={report.performance_score}
                        previous={previous?.performance_score ?? null}
                      />
                    </span>
                    <span className="text-[10px] uppercase tracking-wide text-[var(--color-text-muted)]">
                      Performance
                    </span>
                  </div>

                  {/* Status badge */}
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border capitalize shrink-0 ${STATUS_STYLES[report.status]}`}
                  >
                    {report.status}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Send / resend */}
                    <SendReportButton
                      reportId={report.id}
                      sent={report.status === 'sent'}
                    />

                    {/* Download PDF */}
                    {report.pdf_url ? (
                      <a
                        href={report.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Download PDF"
                        title="Download PDF"
                        className="inline-flex items-center justify-center h-9 w-9 rounded-lg bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </a>
                    ) : null}

                    {/* View link */}
                    {report.public_slug ? (
                      <Link
                        href={`/report/${report.public_slug}`}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all"
                      >
                        View Report
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                      </Link>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-10 text-center">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[var(--color-surface-overlay)] flex items-center justify-center">
              <svg className="w-7 h-7 text-[var(--color-text-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              No reports yet
            </h3>
            <p className="text-xs text-[var(--color-text-muted)] max-w-xs mx-auto">
              Once you generate a report for this client, it will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
