'use client'

import { useActionState, useState } from 'react'
import { createClientAction, type ClientActionState } from '@/lib/actions/clients'

const initialState: ClientActionState = {}

export function ClientForm() {
  const [state, formAction, pending] = useActionState(createClientAction, initialState)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (ev) => {
        setLogoPreview(ev.target?.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setLogoPreview(null)
    }
  }

  return (
    <form action={formAction} className="space-y-6">
      {/* Error message */}
      {state.error && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 text-sm text-[var(--color-error)]">
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <p aria-live="polite">{state.error}</p>
        </div>
      )}

      {/* Card wrapper */}
      <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-6 space-y-5">
        {/* Client Name */}
        <div>
          <label htmlFor="client-name" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            Client Name <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id="client-name"
            name="name"
            type="text"
            required
            placeholder="Acme Inc."
            className="w-full h-11 px-4 rounded-xl bg-[var(--color-surface-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] text-sm focus:outline-none focus:border-[var(--color-primary)]/50 focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
          />
        </div>

        {/* Website URL */}
        <div>
          <label htmlFor="client-url" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            Website URL <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id="client-url"
            name="website_url"
            type="url"
            required
            placeholder="https://example.com"
            className="w-full h-11 px-4 rounded-xl bg-[var(--color-surface-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] text-sm focus:outline-none focus:border-[var(--color-primary)]/50 focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
          />
          <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
            Must start with https://
          </p>
        </div>

        {/* Client Email */}
        <div>
          <label htmlFor="client-email" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            Client Email <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id="client-email"
            name="client_email"
            type="email"
            required
            placeholder="client@example.com"
            className="w-full h-11 px-4 rounded-xl bg-[var(--color-surface-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] text-sm focus:outline-none focus:border-[var(--color-primary)]/50 focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
          />
        </div>
      </div>

      {/* Logo upload — separate card */}
      <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-6">
        <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-3">
          Client Logo <span className="text-[var(--color-text-muted)]">(optional)</span>
        </label>

        <div className="flex items-center gap-5">
          {/* Preview */}
          <div className="w-16 h-16 rounded-xl border-2 border-dashed border-[var(--color-border)] flex items-center justify-center overflow-hidden shrink-0 bg-[var(--color-surface-base)]">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo preview"
                className="w-full h-full object-cover rounded-[10px]"
              />
            ) : (
              <svg className="w-6 h-6 text-[var(--color-text-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            )}
          </div>

          {/* File input */}
          <div className="flex-1">
            <label
              htmlFor="client-logo"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] cursor-pointer transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Choose file
            </label>
            <input
              id="client-logo"
              name="logo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              onChange={handleLogoChange}
              className="sr-only"
            />
            <p className="mt-2 text-xs text-[var(--color-text-muted)]">
              JPEG, PNG, WebP, or SVG. Max 2MB.
            </p>
          </div>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2.5 h-12 px-6 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-primary)]/25 hover:shadow-[var(--color-primary)]/40 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100"
      >
        {pending ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Adding Client...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Client
          </>
        )}
      </button>
    </form>
  )
}
