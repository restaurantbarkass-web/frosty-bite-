-- ============================================================================
-- FROSTY BITE BAKERY — NON-DESTRUCTIVE PREMIUM MODE MIGRATION
-- ============================================================================
-- Safely adds `is_premium` boolean classification to `public.products`.
-- Preserves all existing rows, IDs, categories, pricing, orders, and RLS rules.
-- Run this script in your Supabase Dashboard SQL Editor.
-- ============================================================================

-- 1. Add `is_premium` column safely if it does not already exist
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS is_premium BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Guarantee no NULL values exist (idempotent safety check)
UPDATE public.products
SET is_premium = FALSE
WHERE is_premium IS NULL;

-- 3. Add index for fast filtering between Everyday (false) and Luxury (true) collections
CREATE INDEX IF NOT EXISTS idx_products_is_premium
ON public.products (is_premium);

-- ============================================================================
-- ROLLBACK SQL (Execute manually ONLY if you need to revert this migration)
-- ============================================================================
-- DROP INDEX IF EXISTS public.idx_products_is_premium;
-- ALTER TABLE public.products DROP COLUMN IF EXISTS is_premium;
