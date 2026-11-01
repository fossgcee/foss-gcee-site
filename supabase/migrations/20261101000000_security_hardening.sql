-- Migration: 20261101000000_security_hardening.sql
-- Description: Fix Supabase database linter security errors and warnings:
--   1. Function Search Path Mutable (0011_function_search_path_mutable): Pin search_path on update_updated_at_column & sync_event_registrations_count
--   2. RLS Disabled in Public (0013_rls_disabled_in_public): Enable RLS across all tables in public schema
--   3. Sensitive Columns Exposed (0023_sensitive_columns_exposed): Block public PostgREST API access to otp_sessions
--   4. RLS Enabled No Policy (0008_rls_enabled_no_policy): Add explicit policies for public-facing read tables and deny policies for backend-only tables

-- ============================================================================
-- PART 1: Function Search Path Hardening (0011_function_search_path_mutable)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_event_registrations_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        UPDATE public.events 
        SET registrations_count = registrations_count + 1 
        WHERE id = NEW.event_id;
    ELSIF (TG_OP = 'DELETE') THEN
        UPDATE public.events 
        SET registrations_count = GREATEST(0, registrations_count - 1) 
        WHERE id = OLD.event_id;
    END IF;
    RETURN NULL;
END;
$$;

-- ============================================================================
-- PART 2: Public-Facing Read-Only Tables (Enable RLS & Allow SELECT)
-- (Modifications are only permitted by service_role, which bypasses RLS)
-- ============================================================================

-- 1. site_configs
ALTER TABLE public.site_configs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access to site_configs" ON public.site_configs;
CREATE POLICY "Allow public read access to site_configs"
ON public.site_configs
FOR SELECT
TO public
USING (true);

-- 2. blog_categories
ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access to blog_categories" ON public.blog_categories;
CREATE POLICY "Allow public read access to blog_categories"
ON public.blog_categories
FOR SELECT
TO public
USING (true);

-- 3. blog_posts (only published articles visible to public API)
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access to published blog_posts" ON public.blog_posts;
CREATE POLICY "Allow public read access to published blog_posts"
ON public.blog_posts
FOR SELECT
TO public
USING (status = 'published');

-- 4. events (only active/published events visible to public API)
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access to non-draft events" ON public.events;
CREATE POLICY "Allow public read access to non-draft events"
ON public.events
FOR SELECT
TO public
USING (status != 'draft');

-- 5. contributions (public showcase of student open-source contributions)
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access to contributions" ON public.contributions;
CREATE POLICY "Allow public read access to contributions"
ON public.contributions
FOR SELECT
TO public
USING (true);

-- ============================================================================
-- PART 3: Sensitive & Server-Only Tables (Enable RLS & Deny All Public API Access)
-- Backend server operations using SUPABASE_SERVICE_ROLE_KEY bypass RLS.
-- Explicit deny-all policies prevent unauthenticated/anon PostgREST queries
-- and clear the 'rls_enabled_no_policy' linter advisory.
-- ============================================================================

-- 6. otp_sessions (Resolves 0023_sensitive_columns_exposed)
ALTER TABLE public.otp_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Block all public API access to otp_sessions" ON public.otp_sessions;
CREATE POLICY "Block all public API access to otp_sessions"
ON public.otp_sessions
FOR ALL
TO public
USING (false)
WITH CHECK (false);

-- 7. registrations (Contains student PII: email, phone, name, department)
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Block all public API access to registrations" ON public.registrations;
CREATE POLICY "Block all public API access to registrations"
ON public.registrations
FOR ALL
TO public
USING (false)
WITH CHECK (false);

-- 8. event_registrations (Contains attendee PII: email, mobile, college)
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Block all public API access to event_registrations" ON public.event_registrations;
CREATE POLICY "Block all public API access to event_registrations"
ON public.event_registrations
FOR ALL
TO public
USING (false)
WITH CHECK (false);

-- 9. feedbacks (Contains feedback submissions and emails)
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Block all public API access to feedbacks" ON public.feedbacks;
CREATE POLICY "Block all public API access to feedbacks"
ON public.feedbacks
FOR ALL
TO public
USING (false)
WITH CHECK (false);

-- 10. telegram_users (Resolves 0008_rls_enabled_no_policy on telegram_users)
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'telegram_users') THEN
        ALTER TABLE public.telegram_users ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Block all public API access to telegram_users" ON public.telegram_users;
        CREATE POLICY "Block all public API access to telegram_users"
            ON public.telegram_users FOR ALL TO public USING (false) WITH CHECK (false);
    END IF;
END $$;

-- 11. rate_limits (Defensive hardening for rate limiting storage)
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'rate_limits') THEN
        ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Block all public API access to rate_limits" ON public.rate_limits;
        CREATE POLICY "Block all public API access to rate_limits"
            ON public.rate_limits FOR ALL TO public USING (false) WITH CHECK (false);
    END IF;
END $$;
