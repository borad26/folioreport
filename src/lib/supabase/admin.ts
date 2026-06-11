import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Folioreport — service-role Supabase client (server-only)
//
// Bypasses Row Level Security. Use this ONLY for trusted server code that must
// read or write rows it doesn't "own" — e.g. rendering the public report page
// (`/report/[slug]`) for an anonymous visitor, where there is no auth session
// and RLS would otherwise deny access to the reports/clients tables.
//
// NEVER import this into Client Components — the service role key must never
// reach the browser.
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  }

  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  )
}
