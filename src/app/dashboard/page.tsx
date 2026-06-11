import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getClientsWithStats, type ClientWithStats } from '@/lib/actions/clients'

/** Compact relative date, e.g. "Jun 3, 2026". */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function ClientCard({ client }: { client: ClientWithStats }) {
  const hostname = (() => {
    try {
      return new URL(client.website_url).hostname.replace('www.', '')
    } catch {
      return client.website_url
    }
  })()

  const initial = client.name.charAt(0).toUpperCase()

  return (
    <div className="group relative bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-6 hover:border-[var(--color-border-strong)] hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
      {/* Subtle gradient glow on hover */}
      <div className="absolute inset-0 rounded-2xl bg-linear-to-br from-[var(--color-primary)]/[0.02] to-[var(--color-accent)]/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      <div className="relative">
        {/* Header: Logo + Status */}
        <div className="flex items-start justify-between mb-4">
          {client.logo_url ? (
            <img
              src={client.logo_url}
              alt={`${client.name} logo`}
              className="w-12 h-12 rounded-xl object-cover border border-[var(--color-border)]"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-linear-to-br from-[var(--color-primary)]/20 to-[var(--color-accent)]/20 flex items-center justify-center text-lg font-bold text-[var(--color-primary)]">
              {initial}
            </div>
          )}

          {client.auto_send_enabled ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--color-success)]/10 text-[var(--color-success)] border border-[var(--color-success)]/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)] animate-pulse-glow" />
              Auto
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--color-surface-overlay)] text-[var(--color-text-muted)] border border-[var(--color-border)]">
              Manual
            </span>
          )}
        </div>

        {/* Name */}
        <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-1 group-hover:text-white transition-colors">
          {client.name}
        </h3>

        {/* Website URL */}
        <p className="text-sm text-[var(--color-text-muted)] mb-4 flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.172 13.828a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.102 1.101" />
          </svg>
          <span className="truncate">{hostname}</span>
        </p>

        {/* Report meta */}
        <div className="flex items-center gap-2 mb-5 text-xs text-[var(--color-text-muted)]">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {client.last_report_at ? (
            <span>
              Last report{' '}
              <span className="text-[var(--color-text-secondary)]">
                {formatDate(client.last_report_at)}
              </span>
            </span>
          ) : (
            <span>No reports yet</span>
          )}
        </div>

        {/* Action */}
        <Link
          href={`/dashboard/clients/${client.id}`}
          className="inline-flex items-center gap-2 w-full justify-center h-10 px-4 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-overlay)]/80 transition-all"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          View Reports
        </Link>
      </div>
    </div>
  )
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const firstName = user?.user_metadata?.full_name?.split(' ')[0] || 'there'

  const { clients, totalReports } = await getClientsWithStats()

  const clientLabel = `${clients.length} ${clients.length === 1 ? 'client' : 'clients'}`
  const reportLabel = `${totalReports} ${totalReports === 1 ? 'report' : 'reports'} generated`

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">
            Welcome back, {firstName} 👋
          </h1>
          {clients.length > 0 ? (
            <p className="text-[var(--color-text-secondary)] flex items-center gap-2 text-sm">
              <span className="font-medium text-[var(--color-text-primary)]">
                {clientLabel}
              </span>
              <span className="w-1 h-1 rounded-full bg-[var(--color-text-muted)]" />
              <span>{reportLabel}</span>
            </p>
          ) : (
            <p className="text-[var(--color-text-secondary)]">
              Here&apos;s an overview of your clients and reports.
            </p>
          )}
        </div>

        {clients.length > 0 && (
          <Link
            href="/dashboard/clients/new"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-primary)]/25 hover:shadow-[var(--color-primary)]/40 hover:brightness-110 active:scale-[0.98] transition-all shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Client
          </Link>
        )}
      </div>

      {clients.length > 0 ? (
        /* Client Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clients.map((client, index) => (
            <div
              key={client.id}
              className="animate-fade-in"
              style={{ animationDelay: `${index * 80}ms`, opacity: 0 }}
            >
              <ClientCard client={client} />
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-8 sm:p-14 text-center">
          {/* Illustration placeholder */}
          <div className="relative w-24 h-24 mx-auto mb-6">
            <div className="absolute inset-0 rounded-3xl bg-linear-to-br from-[var(--color-primary)]/15 to-[var(--color-accent)]/15 blur-xl" />
            <div className="relative w-24 h-24 rounded-3xl bg-linear-to-br from-[var(--color-primary)]/10 to-[var(--color-accent)]/10 border border-[var(--color-border)] flex items-center justify-center">
              <svg className="w-11 h-11 text-[var(--color-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
            Add your first client
          </h2>
          <p className="text-[var(--color-text-secondary)] text-sm mb-7 max-w-md mx-auto leading-relaxed">
            Folioreport turns PageSpeed, analytics, and uptime data into a polished
            monthly report you can send in a single click. Add a client to get
            started — it takes less than a minute.
          </p>
          <Link
            href="/dashboard/clients/new"
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-primary)]/25 hover:shadow-[var(--color-primary)]/40 hover:brightness-110 active:scale-[0.98] transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Client
          </Link>
        </div>
      )}
    </div>
  )
}
