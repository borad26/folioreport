'use client'

import { useActionState, useState } from 'react'
import { saveGaPropertyId, type GaPropertyState } from '@/lib/actions/clients'
import { useToast } from '@/components/toast'

const initialState: GaPropertyState = {}

export function GaPropertyForm({
  clientId,
  currentPropertyId,
}: {
  clientId: string
  currentPropertyId: string | null
}) {
  const [state, formAction, pending] = useActionState(saveGaPropertyId, initialState)
  const { showToast } = useToast()
  // Default to the editor when nothing is saved yet; otherwise show the
  // read-only view with an Edit button.
  const [editing, setEditing] = useState(!currentPropertyId)

  // React to each fresh action result during render (React's alternative to an
  // effect). `state` is a new object per submission, so this fires once per
  // settled save — collapse to the saved view and notify on success.
  const [handledState, setHandledState] = useState(state)
  if (state !== handledState) {
    setHandledState(state)
    if (state.success) {
      setEditing(false)
      showToast('success', 'GA4 Property ID saved')
    }
  }

  if (currentPropertyId && !editing) {
    return (
      <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-1">
            GA4 Property ID
          </p>
          <p className="text-sm font-mono text-[var(--color-text-primary)] truncate">
            {currentPropertyId}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all shrink-0"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Edit
        </button>
      </div>
    )
  }

  return (
    <form
      action={formAction}
      className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-5"
    >
      <input type="hidden" name="client_id" value={clientId} />

      <label
        htmlFor="ga-property-id"
        className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2"
      >
        GA4 Property ID
      </label>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          id="ga-property-id"
          name="property_id"
          type="text"
          inputMode="numeric"
          pattern="\d*"
          autoComplete="off"
          defaultValue={currentPropertyId ?? ''}
          placeholder="123456789"
          className="flex-1 h-11 px-4 rounded-xl bg-[var(--color-surface-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] text-sm font-mono focus:outline-none focus:border-[var(--color-primary)]/50 focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
        />

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-primary)]/25 hover:shadow-[var(--color-primary)]/40 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100"
          >
            {pending ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving…
              </>
            ) : (
              'Save Property ID'
            )}
          </button>

          {currentPropertyId && (
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center justify-center h-11 px-4 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs text-[var(--color-text-muted)]">
        Find it in Google Analytics → Admin → Property Settings → Property ID. Numbers only.
      </p>

      {state.error && (
        <p className="mt-2 text-xs text-[var(--color-error)]" aria-live="polite">
          {state.error}
        </p>
      )}
    </form>
  )
}
