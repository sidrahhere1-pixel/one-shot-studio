import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ACCOUNTS, type AccountName } from "@/lib/accounts";
import { prepareSignIn } from "@/lib/auth.functions";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Just Us · a private line for two" },
      { name: "description", content: "A private voice line and chat for two." },
      { property: "og:title", content: "Just Us" },
      { property: "og:description", content: "A private voice line and chat for two." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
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
    <main className="flex min-h-dvh items-center justify-center bg-dusk px-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-border bg-card/80 p-8 shadow-glow backdrop-blur-md">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-rose-glow text-2xl">♡</div>
        <h1 className="mt-4 text-center font-display text-4xl font-semibold">Just Us</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">Who's here?</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          {ACCOUNTS.map((a) => (
            <button
              type="button"
              key={a.name}
              onClick={() => setName(a.name)}
              aria-pressed={name === a.name}
              className={`rounded-2xl py-3 font-semibold transition ${name === a.name ? "bg-rose-glow text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
            >
              {a.name}
            </button>
          ))}
        </div>
        <label className="mt-6 block text-sm text-muted-foreground" htmlFor="pw">
          Password
        </label>
        <input
          id="pw"
          type="password"
          inputMode="numeric"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-3 text-base outline-hidden focus:border-ring"
        />
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        <button
          disabled={busy}
          className="mt-6 w-full rounded-2xl bg-rose-glow py-3 font-semibold text-primary-foreground shadow-glow disabled:opacity-60"
        >
          {busy ? "Opening…" : "Enter"}
        </button>
      </form>
    </main>
  );
}
