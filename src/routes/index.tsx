import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ACCOUNTS, type AccountName } from "@/lib/accounts";
import { prepareSignIn } from "@/lib/auth.functions";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "JUST US ♡" }, { name: "description", content: "A private space for two." }] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const prepare = useServerFn(prepareSignIn);
  const [name, setName] = useState<AccountName>("Priyanshu");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/home" });
  }, [session, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await prepare({ data: { name, password } });
    if (!res.ok || !res.email || !res.authPassword) {
      setError("Wrong password ♡");
      setBusy(false);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: res.email, password: res.authPassword });
    if (error) setError("Couldn't sign in, try again");
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-linear-to-b from-rose-100 to-pink-200 px-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white/80 p-8 shadow-xl backdrop-blur">
        <h1 className="text-center text-4xl font-bold tracking-tight text-rose-600">JUST US ♡</h1>
        <p className="mt-2 text-center text-sm text-rose-400">Who's here?</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          {ACCOUNTS.map((a) => (
            <button
              type="button"
              key={a.name}
              onClick={() => setName(a.name)}
              className={`rounded-2xl py-3 font-semibold transition ${name === a.name ? "bg-rose-500 text-white" : "bg-rose-50 text-rose-500"}`}
            >
              {a.name}
            </button>
          ))}
        </div>
        <label className="mt-6 block text-sm text-rose-500" htmlFor="pw">Password</label>
        <input
          id="pw"
          type="password"
          inputMode="numeric"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-2xl border border-rose-200 bg-white px-4 py-3 outline-hidden focus:border-rose-400"
        />
        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-2xl bg-rose-500 py-3 font-semibold text-white disabled:opacity-60">
          {busy ? "Opening…" : "Enter"}
        </button>
      </form>
    </main>
  );
}
