-- Supabase schema for CalmTodo.
-- Safe to run repeatedly in the Supabase SQL editor: it creates missing tables, adds columns
-- introduced after the first release, and recreates the access policies.

-- 1. Todo sessions (groupings)
CREATE TABLE IF NOT EXISTS todo_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    rank INTEGER NOT NULL DEFAULT 1,
    allocated_date DATE,
    end_date DATE,
    color TEXT DEFAULT '#3B82F6',
    completed BOOLEAN DEFAULT FALSE,
    notes TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Sub-events inside sessions
CREATE TABLE IF NOT EXISTS session_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES todo_sessions(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'general',
    event_date DATE,
    event_time TIME,
    duration_mins INTEGER DEFAULT 60,
    location TEXT DEFAULT '',
    completed BOOLEAN DEFAULT FALSE,
    sort_order INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Columns the app uses that were missing from the original schema file.
ALTER TABLE todo_sessions ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE session_events ADD COLUMN IF NOT EXISTS event_date DATE;

-- 3. External calendar feeds (url is stored base64-encoded by the app)
CREATE TABLE IF NOT EXISTS external_calendars (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'google', -- 'google' or 'apple'
    url TEXT NOT NULL,
    color TEXT DEFAULT '#10B981',
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Key/value app settings
CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS session_events_session_id_idx ON session_events (session_id);

-- Row Level Security.
-- NOTE: these policies give anyone holding the publishable key full read/write access. That
-- matches the original single-user design, but it means the data is effectively public.
-- Add Supabase Auth and owner-scoped policies before storing anything sensitive.
ALTER TABLE todo_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE external_calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    tbl TEXT;
    action TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['todo_sessions', 'session_events', 'external_calendars', 'app_settings'] LOOP
        FOREACH action IN ARRAY ARRAY['select', 'insert', 'update', 'delete'] LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'Allow public ' || action || ' ' || tbl, tbl);
            EXECUTE format(
                'CREATE POLICY %I ON %I FOR %s %s',
                'Allow public ' || action || ' ' || tbl,
                tbl,
                upper(action),
                CASE action WHEN 'insert' THEN 'WITH CHECK (true)' ELSE 'USING (true)' END
            );
        END LOOP;
    END LOOP;
END $$;

-- Newer Supabase projects don't expose new tables to the API roles automatically.
GRANT SELECT, INSERT, UPDATE, DELETE ON todo_sessions, session_events, external_calendars, app_settings
    TO anon, authenticated;
