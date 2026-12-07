import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getCallToken } from "@/lib/livekit.functions";

export const Route = createFileRoute("/home")({
  head: () => ({ meta: [{ title: "Home · JUST US ♡" }, { name: "robots", content: "noindex" }] }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const { session, loading, name } = useAuth();
  const tokenFn = useServerFn(getCallToken);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/" });
  }, [loading, session, navigate]);

  async function testCall() {
    setStatus("Checking call connection…");
    const res = await tokenFn();
    setStatus("token" in res ? "Call connection ready ♡" : res.error);
  }

  if (!session) return null;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-linear-to-b from-rose-100 to-pink-200 px-6 text-center">
      <h1 className="text-3xl font-bold text-rose-600">Hi {name} ♡</h1>
      <button onClick={testCall} className="rounded-2xl bg-rose-500 px-6 py-3 font-semibold text-white">Test call connection</button>
      {status && <p className="text-rose-500">{status}</p>}
      <button onClick={() => supabase.auth.signOut()} className="text-sm text-rose-400 underline">Sign out</button>
    </main>
  );
}
