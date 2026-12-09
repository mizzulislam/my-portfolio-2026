-- ============================================================================
-- Migration: site_settings -> Tambah kolom about_page_content untuk /about-me
-- Proyek: my-portfolio-2026
-- Idempotent: aman dijalankan berulang kali.
-- ============================================================================

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS about_page_content jsonb NOT NULL DEFAULT '{}'::jsonb;

NOTIFY pgrst, 'reload schema';
