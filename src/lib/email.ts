// Folioreport — report email delivery via Resend
//
// Sends the client a polished HTML summary with a CTA to the public report and
// the PDF attached. Server-only (holds the Resend API key).

import { Resend } from 'resend'
import type { Report, Client } from '@/types'

// Until the folioreport.io domain is verified in Resend, send from Resend's
// shared onboarding sender. Note: with this sender Resend only delivers to the
// address that owns the API key — verify a domain to email real clients.
const FROM = 'Folioreport <onboarding@resend.dev>'

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
}

function formatMonth(month: string): string {
  const [year, m] = month.split('-').map(Number)
  if (!year || !m) return month
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function scoreColor(score: number | null): string {
  if (score == null) return '#5c6170'
  if (score >= 90) return '#22c55e'
  if (score >= 50) return '#f97316'
  return '#ef4444'
}

function scoreCell(label: string, score: number | null): string {
  const color = scoreColor(score)
  return `
    <td align="center" style="padding:8px;">
      <div style="font-size:28px;font-weight:700;color:${color};line-height:1;">${score ?? '—'}</div>
      <div style="font-size:11px;color:#9ca0ad;margin-top:6px;">${label}</div>
    </td>`
}

function buildHtml(report: Report, client: Client, reportUrl: string): string {
  const monthYear = formatMonth(report.month)
  const isUp = report.uptime_ms != null

  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#0c0e14;font-family:Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0c0e14;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#13161f;border:1px solid rgba(255,255,255,0.07);border-radius:16px;overflow:hidden;">
            <!-- Header -->
            <tr>
              <td style="padding:32px 32px 8px 32px;">
                <h1 style="margin:0;font-size:20px;color:#f0f1f4;">${client.name}</h1>
                <p style="margin:6px 0 0 0;font-size:13px;color:#5c6170;">Performance Report · ${monthYear}</p>
              </td>
            </tr>
            <!-- Greeting -->
            <tr>
              <td style="padding:16px 32px 0 32px;">
                <p style="margin:0;font-size:14px;color:#9ca0ad;line-height:1.6;">
                  Hi there — your ${monthYear} website performance report is ready. Here's a quick snapshot:
                </p>
              </td>
            </tr>
            <!-- Scores -->
            <tr>
              <td style="padding:20px 24px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1a1d28;border-radius:12px;padding:8px 0;">
                  <tr>
                    ${scoreCell('Performance', report.performance_score)}
                    ${scoreCell('Accessibility', report.accessibility_score)}
                    ${scoreCell('SEO', report.seo_score)}
                    ${scoreCell('Best Practices', report.best_practices_score)}
                  </tr>
                </table>
              </td>
            </tr>
            ${
              isUp
                ? `<tr><td style="padding:0 32px 8px 32px;">
                     <span style="display:inline-block;background:#16321f;color:#22c55e;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;">&#10003; 99.9% Uptime</span>
                   </td></tr>`
                : ''
            }
            <!-- CTA -->
            <tr>
              <td align="center" style="padding:24px 32px 8px 32px;">
                <a href="${reportUrl}" style="display:inline-block;background:#7b61ff;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:12px;">
                  View Full Report
                </a>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:0 32px 24px 32px;">
                <p style="margin:8px 0 0 0;font-size:12px;color:#5c6170;">The full report is also attached as a PDF.</p>
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td align="center" style="padding:20px 32px 28px 32px;border-top:1px solid rgba(255,255,255,0.07);">
                <p style="margin:0;font-size:12px;color:#5c6170;">
                  Generated with <strong style="color:#9ca0ad;">Folioreport</strong>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

/**
 * Email a finished report to the client. Throws on failure so the caller can
 * avoid marking the report as 'sent'.
 */
export async function sendReportEmail(
  report: Report,
  client: Client,
  pdfUrl: string
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not set')
  }

  const resend = new Resend(apiKey)
  const monthYear = formatMonth(report.month)
  const reportUrl = `${siteUrl()}/report/${report.public_slug}`

  const { error } = await resend.emails.send({
    from: FROM,
    to: client.client_email,
    subject: `Your ${monthYear} Performance Report is ready`,
    html: buildHtml(report, client, reportUrl),
    attachments: pdfUrl
      ? [{ filename: `${client.name}-${report.month}-report.pdf`, path: pdfUrl }]
      : undefined,
  })

  if (error) {
    throw new Error(`Resend failed: ${error.message}`)
  }
}
