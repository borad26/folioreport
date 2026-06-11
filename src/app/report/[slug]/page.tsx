import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPublicReport } from '@/lib/actions/reports'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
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

/** Format a "YYYY-MM" period as a full-month range, e.g. "June 1 – June 30, 2026". */
function formatDateRange(month: string): string | null {
  const [year, m] = month.split('-').map(Number)
  if (!year || !m) return null
  const first = new Date(Date.UTC(year, m - 1, 1))
  const last = new Date(Date.UTC(year, m, 0)) // day 0 of next month = last day
  const start = first.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const end = last.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return `${start} – ${end}`
}

/**
 * Color a 0-100 score for client-facing display:
 * 90-100 green, 50-89 orange, 0-49 red. Null scores read as muted.
 */
function scoreColor(score: number | null): string {
  if (score == null) return 'var(--color-text-muted)'
  if (score >= 90) return '#22c55e'
  if (score >= 50) return '#f97316'
  return '#ef4444'
}

function ScoreCircle({
  label,
  sublabel,
  score,
}: {
  label: string
  sublabel: string
  score: number | null
}) {
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const pct = score ?? 0
  const dash = (pct / 100) * circumference
  const color = scoreColor(score)

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-24 h-24">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth="7"
          />
          {score != null && (
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold tabular-nums" style={{ color }}>
            {score ?? '—'}
          </span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          {label}
        </p>
        <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{sublabel}</p>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl p-5">
      <p className="text-2xl font-bold text-[var(--color-text-primary)] tabular-nums mb-1">
        {value}
      </p>
      <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
        {label}
      </p>
    </div>
  )
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const report = await getPublicReport(slug)

  if (!report) {
    notFound()
  }

  const client = report.clients
  const clientName = client?.name ?? 'Website'
  const initial = clientName.charAt(0).toUpperCase()

  const hostname = (() => {
    if (!client?.website_url) return null
    try {
      return new URL(client.website_url).hostname.replace('www.', '')
    } catch {
      return client.website_url
    }
  })()

  const dateRange = formatDateRange(report.month)
  const isUp = report.uptime_ms != null
  const hasAnalytics = report.ga_sessions != null

  const numberFmt = new Intl.NumberFormat('en-US')
  const generatedOn = new Date(report.created_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <main className="min-h-screen bg-[var(--color-surface-base)] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Folioreport brand mark */}
        <div className="flex items-center mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Folioreport" className="h-8 w-auto" />
        </div>

        {/* Header */}
        <header className="flex flex-wrap items-center gap-4 mb-10">
          {client?.logo_url ? (
            <img
              src={client.logo_url}
              alt={`${clientName} logo`}
              className="w-14 h-14 rounded-xl object-cover border border-[var(--color-border)]"
            />
          ) : (
            <div className="w-14 h-14 rounded-xl bg-linear-to-br from-[var(--color-primary)]/20 to-[var(--color-accent)]/20 flex items-center justify-center text-xl font-bold text-[var(--color-primary)] shrink-0">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)] truncate">
              {clientName}
            </h1>
            <p className="text-sm text-[var(--color-text-muted)]">
              Performance Report · {formatMonth(report.month)}
            </p>
            {dateRange && (
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                {dateRange}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Uptime badge */}
            {isUp && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                99.9% Uptime
              </span>
            )}

            {/* Download PDF */}
            {report.pdf_url && (
              <a
                href={report.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download PDF
              </a>
            )}
          </div>
        </header>

        {/* Score circles */}
        <section className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-8 mb-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-6">
            Lighthouse Scores
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <ScoreCircle label="Performance" sublabel="Page Speed" score={report.performance_score} />
            <ScoreCircle label="Accessibility" sublabel="Ease of Use" score={report.accessibility_score} />
            <ScoreCircle label="SEO" sublabel="Search Visibility" score={report.seo_score} />
            <ScoreCircle label="Best Practices" sublabel="Code Quality" score={report.best_practices_score} />
          </div>
        </section>

        {/* This month's work — only shown when notes were added */}
        {report.notes && (
          <section className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-8 mb-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-4">
              This Month&apos;s Work
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed whitespace-pre-line">
              {report.notes}
            </p>
          </section>
        )}

        {/* Tasks completed — only the checked items were persisted */}
        {report.completed_tasks && report.completed_tasks.length > 0 && (
          <section className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-8 mb-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-4">
              Tasks Completed
            </h2>
            <ul className="space-y-2.5">
              {report.completed_tasks.map((task, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-sm text-[var(--color-text-secondary)]"
                >
                  <svg className="w-4 h-4 mt-0.5 shrink-0 text-[#22c55e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{task}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Website traffic */}
        {hasAnalytics ? (
          <section className="mb-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-4">
              Website Traffic
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                label="Total Visitors"
                value={report.ga_users != null ? numberFmt.format(report.ga_users) : '—'}
              />
              <StatCard
                label="Sessions"
                value={report.ga_sessions != null ? numberFmt.format(report.ga_sessions) : '—'}
              />
              <StatCard
                label="Bounce Rate"
                value={
                  report.ga_bounce_rate != null
                    ? `${(report.ga_bounce_rate * 100).toFixed(1)}%`
                    : '—'
                }
              />
            </div>
          </section>
        ) : (
          <section className="mb-6">
            <div className="bg-[var(--color-surface-raised)] border border-dashed border-[var(--color-border)] rounded-2xl p-6 flex items-center gap-3">
              <svg className="w-5 h-5 text-[var(--color-text-muted)] shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.84 21.27a2.7 2.7 0 0 1-2.69 2.46h-.18a2.7 2.7 0 0 1-2.52-2.86V2.91A2.7 2.7 0 0 1 20.07.18a2.7 2.7 0 0 1 2.8 2.7zM4.07 18.05a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4m8.04-9.6a2.71 2.71 0 0 0-2.69 2.95v9.99a2.71 2.71 0 0 0 5.4-.32v-9.9a2.71 2.71 0 0 0-2.71-2.72" />
              </svg>
              <p className="text-sm text-[var(--color-text-muted)]">
                Connect Google Analytics to see traffic data.
              </p>
            </div>
          </section>
        )}

        {/* Site / response footer */}
        {(isUp || hostname) && (
          <section className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            {isUp ? (
              <span className="text-sm text-[var(--color-text-muted)] tabular-nums">
                {report.uptime_ms} ms response time
              </span>
            ) : (
              <span className="text-sm text-[var(--color-text-muted)]">
                Uptime data unavailable
              </span>
            )}

            {hostname && (
              <a
                href={client?.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
              >
                {hostname}
              </a>
            )}
          </section>
        )}

        {/* Footer */}
        <footer className="text-center mt-10 space-y-1">
          <p className="text-xs text-[var(--color-text-muted)]">
            Generated on {generatedOn}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Generated with{' '}
            <span className="font-semibold text-[var(--color-text-secondary)]">
              Folioreport
            </span>
          </p>
        </footer>
      </div>
    </main>
  )
}
