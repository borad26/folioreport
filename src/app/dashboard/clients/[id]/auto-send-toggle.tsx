'use client'

import { useState, useTransition } from 'react'
import { toggleAutoSend } from '@/lib/actions/clients'
import { useToast } from '@/components/toast'

export function AutoSendToggle({
  clientId,
  enabled,
}: {
  clientId: string
  enabled: boolean
}) {
  // Optimistic local state — flip immediately, revert if the action fails.
  const [on, setOn] = useState(enabled)
  const [isPending, startTransition] = useTransition()
  const { showToast } = useToast()

  function handleToggle() {
    const next = !on
    setOn(next)
    startTransition(async () => {
      const result = await toggleAutoSend(clientId, next)
      if (result?.error) {
        setOn(!next)
        showToast('error', result.error)
      } else {
        showToast(
          'success',
          next ? 'Auto-reports turned on' : 'Auto-reports turned off'
        )
      }
    })
  }

  return (
    <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-5 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <p className="text-sm font-medium text-[var(--color-text-primary)]">
            Auto-send monthly reports
          </p>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              on
                ? 'bg-[var(--color-success)]/10 text-[var(--color-success)] border-[var(--color-success)]/20'
                : 'bg-[var(--color-surface-overlay)] text-[var(--color-text-muted)] border-[var(--color-border)]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                on ? 'bg-[var(--color-success)]' : 'bg-[var(--color-text-muted)]'
              }`}
            />
            Auto-reports: {on ? 'ON' : 'OFF'}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
          When enabled, a report is automatically generated and emailed to this
          client on the 1st of each month.
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Auto-send monthly reports"
        onClick={handleToggle}
        disabled={isPending}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 disabled:opacity-60 disabled:cursor-not-allowed ${
          on
            ? 'bg-[var(--color-primary)]'
            : 'bg-[var(--color-surface-overlay)] border border-[var(--color-border)]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            on ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}
