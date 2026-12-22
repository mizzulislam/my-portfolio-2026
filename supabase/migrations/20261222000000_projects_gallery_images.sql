-- Earlier installations may only have a cover and rich-text blocks.
-- Existing galleries (including JSONB arrays) and all row policies stay intact.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS gallery_images text[] NOT NULL DEFAULT '{}'::text[];

NOTIFY pgrst, 'reload schema';
