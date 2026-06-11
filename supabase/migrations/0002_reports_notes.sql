-- Folioreport — add an optional "Notes" field to reports
--
-- Run this in the Supabase Dashboard SQL Editor (or via the Supabase CLI).
-- `notes` holds an optional free-text summary of the month's work, captured at
-- report-generation time and shown on the public report page and in the PDF.

ALTER TABLE reports ADD COLUMN notes text;
