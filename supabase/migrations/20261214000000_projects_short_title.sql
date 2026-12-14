-- ============================================================================
-- Migration: projects -> Tambah kolom short_title & short_title_id untuk tab Section 6
-- Proyek: my-portfolio-2026
-- Idempotent: aman dijalankan berulang kali.
-- ============================================================================

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS short_title text,
  ADD COLUMN IF NOT EXISTS short_title_id text;

UPDATE public.projects
SET
  short_title = COALESCE(NULLIF(BTRIM(short_title), ''), CASE title
    WHEN 'AI-Powered Portfolio Website Development' THEN 'AI Portfolio Web'
    WHEN 'Personal Financial Budget System' THEN 'Personal Budget'
    WHEN 'Tax Information System ''My Tax''' THEN 'My Tax System'
    WHEN 'Accounting Information System for MSME Revenue Cycle' THEN 'MSME Revenue AIS'
    WHEN 'Tax Feyments: AI-Assisted Tax Management Application' THEN 'Tax Feyments AI'
    WHEN 'Digitalized Kost Operations & Billing Management System' THEN 'Digital Kost ERP'
    WHEN 'Altcycles - Altvira Financial ERP' THEN 'Altcycles ERP'
    ELSE short_title
  END),
  short_title_id = COALESCE(NULLIF(BTRIM(short_title_id), ''), CASE title
    WHEN 'AI-Powered Portfolio Website Development' THEN 'Web Portofolio AI'
    WHEN 'Personal Financial Budget System' THEN 'Anggaran Pribadi'
    WHEN 'Tax Information System ''My Tax''' THEN 'SI Pajak Saya'
    WHEN 'Accounting Information System for MSME Revenue Cycle' THEN 'SIA Pendapatan UMKM'
    WHEN 'Tax Feyments: AI-Assisted Tax Management Application' THEN 'Feyment Pajak AI'
    WHEN 'Digitalized Kost Operations & Billing Management System' THEN 'Manajemen Kost'
    WHEN 'Altcycles - Altvira Financial ERP' THEN 'Altcycles ERP'
    ELSE short_title_id
  END)
WHERE short_title IS NULL
   OR BTRIM(short_title) = ''
   OR short_title_id IS NULL
   OR BTRIM(short_title_id) = '';

NOTIFY pgrst, 'reload schema';
