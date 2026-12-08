CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  sender_name text NOT NULL,
  kind text NOT NULL DEFAULT 'text' CHECK (kind IN ('text','ai','call','call_declined','call_ended')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_created_at_idx ON public.messages (created_at DESC);
GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "The two accounts read messages" ON public.messages FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'email') IN ('priyanshu@justus.app','sidrah@justus.app'));
CREATE POLICY "The two accounts send as themselves" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND (auth.jwt() ->> 'email') IN ('priyanshu@justus.app','sidrah@justus.app'));
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;