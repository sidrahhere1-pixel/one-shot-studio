import { useEffect } from "react";
import { Phone, PhoneOff } from "lucide-react";

interface IncomingCallProps {
  partnerName: string;
  partnerEmoji: string;
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

/** Soft two-note ring plus vibration while the screen is open. Browsers may keep it silent until the page is tapped. */
function useRingtone() {
  useEffect(() => {
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioContext();
    } catch {
      ctx = null;
    }
    const ring = () => {
      navigator.vibrate?.([300, 150, 300]);
      if (!ctx || ctx.state !== "running") return;
      [660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + i * 0.28;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.15, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.28);
      });
    };
    ring();
    const t = setInterval(ring, 2200);
    return () => {
      clearInterval(t);
      navigator.vibrate?.(0);
      void ctx?.close();
    };
  }, []);
}

export function IncomingCall({ partnerName, partnerEmoji, busy, onAccept, onDecline }: IncomingCallProps) {
  useRingtone();
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-dusk px-6 py-16 text-center">
      <p className="text-xs font-medium tracking-[0.25em] text-muted-foreground uppercase">Incoming call</p>
      <div className="flex flex-col items-center">
        <div className="relative grid size-56 place-items-center">
          <span className="absolute size-32 animate-aura rounded-full bg-primary/40" />
          <span className="absolute size-32 animate-aura rounded-full bg-primary/30 [animation-delay:1.2s]" />
          <div className="relative grid size-32 place-items-center rounded-full bg-rose-glow text-6xl shadow-glow">
            {partnerEmoji}
          </div>
        </div>
        <h2 className="mt-4 font-display text-4xl font-semibold">{partnerName}</h2>
        <p className="mt-2 text-muted-foreground">is calling you ♡</p>
      </div>
      <div className="flex w-full max-w-xs items-start justify-between">
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={onDecline}
            disabled={busy}
            aria-label="Decline"
            className="grid size-18 place-items-center rounded-full bg-destructive text-destructive-foreground transition active:scale-95 disabled:opacity-60"
          >
            <PhoneOff className="size-7" />
          </button>
          <span className="text-xs text-muted-foreground">Decline</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={onAccept}
            disabled={busy}
            aria-label="Accept"
            className="grid size-18 place-items-center rounded-full bg-success text-background shadow-glow transition active:scale-95 disabled:opacity-60"
          >
            <Phone className="size-7" />
          </button>
          <span className="text-xs text-muted-foreground">{busy ? "Connecting…" : "Accept"}</span>
        </div>
      </div>
    </div>
  );
}
