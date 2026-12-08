import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Heart, LogOut, Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useMessages } from "@/hooks/use-messages";
import { getCallToken } from "@/lib/livekit.functions";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { IncomingCall } from "@/components/call/IncomingCall";
import { formatDuration, VoiceCallRoom, type CallEndReason } from "@/components/call/VoiceCallRoom";

export const Route = createFileRoute("/home")({
  head: () => ({ meta: [{ title: "Home · Just Us" }, { name: "robots", content: "noindex" }] }),
  component: Home,
});

// How long an unanswered call keeps ringing on the other phone.
const RING_MS = 60_000;
const emojiFor = (who: string) => (who === "Sidrah" ? "🌸" : "✨");

function Home() {
  const navigate = useNavigate();
  const { session, loading, name } = useAuth();
  const userId = session?.user.id;
  const partnerName = name === "Priyanshu" ? "Sidrah" : "Priyanshu";
  const { messages, loading: chatLoading, send } = useMessages(userId, name);
  const tokenFn = useServerFn(getCallToken);

  const [call, setCall] = useState<{ token: string; url: string } | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // The "called" notice this call belongs to, so older notices never end it.
  const ringId = useRef<string | null>(null);

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/" });
  }, [loading, session, navigate]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(t);
  }, []);

  const lastCall = [...messages].reverse().find((m) => m.kind.startsWith("call"));
  const incoming =
    !call &&
    lastCall?.kind === "call" &&
    lastCall.sender_id !== userId &&
    lastCall.id !== dismissed &&
    now - Date.parse(lastCall.created_at) < RING_MS
      ? lastCall
      : null;

  // The other side declined or hung up.
  useEffect(() => {
    if (!call || !lastCall || lastCall.sender_id === userId || lastCall.id === ringId.current) return;
    if (lastCall.kind === "call_declined") {
      toast(`${partnerName} can't talk right now`);
      setCall(null);
    } else if (lastCall.kind === "call_ended") {
      setCall(null);
    }
  }, [call, lastCall, userId, partnerName]);

  async function join(): Promise<boolean> {
    const res = await tokenFn();
    if ("token" in res && res.url) {
      setMinimized(false);
      setCall({ token: res.token, url: res.url });
      return true;
    }
    toast.error("error" in res ? res.error : "Could not connect the call");
    return false;
  }

  async function startCall() {
    if (call || connecting) return;
    setConnecting(true);
    try {
      const row = await send.mutateAsync({ kind: "call", body: "Voice call" });
      ringId.current = row.id;
      if (!(await join())) await send.mutateAsync({ kind: "call_ended", body: "Didn't connect" });
    } catch {
      toast.error("Could not start the call");
    } finally {
      setConnecting(false);
    }
  }

  async function acceptCall(id: string) {
    setConnecting(true);
    ringId.current = id;
    try {
      if (await join()) setDismissed(id);
    } catch {
      toast.error("Could not connect the call");
    } finally {
      setConnecting(false);
    }
  }

  function declineCall(id: string) {
    setDismissed(id);
    send.mutate({ kind: "call_declined", body: "Declined" });
  }

  function handleEnd(reason: CallEndReason, seconds: number) {
    setCall(null);
    if (reason === "hangup") send.mutate({ kind: "call_ended", body: seconds > 0 ? formatDuration(seconds) : "Cancelled" });
    else if (reason === "no_answer") {
      send.mutate({ kind: "call_ended", body: "No answer" });
      toast(`${partnerName} didn't pick up`);
    } else if (reason === "failed") toast.error("The call dropped");
    else toast("Call ended");
  }

  if (!session || !userId) return <main className="min-h-dvh bg-dusk" />;

  return (
    <main className="bg-dusk">
      <div className="mx-auto flex h-dvh max-w-md flex-col gap-3 px-3 pt-4 pb-3">
        <header className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Heart className="size-5 fill-primary text-primary" />
            <span className="font-display text-xl font-semibold">Just Us</span>
          </div>
          <button
            onClick={() => void supabase.auth.signOut()}
            aria-label="Sign out"
            className="grid size-10 place-items-center rounded-full bg-secondary/70 text-muted-foreground transition hover:text-foreground"
          >
            <LogOut className="size-4" />
          </button>
        </header>

        <section className="flex items-center gap-3 rounded-3xl border border-border bg-card/80 p-3 backdrop-blur-md">
          <div className="grid size-14 shrink-0 place-items-center rounded-full bg-rose-glow text-3xl">
            {emojiFor(partnerName)}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-2xl leading-tight font-semibold">{partnerName}</h1>
            <p className="truncate text-sm text-muted-foreground">
              {call ? "On the line with you" : `Hi ${name}, tap to call`}
            </p>
          </div>
          <button
            onClick={() => (call ? setMinimized(false) : void startCall())}
            disabled={connecting}
            className="flex shrink-0 items-center gap-2 rounded-full bg-rose-glow px-5 py-3.5 font-semibold text-primary-foreground shadow-glow transition active:scale-95 disabled:opacity-60"
          >
            <Phone className="size-5" />
            {call ? "Open" : connecting ? "Calling…" : "Call"}
          </button>
        </section>

        <ChatPanel
          messages={messages}
          loading={chatLoading}
          userId={userId}
          onSend={(body) => send.mutateAsync({ body })}
        />
      </div>

      {incoming && (
        <IncomingCall
          partnerName={partnerName}
          partnerEmoji={emojiFor(partnerName)}
          busy={connecting}
          onAccept={() => void acceptCall(incoming.id)}
          onDecline={() => declineCall(incoming.id)}
        />
      )}

      {call && (
        <VoiceCallRoom
          token={call.token}
          serverUrl={call.url}
          partnerName={partnerName}
          partnerEmoji={emojiFor(partnerName)}
          minimized={minimized}
          onToggleMinimize={() => setMinimized((v) => !v)}
          onEnd={handleEnd}
        />
      )}
    </main>
  );
}
