-- ============================================================================
-- Supabase Security Hardening & RLS Policy Script (Idempotent)
-- Proyek: my-portfolio-2026
-- Jalankan di Supabase SQL Editor untuk memastikan seluruh tabel terlindungi.
-- ============================================================================

-- 1. Aktifkan Row Level Security (RLS) di seluruh tabel portfolio
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'projects',
    'certifications',
    'cert_categories',
    'education',
    'experience',
    'skills',
    'hard_skills',
    'soft_skills',
    'about_photos',
    'messages',
    'site_settings'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    END IF;
  END LOOP;
END $$;

-- 2. Kebijakan Baca Publik (SELECT) untuk konten portofolio (non-privat)
DO $$
DECLARE
  tbl text;
  public_tables text[] := ARRAY[
    'projects',
    'certifications',
    'cert_categories',
    'education',
    'experience',
    'skills',
    'hard_skills',
    'soft_skills',
    'about_photos',
    'site_settings'
  ];
BEGIN
  FOREACH tbl IN ARRAY public_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format('DROP POLICY IF EXISTS "Public read %s" ON public.%I;', tbl, tbl);
      EXECUTE format('CREATE POLICY "Public read %s" ON public.%I FOR SELECT TO anon, authenticated USING (true);', tbl, tbl);

      EXECUTE format('DROP POLICY IF EXISTS "Admin insert %s" ON public.%I;', tbl, tbl);
      EXECUTE format('CREATE POLICY "Admin insert %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (true);', tbl, tbl);

      EXECUTE format('DROP POLICY IF EXISTS "Admin update %s" ON public.%I;', tbl, tbl);
      EXECUTE format('CREATE POLICY "Admin update %s" ON public.%I FOR UPDATE TO authenticated USING (true) WITH CHECK (true);', tbl, tbl);

      EXECUTE format('DROP POLICY IF EXISTS "Admin delete %s" ON public.%I;', tbl, tbl);
      EXECUTE format('CREATE POLICY "Admin delete %s" ON public.%I FOR DELETE TO authenticated USING (true);', tbl, tbl);
    END IF;
  END LOOP;
END $$;

-- 3. Kebijakan Khusus Tabel `messages` (Pesan Masuk Kontak)
-- Publik hanya boleh INSERT (mengirim pesan), TIDAK boleh membaca/mengubah/menghapus pesan orang lain.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'messages'
  ) THEN
    DROP POLICY IF EXISTS "Public insert messages" ON public.messages;
    CREATE POLICY "Public insert messages" ON public.messages
      FOR INSERT TO anon, authenticated
      WITH CHECK (
        char_length(trim(name)) >= 2 AND
        char_length(trim(email)) >= 5 AND
        char_length(trim(message)) >= 10
      );

    DROP POLICY IF EXISTS "Admin read messages" ON public.messages;
    CREATE POLICY "Admin read messages" ON public.messages
      FOR SELECT TO authenticated USING (true);

    DROP POLICY IF EXISTS "Admin update messages" ON public.messages;
    CREATE POLICY "Admin update messages" ON public.messages
      FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Admin delete messages" ON public.messages;
    CREATE POLICY "Admin delete messages" ON public.messages
      FOR DELETE TO authenticated USING (true);
  END IF;
END $$;
