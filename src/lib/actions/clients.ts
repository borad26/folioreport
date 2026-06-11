'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Client } from '@/types'

export type ClientActionState = {
  error?: string
}

export async function createClientAction(
  _prevState: ClientActionState,
  formData: FormData
): Promise<ClientActionState> {
  const supabase = await createClient()

  // Verify authentication
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to add a client.' }
  }

  // Extract fields
  const name = formData.get('name') as string
  const website_url = formData.get('website_url') as string
  const client_email = formData.get('client_email') as string
  const logoFile = formData.get('logo') as File | null

  // Validate required fields
  if (!name || !name.trim()) {
    return { error: 'Client name is required.' }
  }

  if (!website_url || !website_url.trim()) {
    return { error: 'Website URL is required.' }
  }

  if (!website_url.startsWith('https://')) {
    return { error: 'Website URL must start with https://' }
  }

  if (!client_email || !client_email.trim()) {
    return { error: 'Client email is required.' }
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(client_email)) {
    return { error: 'Please enter a valid email address.' }
  }

  // Handle logo upload
  let logo_url: string | null = null

  if (logoFile && logoFile.size > 0) {
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(logoFile.type)) {
      return { error: 'Logo must be a JPEG, PNG, WebP, or SVG image.' }
    }

    // Validate file size (max 2MB)
    if (logoFile.size > 2 * 1024 * 1024) {
      return { error: 'Logo file must be under 2MB.' }
    }

    // Generate unique file path
    const ext = logoFile.name.split('.').pop() || 'png'
    const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('client-logos')
      .upload(filePath, logoFile, {
        contentType: logoFile.type,
        upsert: false,
      })

    if (uploadError) {
      return { error: `Logo upload failed: ${uploadError.message}` }
    }

    // Get the public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from('client-logos').getPublicUrl(filePath)

    logo_url = publicUrl
  }

  // Insert client record
  const { error: insertError } = await supabase.from('clients').insert({
    user_id: user.id,
    name: name.trim(),
    website_url: website_url.trim(),
    client_email: client_email.trim(),
    logo_url,
  })

  if (insertError) {
    return { error: `Failed to create client: ${insertError.message}` }
  }

  revalidatePath('/dashboard')
  redirect('/dashboard')
}

export type UpdateClientState = {
  error?: string
  success?: boolean
}

/**
 * Update a client's editable details (name, website URL, client email).
 * Scoped to the owner. Mirrors the validation in `createClientAction`.
 */
export async function updateClient(
  _prevState: UpdateClientState,
  formData: FormData
): Promise<UpdateClientState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to update a client.' }
  }

  const clientId = formData.get('client_id') as string
  const name = ((formData.get('name') as string) ?? '').trim()
  const website_url = ((formData.get('website_url') as string) ?? '').trim()
  const client_email = ((formData.get('client_email') as string) ?? '').trim()

  if (!clientId) {
    return { error: 'Missing client.' }
  }

  if (!name) {
    return { error: 'Client name is required.' }
  }

  if (!website_url) {
    return { error: 'Website URL is required.' }
  }

  if (!website_url.startsWith('https://')) {
    return { error: 'Website URL must start with https://' }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(client_email)) {
    return { error: 'Please enter a valid email address.' }
  }

  const { error: updateError } = await supabase
    .from('clients')
    .update({ name, website_url, client_email })
    .eq('id', clientId)
    .eq('user_id', user.id)

  if (updateError) {
    return { error: `Failed to update client: ${updateError.message}` }
  }

  revalidatePath(`/dashboard/clients/${clientId}`)
  revalidatePath('/dashboard')
  return { success: true }
}

/**
 * Permanently delete one of the current user's clients. Scoped to the owner.
 * Reports reference the client via a foreign key, so the database cascade
 * (or RLS-scoped policy) removes the client's reports along with it.
 *
 * Redirects to the dashboard on success; returns an error string on failure.
 */
export async function deleteClient(clientId: string): Promise<{ error: string } | void> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to delete a client.' }
  }

  const { error: deleteError } = await supabase
    .from('clients')
    .delete()
    .eq('id', clientId)
    .eq('user_id', user.id)

  if (deleteError) {
    return { error: `Failed to delete client: ${deleteError.message}` }
  }

  revalidatePath('/dashboard')
  redirect('/dashboard')
}

export type GaPropertyState = {
  error?: string
  success?: boolean
}

export async function saveGaPropertyId(
  _prevState: GaPropertyState,
  formData: FormData
): Promise<GaPropertyState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to update a client.' }
  }

  const clientId = formData.get('client_id') as string
  const propertyId = ((formData.get('property_id') as string) ?? '').trim()

  if (!clientId) {
    return { error: 'Missing client.' }
  }

  if (!propertyId) {
    return { error: 'Please enter your GA4 Property ID.' }
  }

  // GA4 Property IDs are purely numeric (e.g. 123456789).
  if (!/^\d+$/.test(propertyId)) {
    return { error: 'Property ID must be numbers only (e.g. 123456789).' }
  }

  // Scope the update to the current user so one user can't write another's client.
  const { error: updateError } = await supabase
    .from('clients')
    .update({ ga_property_id: propertyId })
    .eq('id', clientId)
    .eq('user_id', user.id)

  if (updateError) {
    return { error: `Failed to save Property ID: ${updateError.message}` }
  }

  revalidatePath(`/dashboard/clients/${clientId}`)
  return { success: true }
}

export type ToggleAutoSendState = {
  error?: string
  success?: boolean
}

/**
 * Enable or disable monthly auto-send for one of the current user's clients.
 *
 * Flips `clients.auto_send_enabled`; the monthly cron (`/api/cron/send-reports`)
 * picks up every client where this is true. Scoped to the owner so one user
 * can't toggle another's client.
 */
export async function toggleAutoSend(
  clientId: string,
  enabled: boolean
): Promise<ToggleAutoSendState> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to update a client.' }
  }

  const { error: updateError } = await supabase
    .from('clients')
    .update({ auto_send_enabled: enabled })
    .eq('id', clientId)
    .eq('user_id', user.id)

  if (updateError) {
    return { error: `Failed to update auto-send: ${updateError.message}` }
  }

  revalidatePath(`/dashboard/clients/${clientId}`)
  return { success: true }
}

export async function getClients(): Promise<Client[]> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return []

  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching clients:', error.message)
    return []
  }

  return (data as Client[]) ?? []
}

// A client decorated with aggregate report stats for the dashboard list.
export interface ClientWithStats extends Client {
  report_count: number
  last_report_at: string | null
}

/**
 * Fetch all of the current user's clients alongside per-client report stats
 * (count + most recent report date) and the total report count across clients.
 *
 * Reports are pulled in a single query and aggregated in memory, so the
 * dashboard renders from two round-trips rather than one per client.
 */
export async function getClientsWithStats(): Promise<{
  clients: ClientWithStats[]
  totalReports: number
}> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { clients: [], totalReports: 0 }

  const [clientsRes, reportsRes] = await Promise.all([
    supabase.from('clients').select('*').order('created_at', { ascending: false }),
    supabase
      .from('reports')
      .select('client_id, created_at')
      .eq('user_id', user.id),
  ])

  if (clientsRes.error) {
    console.error('Error fetching clients:', clientsRes.error.message)
    return { clients: [], totalReports: 0 }
  }

  const clients = (clientsRes.data as Client[]) ?? []
  const reports = (reportsRes.data as { client_id: string; created_at: string }[]) ?? []

  // Aggregate report count and latest report date per client.
  const stats = new Map<string, { count: number; last: string | null }>()
  for (const r of reports) {
    const prev = stats.get(r.client_id) ?? { count: 0, last: null }
    prev.count += 1
    if (!prev.last || r.created_at > prev.last) prev.last = r.created_at
    stats.set(r.client_id, prev)
  }

  return {
    clients: clients.map((c) => {
      const s = stats.get(c.id)
      return {
        ...c,
        report_count: s?.count ?? 0,
        last_report_at: s?.last ?? null,
      }
    }),
    totalReports: reports.length,
  }
}

export async function getClient(id: string): Promise<Client | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching client:', error.message)
    return null
  }

  return data as Client
}
