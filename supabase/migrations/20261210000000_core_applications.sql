-- Migration: 20261210000000_core_applications.sql
-- Description: Store junior core team / club handover applications and selection status.

CREATE TABLE IF NOT EXISTS public.core_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    register_number TEXT DEFAULT ''::text NOT NULL,
    year TEXT NOT NULL,
    department TEXT NOT NULL,
    preferred_track TEXT NOT NULL,
    github_or_linkedin TEXT DEFAULT ''::text NOT NULL,
    skills TEXT DEFAULT ''::text NOT NULL,
    motivation TEXT NOT NULL,
    weekly_hours TEXT NOT NULL,
    status TEXT DEFAULT 'pending'::text NOT NULL CHECK (status IN ('pending', 'shortlisted', 'interviewed', 'selected', 'rejected')),
    test_score INTEGER,
    admin_notes TEXT DEFAULT ''::text NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

DROP TRIGGER IF EXISTS set_updated_at ON public.core_applications;
CREATE TRIGGER set_updated_at
    BEFORE UPDATE ON public.core_applications
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Block public/anon PostgREST access (contains student PII); server uses service_role
ALTER TABLE public.core_applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Block all public API access to core_applications" ON public.core_applications;
CREATE POLICY "Block all public API access to core_applications"
    ON public.core_applications
    FOR ALL
    TO public
    USING (false)
    WITH CHECK (false);

-- Allow 'apply' section in site_configs so /apply toggle & poster can be managed in Site CMS
ALTER TABLE public.site_configs DROP CONSTRAINT IF EXISTS site_configs_section_check;
ALTER TABLE public.site_configs
    ADD CONSTRAINT site_configs_section_check
    CHECK (section IN ('hero', 'about', 'whatwedo', 'boardmembers', 'gallery', 'footer', 'apply'));
