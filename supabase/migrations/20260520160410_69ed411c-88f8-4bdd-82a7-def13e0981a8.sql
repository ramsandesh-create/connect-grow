
-- =========================================================================
-- ENUMS
-- =========================================================================
CREATE TYPE public.app_role AS ENUM ('founder', 'investor', 'admin');
CREATE TYPE public.access_level AS ENUM ('public', 'investor_only', 'nda_protected');
CREATE TYPE public.match_status AS ENUM ('pending', 'mutual_interest', 'rejected');

-- =========================================================================
-- PROFILES
-- =========================================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- =========================================================================
-- USER ROLES (separate table per security best practice)
-- =========================================================================
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.app_role
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1
$$;

CREATE POLICY "user_roles_select_own" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "user_roles_insert_own" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- =========================================================================
-- FOUNDER PROFILES
-- =========================================================================
CREATE TABLE public.founder_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  sector TEXT NOT NULL,
  stage TEXT NOT NULL,
  ask_amount NUMERIC NOT NULL DEFAULT 0,
  min_check_size NUMERIC NOT NULL DEFAULT 0,
  bio TEXT,
  website TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.founder_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "founder_profiles_select_authenticated" ON public.founder_profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "founder_profiles_insert_own" ON public.founder_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'founder'));
CREATE POLICY "founder_profiles_update_own" ON public.founder_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "founder_profiles_delete_own" ON public.founder_profiles
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========================================================================
-- INVESTOR PROFILES
-- =========================================================================
CREATE TABLE public.investor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  firm_name TEXT NOT NULL,
  ticket_size_min NUMERIC NOT NULL DEFAULT 0,
  ticket_size_max NUMERIC NOT NULL DEFAULT 0,
  stages_focus TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  sectors_focus TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.investor_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "investor_profiles_select_authenticated" ON public.investor_profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "investor_profiles_insert_own" ON public.investor_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'investor'));
CREATE POLICY "investor_profiles_update_own" ON public.investor_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "investor_profiles_delete_own" ON public.investor_profiles
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========================================================================
-- PITCH VIDEOS
-- =========================================================================
CREATE TABLE public.pitch_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  founder_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT NOT NULL,
  access_level public.access_level NOT NULL DEFAULT 'public',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.pitch_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pitch_videos_select_by_access_level" ON public.pitch_videos
  FOR SELECT TO authenticated USING (
    access_level = 'public'
    OR (access_level = 'investor_only' AND public.has_role(auth.uid(), 'investor'))
    OR founder_id = auth.uid()
  );
CREATE POLICY "pitch_videos_insert_own" ON public.pitch_videos
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = founder_id AND public.has_role(auth.uid(), 'founder'));
CREATE POLICY "pitch_videos_update_own" ON public.pitch_videos
  FOR UPDATE TO authenticated USING (auth.uid() = founder_id);
CREATE POLICY "pitch_videos_delete_own" ON public.pitch_videos
  FOR DELETE TO authenticated USING (auth.uid() = founder_id);

-- =========================================================================
-- VIDEO AUDIT LOGS
-- =========================================================================
CREATE TABLE public.video_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.pitch_videos(id) ON DELETE CASCADE,
  viewer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.video_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_logs_insert_self" ON public.video_audit_logs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = viewer_id);
CREATE POLICY "audit_logs_select_founder" ON public.video_audit_logs
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.pitch_videos v WHERE v.id = video_id AND v.founder_id = auth.uid())
  );

-- =========================================================================
-- MATCH SIGNALS
-- =========================================================================
CREATE TABLE public.match_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status public.match_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(sender_id, receiver_id)
);
ALTER TABLE public.match_signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "match_signals_select_participant" ON public.match_signals
  FOR SELECT TO authenticated USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "match_signals_insert_sender" ON public.match_signals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "match_signals_update_participant" ON public.match_signals
  FOR UPDATE TO authenticated USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- =========================================================================
-- STRUCTURED FEEDBACK
-- =========================================================================
CREATE TABLE public.structured_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.pitch_videos(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  rating INTEGER NOT NULL CHECK (rating BETWEEN 0 AND 100),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(video_id, reviewer_id)
);
ALTER TABLE public.structured_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "feedback_insert_investor" ON public.structured_feedback
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = reviewer_id AND public.has_role(auth.uid(), 'investor')
  );
CREATE POLICY "feedback_select_reviewer_or_founder" ON public.structured_feedback
  FOR SELECT TO authenticated USING (
    auth.uid() = reviewer_id
    OR EXISTS (SELECT 1 FROM public.pitch_videos v WHERE v.id = video_id AND v.founder_id = auth.uid())
  );

-- =========================================================================
-- TRIGGERS: updated_at + auto-create profile on signup
-- =========================================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER tr_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER tr_founder_profiles_updated_at BEFORE UPDATE ON public.founder_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER tr_investor_profiles_updated_at BEFORE UPDATE ON public.investor_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER tr_pitch_videos_updated_at BEFORE UPDATE ON public.pitch_videos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER tr_match_signals_updated_at BEFORE UPDATE ON public.match_signals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile row on new signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
