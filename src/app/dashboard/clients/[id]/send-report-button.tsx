'use client'

import { useTransition } from 'react'
import { sendReport } from '@/lib/actions/reports'
import { useToast } from '@/components/toast'

export function SendReportButton({
  reportId,
  sent,
}: {
  reportId: string
  sent: boolean
}) {
  const [isPending, startTransition] = useTransition()
  const { showToast } = useToast()

  function handleClick() {
    startTransition(async () => {
      const result = await sendReport(reportId)
      if (result.success) {
        showToast('success', 'Report sent to client')
      } else {
        showToast('error', result.error ?? 'Failed to send report.')
      }
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {isPending ? (
        <>
          <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Sending…
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          {sent ? 'Resend' : 'Send Report'}
        </>
      )}
    </button>
  )
}
