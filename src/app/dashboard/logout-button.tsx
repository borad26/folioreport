'use client'

import { logout } from '@/lib/actions/auth'

export function LogoutButton() {
  return (
    <button
      onClick={() => logout()}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--color-text-secondary)] hover:text-red-400 hover:bg-red-500/10 transition-all group cursor-pointer"
    >
      <svg className="w-5 h-5 text-[var(--color-text-muted)] group-hover:text-red-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
      </svg>
      Sign out
    </button>
  )
}
