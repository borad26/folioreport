-- Folioreport — add a "Tasks Completed" checklist to reports
--
-- Run this in the Supabase Dashboard SQL Editor (or via the Supabase CLI).
-- `completed_tasks` stores a JSON array of the task labels the freelancer
-- checked off when generating the report (e.g. ["Security updates", ...]).
-- Shown on the public report page and in the PDF.

ALTER TABLE reports ADD COLUMN completed_tasks jsonb;
