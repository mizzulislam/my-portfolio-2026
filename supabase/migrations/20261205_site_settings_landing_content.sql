-- ============================================================================
-- Migration: site_settings -> CMS untuk Hero (Section 1) & Section 2 (Video)
-- Proyek: my-portfolio-2026
-- Idempotent: aman dijalankan berulang kali di Supabase SQL Editor.
--   - Membuat tabel site_settings bila belum ada
--   - Menambahkan kolom yang kurang bila tabel sudah ada
--   - Mengaktifkan RLS + kebijakan (publik baca, admin login tulis)
--   - Mengisi 1 baris awal bila tabel masih kosong
-- ============================================================================

-- 1. Tabel
CREATE TABLE IF NOT EXISTS public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text,
  title_en text,
  title_id text,
  greeting_en text,
  greeting_id text,
  bio_en text,
  bio_id text,
  availability_status text DEFAULT 'available',
  availability_badge_text text,
  email text,
  whatsapp_number text,
  linkedin_url text,
  github_url text,
  instagram_url text,
  youtube_url text,
  resume_url text,
  landing_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

-- 2. Pastikan semua kolom ada (jika tabel sudah pernah dibuat versi lama)
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS title_en text,
  ADD COLUMN IF NOT EXISTS title_id text,
  ADD COLUMN IF NOT EXISTS greeting_en text,
  ADD COLUMN IF NOT EXISTS greeting_id text,
  ADD COLUMN IF NOT EXISTS bio_en text,
  ADD COLUMN IF NOT EXISTS bio_id text,
  ADD COLUMN IF NOT EXISTS availability_status text DEFAULT 'available',
  ADD COLUMN IF NOT EXISTS availability_badge_text text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS whatsapp_number text,
  ADD COLUMN IF NOT EXISTS linkedin_url text,
  ADD COLUMN IF NOT EXISTS github_url text,
  ADD COLUMN IF NOT EXISTS instagram_url text,
  ADD COLUMN IF NOT EXISTS youtube_url text,
  ADD COLUMN IF NOT EXISTS resume_url text,
  ADD COLUMN IF NOT EXISTS landing_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 3. Row Level Security: publik hanya baca, admin (login) boleh tulis
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings" ON public.site_settings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admin insert site_settings" ON public.site_settings;
CREATE POLICY "Admin insert site_settings" ON public.site_settings
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admin update site_settings" ON public.site_settings;
CREATE POLICY "Admin update site_settings" ON public.site_settings
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin delete site_settings" ON public.site_settings;
CREATE POLICY "Admin delete site_settings" ON public.site_settings
  FOR DELETE TO authenticated USING (true);

-- 4. Baris awal (hanya bila tabel kosong). landing_content '{}' = pakai teks default dari kode.
INSERT INTO public.site_settings (
  full_name, email, whatsapp_number,
  linkedin_url, github_url, instagram_url, youtube_url, resume_url,
  landing_content
)
SELECT
  'Muhamad Izzul Islam', 'mizzulislam.id@gmail.com', '+6281234567890',
  'https://linkedin.com/in/mizzulislam', 'https://github.com/mizzulislam',
  'https://www.instagram.com/m.izulislm/', 'https://www.youtube.com/@izzulzul8749',
  '/CV-Muhammad-Izzul-Islam.pdf',
  '{}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM public.site_settings);

-- 5. Minta PostgREST memuat ulang skema agar tabel/kolom baru langsung dikenali API
NOTIFY pgrst, 'reload schema';
