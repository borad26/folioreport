// Folioreport — monthly auto-send cron endpoint
//
// Invoked by Vercel Cron at 09:00 UTC on the 1st of each month (see
// vercel.json). Generates and emails a fresh report for every client that has
// opted into auto-send. Vercel attaches `Authorization: Bearer $CRON_SECRET`
// to scheduled invocations, which we verify before doing any work.

import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { runMonthlyReport } from '@/lib/report-runner'
import type { Client } from '@/types'

// Never cache — this must run fresh on every invocation.
export const dynamic = 'force-dynamic'
// Report generation hits PageSpeed/GA/Resend per client; give it room to run.
export const maxDuration = 300

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    console.error('cron/send-reports: CRON_SECRET is not set')
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 })
  }

  // Reject anything without the matching bearer token.
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Service-role read: clients are owned by individual users, so RLS would
  // otherwise hide them from this session-less job.
  const supabase = createAdminClient()
  const { data: clients, error } = await supabase
    .from('clients')
    .select('*')
    .eq('auto_send_enabled', true)

  if (error) {
    console.error('cron/send-reports: failed to load clients', error.message)
    return NextResponse.json({ error: 'Failed to load clients' }, { status: 500 })
  }

  let processed = 0
  let failed = 0

  // Run sequentially so one client's report doesn't compete with another's for
  // PageSpeed/Resend rate limits, and so a single failure can't sink the batch.
  for (const client of (clients as Client[]) ?? []) {
    try {
      await runMonthlyReport(client)
      processed++
    } catch (err) {
      failed++
      console.error(`cron/send-reports: client ${client.id} failed`, err)
    }
  }

  return NextResponse.json({ processed, failed })
}
