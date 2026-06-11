'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import {
  deleteClient,
  updateClient,
  type UpdateClientState,
} from '@/lib/actions/clients'
import { useToast } from '@/components/toast'

const initialState: UpdateClientState = {}

interface ClientToolbarProps {
  clientId: string
  name: string
  websiteUrl: string
  clientEmail: string
}

export function ClientToolbar(props: ClientToolbarProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-primary)] font-semibold text-sm hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-raised)] transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Edit
        </button>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          aria-label="Delete client"
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-transparent border border-[var(--color-border)] text-[var(--color-text-secondary)] font-semibold text-sm hover:text-[var(--color-error)] hover:border-[var(--color-error)]/40 hover:bg-[var(--color-error)]/5 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Delete
        </button>
      </div>

      {editOpen && (
        <EditClientDialog {...props} onClose={() => setEditOpen(false)} />
      )}
      {deleteOpen && (
        <DeleteClientDialog
          clientId={props.clientId}
          name={props.name}
          onClose={() => setDeleteOpen(false)}
        />
      )}
    </>
  )
}

function Backdrop({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  // Close on Escape for keyboard users.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl shadow-2xl animate-fade-in"
      >
        {children}
      </div>
    </div>
  )
}

function EditClientDialog({
  clientId,
  name,
  websiteUrl,
  clientEmail,
  onClose,
}: ClientToolbarProps & { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(updateClient, initialState)
  const { showToast } = useToast()

  // Fire once per settled submission: close + notify on success.
  const [handled, setHandled] = useState(state)
  if (state !== handled) {
    setHandled(state)
    if (state.success) {
      showToast('success', 'Client updated')
      onClose()
    }
  }

  const inputClass =
    'w-full h-11 px-4 rounded-xl bg-[var(--color-surface-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] text-sm focus:outline-none focus:border-[var(--color-primary)]/50 focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all'

  return (
    <Backdrop onClose={onClose}>
      <form action={formAction} className="p-6">
        <input type="hidden" name="client_id" value={clientId} />

        <div className="flex items-start justify-between mb-5">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Edit client
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 -mr-1.5 -mt-1 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="edit-name" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Client Name
            </label>
            <input id="edit-name" name="name" type="text" required defaultValue={name} className={inputClass} />
          </div>
          <div>
            <label htmlFor="edit-url" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Website URL
            </label>
            <input id="edit-url" name="website_url" type="url" required defaultValue={websiteUrl} className={inputClass} />
            <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">Must start with https://</p>
          </div>
          <div>
            <label htmlFor="edit-email" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Client Email
            </label>
            <input id="edit-email" name="client_email" type="email" required defaultValue={clientEmail} className={inputClass} />
          </div>
        </div>

        {state.error && (
          <p className="mt-3 text-xs text-[var(--color-error)]" aria-live="polite">
            {state.error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-5 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-primary)]/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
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
              'Save changes'
            )}
          </button>
        </div>
      </form>
    </Backdrop>
  )
}

function DeleteClientDialog({
  clientId,
  name,
  onClose,
}: {
  clientId: string
  name: string
  onClose: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const { showToast } = useToast()

  function handleDelete() {
    startTransition(async () => {
      // On success the action redirects to the dashboard; we only get a value
      // back on failure.
      const result = await deleteClient(clientId)
      if (result?.error) {
        showToast('error', result.error)
        onClose()
      }
    })
  }

  return (
    <Backdrop onClose={onClose}>
      <div className="p-6">
        <div className="w-12 h-12 mb-4 rounded-xl bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 flex items-center justify-center">
          <svg className="w-6 h-6 text-[var(--color-error)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
          Delete {name}?
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          This permanently removes the client and all of its reports. This action
          cannot be undone.
        </p>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="h-11 px-5 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[var(--color-error)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-error)]/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isPending ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Deleting…
              </>
            ) : (
              'Delete client'
            )}
          </button>
        </div>
      </div>
    </Backdrop>
  )
}
