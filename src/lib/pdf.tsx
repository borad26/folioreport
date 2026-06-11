// Folioreport — PDF report generation
//
// Renders a one-page PDF that mirrors the public report page, then uploads it
// to the Supabase Storage "reports" bucket and returns the public URL.
//
// This module is server-only — it pulls in @react-pdf/renderer and the
// service-role Supabase client, neither of which may reach the browser.

import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  Svg,
  Path,
  renderToBuffer,
} from '@react-pdf/renderer'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Report, Client } from '@/types'

const REPORTS_BUCKET = 'reports'

// Dark-theme palette mirrored from globals.css (hex equivalents — @react-pdf
// does not understand CSS variables or oklch()).
const C = {
  bg: '#0c0e14',
  raised: '#13161f',
  overlay: '#1a1d28',
  border: '#262932',
  textPrimary: '#f0f1f4',
  textSecondary: '#9ca0ad',
  textMuted: '#5c6170',
  primary: '#7b61ff',
  green: '#22c55e',
  orange: '#f97316',
  red: '#ef4444',
} as const

/** Format a stored "YYYY-MM" period as e.g. "June 2026". */
function formatMonth(month: string): string {
  const [year, m] = month.split('-').map(Number)
  if (!year || !m) return month
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** 90-100 green, 50-89 orange, 0-49 red; null reads as muted. */
function scoreColor(score: number | null): string {
  if (score == null) return C.textMuted
  if (score >= 90) return C.green
  if (score >= 50) return C.orange
  return C.red
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: C.bg,
    color: C.textPrimary,
    padding: 40,
    fontSize: 11,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: C.overlay,
    color: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
  },
  clientName: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    color: C.textPrimary,
  },
  subtitle: { fontSize: 10, color: C.textMuted, marginTop: 3 },
  uptimeBadge: {
    backgroundColor: '#16321f',
    color: C.green,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
  },
  sectionLabel: {
    fontSize: 9,
    color: C.textMuted,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  card: {
    backgroundColor: C.raised,
    border: `1px solid ${C.border}`,
    borderRadius: 14,
    padding: 20,
    marginBottom: 18,
  },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between' },
  scoreBox: {
    width: '23%',
    backgroundColor: C.overlay,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
  },
  scoreValue: { fontSize: 26, fontFamily: 'Helvetica-Bold' },
  scoreLabel: {
    fontSize: 10,
    color: C.textSecondary,
    fontFamily: 'Helvetica-Bold',
    marginTop: 8,
  },
  scoreSub: { fontSize: 8, color: C.textMuted, marginTop: 2 },
  notesText: { fontSize: 10, color: C.textSecondary, lineHeight: 1.5 },
  taskRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 7 },
  taskCheck: { marginRight: 8 },
  taskText: { fontSize: 10, color: C.textSecondary, flex: 1 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statBox: {
    width: '31.5%',
    backgroundColor: C.raised,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    padding: 16,
  },
  statValue: { fontSize: 20, fontFamily: 'Helvetica-Bold', color: C.textPrimary },
  statLabel: {
    fontSize: 8,
    color: C.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 5,
  },
  footer: {
    position: 'absolute',
    bottom: 32,
    left: 40,
    right: 40,
    textAlign: 'center',
  },
  footerText: { fontSize: 9, color: C.textMuted },
  footerBrand: { fontSize: 9, color: C.textSecondary, fontFamily: 'Helvetica-Bold' },
})

const SCORES: { key: keyof Report; label: string; sub: string }[] = [
  { key: 'performance_score', label: 'Performance', sub: 'Page Speed' },
  { key: 'accessibility_score', label: 'Accessibility', sub: 'Ease of Use' },
  { key: 'seo_score', label: 'SEO', sub: 'Search Visibility' },
  { key: 'best_practices_score', label: 'Best Practices', sub: 'Code Quality' },
]

function ReportDocument({ report, client }: { report: Report; client: Client }) {
  const initial = client.name.charAt(0).toUpperCase()
  const isUp = report.uptime_ms != null
  const hasAnalytics = report.ga_sessions != null
  const numberFmt = new Intl.NumberFormat('en-US')
  const generatedOn = new Date(report.created_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <Document
      title={`${client.name} — Performance Report`}
      author="Folioreport"
    >
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.avatar}>{initial}</Text>
            <View>
              <Text style={styles.clientName}>{client.name}</Text>
              <Text style={styles.subtitle}>
                Performance Report · {formatMonth(report.month)}
              </Text>
            </View>
          </View>
          {isUp && <Text style={styles.uptimeBadge}>99.9% Uptime</Text>}
        </View>

        {/* Lighthouse scores */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Lighthouse Scores</Text>
          <View style={styles.scoreRow}>
            {SCORES.map(({ key, label, sub }) => {
              const value = report[key] as number | null
              return (
                <View key={label} style={styles.scoreBox}>
                  <Text style={[styles.scoreValue, { color: scoreColor(value) }]}>
                    {value ?? '—'}
                  </Text>
                  <Text style={styles.scoreLabel}>{label}</Text>
                  <Text style={styles.scoreSub}>{sub}</Text>
                </View>
              )
            })}
          </View>
        </View>

        {/* This month's work — only when notes were added */}
        {report.notes ? (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>This Month&apos;s Work</Text>
            <Text style={styles.notesText}>{report.notes}</Text>
          </View>
        ) : null}

        {/* Tasks completed — only checked items were persisted */}
        {report.completed_tasks && report.completed_tasks.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Tasks Completed</Text>
            {report.completed_tasks.map((task, i) => (
              <View key={i} style={styles.taskRow}>
                <Svg width={11} height={11} viewBox="0 0 24 24" style={styles.taskCheck}>
                  <Path
                    d="M5 13l4 4L19 7"
                    stroke={C.green}
                    strokeWidth={3}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
                <Text style={styles.taskText}>{task}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Website traffic */}
        {hasAnalytics && (
          <View>
            <Text style={styles.sectionLabel}>Website Traffic</Text>
            <View style={styles.statRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>
                  {report.ga_users != null ? numberFmt.format(report.ga_users) : '—'}
                </Text>
                <Text style={styles.statLabel}>Total Visitors</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>
                  {report.ga_sessions != null ? numberFmt.format(report.ga_sessions) : '—'}
                </Text>
                <Text style={styles.statLabel}>Sessions</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>
                  {report.ga_bounce_rate != null
                    ? `${(report.ga_bounce_rate * 100).toFixed(1)}%`
                    : '—'}
                </Text>
                <Text style={styles.statLabel}>Bounce Rate</Text>
              </View>
            </View>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Generated on {generatedOn}</Text>
          <Text style={styles.footerText}>
            Generated with <Text style={styles.footerBrand}>Folioreport</Text>
          </Text>
        </View>
      </Page>
    </Document>
  )
}

/**
 * Render a report to a PDF buffer. Pure — no I/O beyond the render itself.
 */
export async function generateReportPDF(
  report: Report,
  client: Client
): Promise<Buffer> {
  return renderToBuffer(<ReportDocument report={report} client={client} />)
}

/** Create the public "reports" bucket if it doesn't already exist (idempotent). */
async function ensureReportsBucket(
  supabase: ReturnType<typeof createAdminClient>
): Promise<void> {
  const { error } = await supabase.storage.createBucket(REPORTS_BUCKET, {
    public: true,
  })
  // "already exists" is the expected no-op on every run after the first.
  if (error && !/exist/i.test(error.message)) {
    console.error('ensureReportsBucket:', error.message)
  }
}

/**
 * Generate the report PDF, upload it to Storage, and return its public URL.
 * Returns null if generation or upload fails (callers degrade gracefully).
 */
export async function uploadReportPDF(
  report: Report,
  client: Client
): Promise<string | null> {
  try {
    const buffer = await generateReportPDF(report, client)
    const supabase = createAdminClient()

    await ensureReportsBucket(supabase)

    const path = `${report.user_id}/${report.id}.pdf`
    const { error: uploadError } = await supabase.storage
      .from(REPORTS_BUCKET)
      .upload(path, buffer, {
        contentType: 'application/pdf',
        upsert: true,
      })

    if (uploadError) {
      console.error('uploadReportPDF: upload failed', uploadError.message)
      return null
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(REPORTS_BUCKET).getPublicUrl(path)

    return publicUrl
  } catch (error) {
    console.error('uploadReportPDF: failed', error)
    return null
  }
}
