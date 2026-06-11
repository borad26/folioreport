import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token'

function decodeState(state: string | null): string | null {
  if (!state) return null
  try {
    const parsed = JSON.parse(Buffer.from(state, 'base64url').toString('utf-8'))
    return typeof parsed.client_id === 'string' ? parsed.client_id : null
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const clientId = decodeState(searchParams.get('state'))

  // Where we send the user back to. Fall back to the dashboard if state is bad.
  const returnTo = clientId
    ? new URL(`/dashboard/clients/${clientId}`, request.url)
    : new URL('/dashboard', request.url)

  if (error || !code || !clientId) {
    returnTo.searchParams.set('ga', 'error')
    return NextResponse.redirect(returnTo)
  }

  // Exchange the authorization code for tokens (no external OAuth library).
  const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
      grant_type: 'authorization_code',
    }),
  })

  if (!tokenRes.ok) {
    console.error('Google token exchange failed:', await tokenRes.text())
    returnTo.searchParams.set('ga', 'error')
    return NextResponse.redirect(returnTo)
  }

  const tokens = (await tokenRes.json()) as { refresh_token?: string }

  // A refresh_token is only returned when access_type=offline + prompt=consent.
  if (!tokens.refresh_token) {
    console.error('Google token response did not include a refresh_token')
    returnTo.searchParams.set('ga', 'error')
    return NextResponse.redirect(returnTo)
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Scope the update to the current user so one user can't write another's client.
  const { error: updateError } = await supabase
    .from('clients')
    .update({ ga_refresh_token: tokens.refresh_token })
    .eq('id', clientId)
    .eq('user_id', user.id)

  if (updateError) {
    console.error('Failed to store ga_refresh_token:', updateError.message)
    returnTo.searchParams.set('ga', 'error')
    return NextResponse.redirect(returnTo)
  }

  returnTo.searchParams.set('ga', 'connected')
  return NextResponse.redirect(returnTo)
}
