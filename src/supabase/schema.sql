-- =========================================================================
-- RISE-BEC – Alumni Mentorship, Networking & Career Referral Platform
-- Department of Information Science and Engineering (ISE)
-- Basaveshwar Engineering College (BEC), Bagalkote
-- Complete Production PostgreSQL Schema, RLS Policies, Triggers & Realtime
-- =========================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================================================================
-- 1. CORE IDENTITY & PROFILE TABLES
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'alumni', 'admin', 'faculty')),
    profile_image TEXT,
    phone TEXT,
    headline TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deactivated')),
    is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    online_status_visible BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Upgrade existing profiles table safely if already created
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS headline TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS online_status_visible BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

-- Update status check constraint safely
DO $$
BEGIN
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_status_check;
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_status_check CHECK (status IN ('active', 'suspended', 'deactivated'));
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.student_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    usn TEXT NOT NULL UNIQUE,
    department TEXT NOT NULL DEFAULT 'Information Science and Engineering',
    semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
    skills TEXT[] DEFAULT '{}',
    interests TEXT[] DEFAULT '{}',
    career_goals TEXT,
    preferred_career_domain TEXT,
    preferred_mentorship_areas TEXT[] DEFAULT '{}',
    projects JSONB DEFAULT '[]'::jsonb,
    cgpa NUMERIC(3,2),
    github_url TEXT,
    linkedin_url TEXT,
    resume_url TEXT,
    phone TEXT,
    bio TEXT
);

ALTER TABLE public.student_profiles ADD COLUMN IF NOT EXISTS preferred_career_domain TEXT;
ALTER TABLE public.student_profiles ADD COLUMN IF NOT EXISTS projects JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.student_profiles ADD COLUMN IF NOT EXISTS resume_url TEXT;

CREATE TABLE IF NOT EXISTS public.alumni_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    usn TEXT NOT NULL,
    department TEXT NOT NULL DEFAULT 'Information Science and Engineering',
    graduation_year INTEGER NOT NULL CHECK (graduation_year >= 1970 AND graduation_year <= 2035),
    company TEXT NOT NULL,
    job_role TEXT NOT NULL,
    skills TEXT[] DEFAULT '{}',
    expertise TEXT[] DEFAULT '{}',
    experience INTEGER NOT NULL DEFAULT 0,
    linkedin_url TEXT,
    github_url TEXT,
    phone TEXT,
    bio TEXT,
    current_location TEXT,
    mentorship_interests TEXT[] DEFAULT '{}',
    achievements TEXT[] DEFAULT '{}',
    is_available_for_mentorship BOOLEAN NOT NULL DEFAULT TRUE,
    contribution_points INTEGER NOT NULL DEFAULT 0,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
    verification_notes TEXT
);

ALTER TABLE public.alumni_profiles ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT 'Information Science and Engineering';
ALTER TABLE public.alumni_profiles ADD COLUMN IF NOT EXISTS achievements TEXT[] DEFAULT '{}';
ALTER TABLE public.alumni_profiles ADD COLUMN IF NOT EXISTS is_available_for_mentorship BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.alumni_profiles ADD COLUMN IF NOT EXISTS contribution_points INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.faculty_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    faculty_id TEXT NOT NULL UNIQUE,
    department TEXT NOT NULL DEFAULT 'Department of Information Science and Engineering',
    designation TEXT NOT NULL,
    qualification TEXT NOT NULL,
    specialization TEXT[] DEFAULT '{}',
    experience INTEGER NOT NULL DEFAULT 0,
    office_location TEXT,
    office_hours TEXT,
    phone TEXT,
    linkedin_url TEXT,
    bio TEXT
);

-- =========================================================================
-- 2. MENTORSHIP & NETWORKING TABLES
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.mentorship_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    mentorship_goal TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
    response_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_active_student_alumni_request UNIQUE (student_id, alumni_id)
);

CREATE TABLE IF NOT EXISTS public.mentorship_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.mentorship_requests(id) ON DELETE SET NULL,
    connection_status TEXT NOT NULL DEFAULT 'active' CHECK (connection_status IN ('active', 'completed', 'paused', 'removed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_student_alumni_connection UNIQUE (student_id, alumni_id)
);

DO $$
BEGIN
  ALTER TABLE public.mentorship_connections DROP CONSTRAINT IF EXISTS mentorship_connections_connection_status_check;
  ALTER TABLE public.mentorship_connections ADD CONSTRAINT mentorship_connections_connection_status_check
    CHECK (connection_status IN ('active', 'completed', 'paused', 'removed'));
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.mentorship_goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    connection_id UUID NOT NULL REFERENCES public.mentorship_connections(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    target_date DATE,
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    status TEXT NOT NULL DEFAULT 'Not Started' CHECK (status IN ('Not Started', 'In Progress', 'Completed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.mentorship_activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    connection_id UUID NOT NULL REFERENCES public.mentorship_connections(id) ON DELETE CASCADE,
    activity_description TEXT NOT NULL,
    activity_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    logged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.mentorship_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    connection_id UUID NOT NULL REFERENCES public.mentorship_connections(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    helpful_areas TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_feedback_per_connection UNIQUE (connection_id, student_id)
);

-- =========================================================================
-- 3. REAL-TIME MESSAGING, CALLING & NOTIFICATIONS
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    connection_id TEXT NOT NULL,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_name TEXT,
    receiver_role TEXT,
    content TEXT NOT NULL DEFAULT '',
    attachments JSONB DEFAULT '[]'::jsonb,
    reply_to JSONB,
    reactions JSONB DEFAULT '[]'::jsonb,
    read_by UUID[] DEFAULT '{}',
    delivered_to UUID[] DEFAULT '{}',
    message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'media', 'call_event', 'system')),
    call_meta JSONB,
    is_reported BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_connection_created ON public.messages (connection_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages (sender_id, receiver_id);

CREATE TABLE IF NOT EXISTS public.call_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    call_id TEXT NOT NULL UNIQUE,
    connection_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('audio', 'video')),
    caller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    callee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'connecting', 'connected', 'ended', 'rejected', 'missed', 'failed')),
    duration_sec INTEGER NOT NULL DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    connected_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT DEFAULT 'General' CHECK (category IN ('Event', 'Webinar', 'Opportunity', 'General')),
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    author_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS author_name TEXT;

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    recipient_role TEXT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    link TEXT,
    connection_id TEXT,
    sender_id UUID,
    sender_name TEXT,
    sender_role TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS recipient_role TEXT;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS connection_id TEXT;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS sender_id UUID;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS sender_name TEXT;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS sender_role TEXT;

DO $$
BEGIN
  ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
  ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
    CHECK (type IN ('request', 'approval', 'rejection', 'announcement', 'goal', 'system', 'message', 'call', 'referral', 'interview', 'roadmap', 'event', 'report'));
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- =========================================================================
-- 4. CAREER REFERRALS, MOCK INTERVIEWS, ROADMAPS, STORIES, LIBRARY, EVENTS
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.referral_opportunities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    opportunity_type TEXT NOT NULL CHECK (opportunity_type IN ('job', 'internship', 'fresher', 'referral')),
    location TEXT NOT NULL DEFAULT 'Bengaluru / Hybrid',
    work_mode TEXT NOT NULL DEFAULT 'Hybrid' CHECK (work_mode IN ('Onsite', 'Remote', 'Hybrid')),
    description TEXT NOT NULL,
    eligibility TEXT NOT NULL,
    required_skills TEXT[] DEFAULT '{}',
    application_link TEXT,
    deadline DATE,
    is_referral_available BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'removed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.referral_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id UUID NOT NULL REFERENCES public.referral_opportunities(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    resume_url TEXT,
    portfolio_url TEXT,
    note TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'referred', 'declined')),
    alumni_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_referral_request_per_opportunity UNIQUE (opportunity_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.mock_interviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    interview_type TEXT NOT NULL CHECK (interview_type IN ('DSA', 'System Design', 'Full Stack', 'AI/ML', 'HR & Behavioral', 'Resume Review')),
    preferred_slots TEXT NOT NULL,
    scheduled_at TIMESTAMP WITH TIME ZONE,
    meeting_link TEXT,
    status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'scheduled', 'completed', 'cancelled', 'declined')),
    student_notes TEXT,
    feedback TEXT,
    improvement_suggestions TEXT,
    prep_resources TEXT[] DEFAULT '{}',
    rating INTEGER CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.career_roadmaps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    target_role TEXT NOT NULL,
    required_skills TEXT[] DEFAULT '{}',
    learning_resources JSONB DEFAULT '[]'::jsonb,
    project_suggestions TEXT[] DEFAULT '{}',
    interview_advice TEXT NOT NULL,
    experience_summary TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.saved_roadmaps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    roadmap_id UUID NOT NULL REFERENCES public.career_roadmaps(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_saved_roadmap UNIQUE (user_id, roadmap_id)
);

CREATE TABLE IF NOT EXISTS public.alumni_stories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alumni_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Career Journey', 'Achievement', 'Placement Experience', 'Technical Accomplishment', 'Advice')),
    summary TEXT NOT NULL,
    content TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.knowledge_resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('DSA & Coding', 'System Design', 'Resume & Prep', 'Core CS Notes', 'Higher Studies', 'Projects')),
    description TEXT NOT NULL,
    resource_url TEXT,
    file_url TEXT,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.events_webinars (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    speaker_name TEXT NOT NULL,
    speaker_role TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('Webinar', 'Alumni Talk', 'Workshop', 'Placement Prep')),
    description TEXT NOT NULL,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    meeting_link TEXT,
    location TEXT DEFAULT 'Online / BEC ISE Seminar Hall',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.event_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events_webinars(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_event_registration UNIQUE (event_id, user_id)
);

-- =========================================================================
-- 5. PRIVACY-SAFE MODERATION & AUDIT LOGGING
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.moderation_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reported_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    target_type TEXT NOT NULL CHECK (target_type IN ('account', 'message', 'referral', 'story', 'resource')),
    target_id TEXT NOT NULL,
    thread_id TEXT,
    reason TEXT NOT NULL,
    details TEXT,
    evidence_snapshot JSONB,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved_action_taken', 'dismissed')),
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolution_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- =========================================================================
-- 6. SECURITY HELPER FUNCTIONS
-- =========================================================================

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND (role = 'admin' OR role = 'faculty') AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_verified_alumni()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.alumni_profiles a
    JOIN public.profiles p ON p.id = a.user_id
    WHERE a.user_id = auth.uid() AND a.verification_status = 'approved' AND p.status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Prevent unauthorized role escalation on self-update
CREATE OR REPLACE FUNCTION public.guard_profile_role_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only authorized administrators may change account roles.';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only authorized administrators may change account status.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_guard_profile_role_change ON public.profiles;
CREATE TRIGGER trg_guard_profile_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_change();

-- Server-side faculty/admin verification check without exposing invite code in client bundles
CREATE OR REPLACE FUNCTION public.verify_faculty_eligibility(p_email TEXT, p_invite_code TEXT DEFAULT '')
RETURNS BOOLEAN AS $$
DECLARE
  clean_email TEXT := lower(trim(coalesce(p_email, '')));
  clean_code TEXT := trim(coalesce(p_invite_code, ''));
BEGIN
  IF clean_email LIKE '%@becbgk.edu' OR clean_email LIKE '%@becbgk.ac.in' THEN
    RETURN TRUE;
  END IF;
  IF clean_code = 'BEC-ISE-FACULTY-2026' THEN
    RETURN TRUE;
  END IF;
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- =========================================================================
-- 7. ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
-- =========================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events_webinars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Drop old overly permissive policies before recreating strict ones
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- PROFILES
CREATE POLICY "Authenticated users read active profiles" ON public.profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin() OR (auth.role() = 'authenticated' AND status = 'active'));

CREATE POLICY "Public landing count read" ON public.profiles
    FOR SELECT USING (role = 'alumni' AND status = 'active');

CREATE POLICY "Users insert own safe profile" ON public.profiles
    FOR INSERT WITH CHECK (
        auth.uid() = id
        AND (
            role IN ('student', 'alumni')
            OR (role IN ('admin', 'faculty') AND public.verify_faculty_eligibility(email, ''))
        )
    );

CREATE POLICY "Users update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins update any profile" ON public.profiles
    FOR UPDATE USING (public.is_admin());

-- STUDENT PROFILES
CREATE POLICY "View student profiles" ON public.student_profiles
    FOR SELECT USING (
        auth.uid() = user_id
        OR public.is_admin()
        OR public.is_verified_alumni()
    );

CREATE POLICY "Students insert own profile" ON public.student_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students update own profile" ON public.student_profiles
    FOR UPDATE USING (auth.uid() = user_id AND public.is_active_user());

CREATE POLICY "Admins manage student profiles" ON public.student_profiles
    FOR ALL USING (public.is_admin());

-- ALUMNI PROFILES
CREATE POLICY "View alumni profiles" ON public.alumni_profiles
    FOR SELECT USING (
        verification_status = 'approved'
        OR auth.uid() = user_id
        OR public.is_admin()
    );

CREATE POLICY "Alumni insert own profile" ON public.alumni_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Alumni update own profile" ON public.alumni_profiles
    FOR UPDATE USING (auth.uid() = user_id AND public.is_active_user());

CREATE POLICY "Admins manage alumni profiles" ON public.alumni_profiles
    FOR ALL USING (public.is_admin());

-- FACULTY PROFILES
CREATE POLICY "Authenticated read faculty profiles" ON public.faculty_profiles
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Faculty insert own profile" ON public.faculty_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Faculty update own profile" ON public.faculty_profiles
    FOR UPDATE USING (auth.uid() = user_id OR public.is_admin());

-- MENTORSHIP REQUESTS
CREATE POLICY "View own mentorship requests" ON public.mentorship_requests
    FOR SELECT USING (auth.uid() = student_id OR auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Students create mentorship requests" ON public.mentorship_requests
    FOR INSERT WITH CHECK (auth.uid() = student_id AND public.is_active_user());

CREATE POLICY "Alumni or student update mentorship requests" ON public.mentorship_requests
    FOR UPDATE USING (auth.uid() = alumni_id OR auth.uid() = student_id OR public.is_admin());

-- MENTORSHIP CONNECTIONS
CREATE POLICY "View own connections" ON public.mentorship_connections
    FOR SELECT USING (auth.uid() = student_id OR auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Participants create connections" ON public.mentorship_connections
    FOR INSERT WITH CHECK ((auth.uid() = alumni_id OR auth.uid() = student_id OR public.is_admin()) AND public.is_active_user());

CREATE POLICY "Participants update or remove connections" ON public.mentorship_connections
    FOR UPDATE USING (auth.uid() = student_id OR auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Participants delete connections" ON public.mentorship_connections
    FOR DELETE USING (auth.uid() = student_id OR auth.uid() = alumni_id OR public.is_admin());

-- MENTORSHIP GOALS & ACTIVITIES
CREATE POLICY "Participants manage goals" ON public.mentorship_goals
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.mentorship_connections c
            WHERE c.id = connection_id AND (c.student_id = auth.uid() OR c.alumni_id = auth.uid() OR public.is_admin())
        )
    );

CREATE POLICY "Participants manage activities" ON public.mentorship_activities
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.mentorship_connections c
            WHERE c.id = connection_id AND (c.student_id = auth.uid() OR c.alumni_id = auth.uid() OR public.is_admin())
        )
    );

-- MENTORSHIP FEEDBACK
CREATE POLICY "Authenticated read mentorship feedback" ON public.mentorship_feedback
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Students submit feedback for own connections" ON public.mentorship_feedback
    FOR INSERT WITH CHECK (auth.uid() = student_id AND public.is_active_user());

-- MESSAGES (STRICT PRIVACY: NO UNRESTRICTED ADMIN SNOOPING)
CREATE POLICY "Only thread participants read messages" ON public.messages
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Active participants send messages" ON public.messages
    FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_active_user());

CREATE POLICY "Participants update read/reaction/report state" ON public.messages
    FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- CALL SESSIONS
CREATE POLICY "Participants read own call sessions" ON public.call_sessions
    FOR SELECT USING (auth.uid() = caller_id OR auth.uid() = callee_id OR public.is_admin());

CREATE POLICY "Participants create call sessions" ON public.call_sessions
    FOR INSERT WITH CHECK (auth.uid() = caller_id AND public.is_active_user());

CREATE POLICY "Participants update call sessions" ON public.call_sessions
    FOR UPDATE USING (auth.uid() = caller_id OR auth.uid() = callee_id);

-- ANNOUNCEMENTS
CREATE POLICY "Public read announcements" ON public.announcements
    FOR SELECT USING (true);

CREATE POLICY "Admins manage announcements" ON public.announcements
    FOR ALL USING (public.is_admin());

-- NOTIFICATIONS
CREATE POLICY "Users read own notifications" ON public.notifications
    FOR SELECT USING (
        auth.uid() = user_id
        OR (public.is_admin() AND recipient_role IN ('admin', 'faculty'))
    );

CREATE POLICY "Authenticated users insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND public.is_active_user());

CREATE POLICY "Users update own notifications" ON public.notifications
    FOR UPDATE USING (
        auth.uid() = user_id
        OR (public.is_admin() AND recipient_role IN ('admin', 'faculty'))
    );

-- REFERRAL OPPORTUNITIES & REQUESTS
CREATE POLICY "Authenticated read open referrals" ON public.referral_opportunities
    FOR SELECT USING (auth.role() = 'authenticated' AND (status != 'removed' OR public.is_admin() OR auth.uid() = alumni_id));

CREATE POLICY "Verified alumni create referrals" ON public.referral_opportunities
    FOR INSERT WITH CHECK (auth.uid() = alumni_id AND (public.is_verified_alumni() OR public.is_admin()));

CREATE POLICY "Owner or admin update referrals" ON public.referral_opportunities
    FOR UPDATE USING (auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "View own referral requests" ON public.referral_requests
    FOR SELECT USING (auth.uid() = student_id OR auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Students create referral requests" ON public.referral_requests
    FOR INSERT WITH CHECK (auth.uid() = student_id AND public.is_active_user());

CREATE POLICY "Alumni update referral request status" ON public.referral_requests
    FOR UPDATE USING (auth.uid() = alumni_id OR auth.uid() = student_id OR public.is_admin());

-- MOCK INTERVIEWS
CREATE POLICY "View own mock interviews" ON public.mock_interviews
    FOR SELECT USING (auth.uid() = student_id OR auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Students request mock interviews" ON public.mock_interviews
    FOR INSERT WITH CHECK (auth.uid() = student_id AND public.is_active_user());

CREATE POLICY "Participants update mock interviews" ON public.mock_interviews
    FOR UPDATE USING (auth.uid() = student_id OR auth.uid() = alumni_id);

-- CAREER ROADMAPS & SAVED ROADMAPS
CREATE POLICY "Authenticated read roadmaps" ON public.career_roadmaps
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Verified alumni create roadmaps" ON public.career_roadmaps
    FOR INSERT WITH CHECK (auth.uid() = alumni_id AND (public.is_verified_alumni() OR public.is_admin()));

CREATE POLICY "Owner or admin manage roadmaps" ON public.career_roadmaps
    FOR UPDATE USING (auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Owner or admin delete roadmaps" ON public.career_roadmaps
    FOR DELETE USING (auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Users manage own saved roadmaps" ON public.saved_roadmaps
    FOR ALL USING (auth.uid() = user_id);

-- ALUMNI STORIES & KNOWLEDGE LIBRARY & EVENTS
CREATE POLICY "Authenticated read stories" ON public.alumni_stories
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Verified alumni publish stories" ON public.alumni_stories
    FOR INSERT WITH CHECK (auth.uid() = alumni_id AND (public.is_verified_alumni() OR public.is_admin()));

CREATE POLICY "Owner or admin manage stories" ON public.alumni_stories
    FOR DELETE USING (auth.uid() = alumni_id OR public.is_admin());

CREATE POLICY "Authenticated read knowledge resources" ON public.knowledge_resources
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Verified alumni or admin publish resources" ON public.knowledge_resources
    FOR INSERT WITH CHECK (auth.uid() = author_id AND (public.is_verified_alumni() OR public.is_admin()));

CREATE POLICY "Owner or admin delete resources" ON public.knowledge_resources
    FOR DELETE USING (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Authenticated read events" ON public.events_webinars
    FOR SELECT USING (true);

CREATE POLICY "Verified alumni or admin create events" ON public.events_webinars
    FOR INSERT WITH CHECK (auth.uid() = organizer_id AND (public.is_verified_alumni() OR public.is_admin()));

CREATE POLICY "Owner or admin delete events" ON public.events_webinars
    FOR DELETE USING (auth.uid() = organizer_id OR public.is_admin());

CREATE POLICY "Users manage own event registrations" ON public.event_registrations
    FOR ALL USING (auth.uid() = user_id OR public.is_admin());

-- MODERATION REPORTS & ADMIN AUDIT LOGS
CREATE POLICY "Reporters read own reports and admins read all" ON public.moderation_reports
    FOR SELECT USING (auth.uid() = reporter_id OR public.is_admin());

CREATE POLICY "Active users submit moderation reports" ON public.moderation_reports
    FOR INSERT WITH CHECK (auth.uid() = reporter_id AND public.is_active_user());

CREATE POLICY "Admins update moderation reports" ON public.moderation_reports
    FOR UPDATE USING (public.is_admin());

CREATE POLICY "Admins read audit logs" ON public.admin_audit_logs
    FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins insert audit logs" ON public.admin_audit_logs
    FOR INSERT WITH CHECK (public.is_admin() AND auth.uid() = admin_id);

-- =========================================================================
-- 8. SUPABASE STORAGE BUCKETS & POLICIES
-- =========================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-photos', 'profile-photos', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-attachments', 'chat-attachments', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('knowledge-resources', 'knowledge-resources', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view profile photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload own profile photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own profile photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated view chat attachments" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload chat attachments" ON storage.objects;

CREATE POLICY "Public can view profile photos" ON storage.objects
    FOR SELECT USING (bucket_id IN ('profile-photos', 'chat-attachments', 'knowledge-resources'));

CREATE POLICY "Authenticated upload own folder" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id IN ('profile-photos', 'chat-attachments', 'knowledge-resources')
        AND auth.role() = 'authenticated'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Authenticated update own folder" ON storage.objects
    FOR UPDATE USING (
        bucket_id IN ('profile-photos', 'chat-attachments', 'knowledge-resources')
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- =========================================================================
-- 9. REALTIME PUBLICATION
-- =========================================================================

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'messages',
    'notifications',
    'call_sessions',
    'mentorship_requests',
    'mentorship_connections',
    'referral_requests',
    'mock_interviews'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END $$;
