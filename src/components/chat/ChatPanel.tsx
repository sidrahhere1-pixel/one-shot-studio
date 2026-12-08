import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarHeart, Coins, Flame, MessageCircleQuestion, Phone, PhoneMissed, Send, Sparkles } from "lucide-react";
import { askCompanion } from "@/lib/companion.functions";
import { HELPER_NAME, type CompanionMode } from "@/lib/companion";
import type { Message } from "@/hooks/use-messages";
import { cn } from "@/lib/utils";

interface ChatPanelProps {
  messages: Message[];
  loading: boolean;
  userId: string;
  onSend: (body: string) => Promise<unknown>;
}

const QUICK: { mode: Exclude<CompanionMode, "ask">; label: string; icon: typeof Coins }[] = [
  { mode: "truth", label: "Truth", icon: MessageCircleQuestion },
  { mode: "dare", label: "Dare", icon: Flame },
  { mode: "date", label: "Date idea", icon: CalendarHeart },
  { mode: "toss", label: "Toss a coin", icon: Coins },
];

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function ChatPanel({ messages, loading, userId, onSend }: ChatPanelProps) {
  const [text, setText] = useState("");
  const [askMode, setAskMode] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const ask = useServerFn(askCompanion);
  const helper = useMutation({
    mutationFn: (input: { mode: CompanionMode; question?: string }) => ask({ data: input }),
    onSuccess: (res) => {
      if (!res.ok) toast.error(res.error);
    },
    onError: () => toast.error(`${HELPER_NAME} couldn't answer, try again`),
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, helper.isPending]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    try {
      await onSend(body);
      if (askMode) helper.mutate({ mode: "ask", question: body });
    } catch {
      setText(body);
      toast.error("Message didn't send, try again");
    }
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-border bg-surface">
      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
        {loading && <p className="py-8 text-center text-sm text-muted-foreground">Opening your chat…</p>}
        {!loading && messages.length === 0 && (
          <div className="px-6 py-10 text-center">
            <p className="font-display text-xl">Nothing here yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Say something, or tap a button below and {HELPER_NAME} will pick for you.
            </p>
          </div>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} message={m} mine={m.sender_id === userId} />
        ))}
        {helper.isPending && (
          <div className="flex items-center gap-2 px-2 text-sm text-muted-foreground">
            <Sparkles className="size-4 animate-pulse text-accent" /> {HELPER_NAME} is thinking…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-border bg-card/60 p-2">
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {QUICK.map(({ mode, label, icon: Icon }) => (
            <button
              key={mode}
              type="button"
              disabled={helper.isPending}
              onClick={() => helper.mutate({ mode })}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:opacity-50"
            >
              <Icon className="size-3.5 text-accent" /> {label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAskMode((v) => !v)}
            aria-pressed={askMode}
            aria-label={`Ask ${HELPER_NAME}`}
            title={`Ask ${HELPER_NAME}`}
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-full transition",
              askMode ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground",
            )}
          >
            <Sparkles className="size-5" />
          </button>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={askMode ? 500 : 4000}
            placeholder={askMode ? `Ask ${HELPER_NAME} anything…` : "Message…"}
            aria-label="Message"
            className="h-11 min-w-0 flex-1 rounded-full border border-input bg-background px-4 text-base outline-hidden placeholder:text-muted-foreground focus:border-ring"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-rose-glow text-primary-foreground transition active:scale-95 disabled:opacity-40"
          >
            <Send className="size-5" />
          </button>
        </form>
      </div>
    </section>
  );
}

function Bubble({ message: m, mine }: { message: Message; mine: boolean }) {
  if (m.kind === "call" || m.kind === "call_declined" || m.kind === "call_ended") {
    const who = mine ? "You" : m.sender_name;
    const label =
      m.kind === "call" ? `${who} called` : m.kind === "call_declined" ? `${who} couldn't pick up` : `Call · ${m.body}`;
    const Icon = m.kind === "call_declined" ? PhoneMissed : Phone;
    return (
      <div className="flex justify-center py-1">
        <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          <Icon className="size-3" /> {label} · {timeOf(m.created_at)}
        </span>
      </div>
    );
  }
  if (m.kind === "ai") {
    const [title, ...rest] = m.body.split("\n");
    return (
      <div className="mr-8 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-accent uppercase">
          <Sparkles className="size-3.5" /> {HELPER_NAME} · {title}
        </p>
        <p className="mt-1.5 text-[15px] leading-relaxed whitespace-pre-wrap">{rest.join("\n")}</p>
      </div>
    );
  }
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] rounded-3xl px-4 py-2.5",
          mine ? "rounded-br-md bg-rose-glow text-primary-foreground" : "rounded-bl-md bg-card",
        )}
      >
        <p className="text-[15px] leading-snug break-words whitespace-pre-wrap">{m.body}</p>
        <p className={cn("mt-0.5 text-right text-[10px]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
          {timeOf(m.created_at)}
        </p>
      </div>
    </div>
  );
}
