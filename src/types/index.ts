// Folioreport — Database schema types

export type SubscriptionStatus = 'trialing' | 'active' | 'cancelled'

export type ReportStatus = 'pending' | 'generated' | 'sent' | 'failed'

export interface User {
  id: string
  email: string
  full_name: string
  created_at: string
  subscription_status: SubscriptionStatus
  lemon_squeezy_customer_id: string | null
}

export interface Client {
  id: string
  user_id: string
  name: string
  website_url: string
  client_email: string
  logo_url: string | null
  ga_property_id: string | null
  ga_refresh_token: string | null
  auto_send_enabled: boolean
  send_day_of_month: number
  created_at: string
}

export interface Report {
  id: string
  client_id: string
  user_id: string
  month: string
  status: ReportStatus
  pdf_url: string | null
  public_slug: string
  notes: string | null
  completed_tasks: string[] | null
  performance_score: number | null
  accessibility_score: number | null
  seo_score: number | null
  best_practices_score: number | null
  ga_sessions: number | null
  ga_users: number | null
  ga_bounce_rate: number | null
  uptime_ms: number | null
  created_at: string
  sent_at: string | null
}

// A report joined with the subset of client fields needed to render it.
// Used by the public report page, where there is no authenticated session.
export interface ReportWithClient extends Report {
  clients: Pick<Client, 'name' | 'logo_url' | 'website_url'> | null
}

// Form/input types for creating entities
export interface CreateClientInput {
  name: string
  website_url: string
  client_email: string
  logo_url?: string
}

export interface SignUpInput {
  email: string
  password: string
  full_name: string
}

export interface SignInInput {
  email: string
  password: string
}
