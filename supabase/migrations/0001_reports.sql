-- Folioreport — reports table
--
-- Run this in the Supabase Dashboard SQL Editor (or via the Supabase CLI).
-- The owner-scoped RLS policies below cover the authenticated dashboard.
-- The public report page (/report/[slug]) does NOT rely on these policies:
-- it reads through the service-role key, which bypasses RLS, so anonymous
-- visitors can view a report by its unguessable slug without the table being
-- exposed to anon reads.

CREATE TABLE reports (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id uuid REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  month text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  pdf_url text,
  public_slug text UNIQUE,
  performance_score integer,
  accessibility_score integer,
  seo_score integer,
  best_practices_score integer,
  ga_sessions integer,
  ga_users integer,
  ga_bounce_rate float,
  uptime_ms integer,
  created_at timestamptz DEFAULT now(),
  sent_at timestamptz
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reports" ON reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own reports" ON reports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reports" ON reports FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own reports" ON reports FOR DELETE USING (auth.uid() = user_id);
