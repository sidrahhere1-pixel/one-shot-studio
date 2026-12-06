CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Love',
  avatar_emoji text NOT NULL DEFAULT '🌸',
  last_seen timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.couples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL UNIQUE,
  user_b uuid UNIQUE,
  invite_code text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  paired_at timestamptz
);
CREATE INDEX couples_user_b_idx ON public.couples(user_b);
CREATE TABLE public.calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  caller_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'ringing',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX calls_couple_created_idx ON public.calls(couple_id, created_at desc);

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.couples, public.calls TO authenticated;
GRANT ALL ON public.profiles, public.couples, public.calls TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.partner_of(_uid uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN user_a = _uid THEN user_b ELSE user_a END
  FROM public.couples WHERE (user_a = _uid OR user_b = _uid) AND user_b IS NOT NULL LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.partner_of(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.partner_of(uuid) TO authenticated, service_role;

CREATE POLICY "Read own or partner profile" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR id = (select public.partner_of((select auth.uid()))));
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Read own couple" ON public.couples FOR SELECT TO authenticated
  USING (user_a = (select auth.uid()) OR user_b = (select auth.uid()));
CREATE POLICY "Read own calls" ON public.calls FOR SELECT TO authenticated
  USING (couple_id IN (SELECT id FROM public.couples WHERE user_a = (select auth.uid()) OR user_b = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NULLIF(NEW.raw_user_meta_data->>'display_name',''), split_part(NEW.email,'@',1)));
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();