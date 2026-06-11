import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth'

const SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/analytics.readonly',
]

export async function GET(request: NextRequest) {
  const clientId = request.nextUrl.searchParams.get('client_id')

  if (!clientId) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Only allow starting the flow for a client the logged-in user owns.
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const { data: client } = await supabase
    .from('clients')
    .select('id')
    .eq('id', clientId)
    .single()

  if (!client) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Encode the client id into state so the callback knows which client to update.
  const state = Buffer.from(JSON.stringify({ client_id: clientId })).toString(
    'base64url'
  )

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
    response_type: 'code',
    scope: SCOPES.join(' '),
    // access_type=offline + prompt=consent are required to receive a refresh_token.
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  })

  return NextResponse.redirect(`${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`)
}
