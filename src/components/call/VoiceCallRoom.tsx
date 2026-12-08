import { useEffect, useRef, useState } from "react";
import { AudioPresets, Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import { ChevronDown, Maximize2, Mic, MicOff, PhoneOff, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

export type CallEndReason = "hangup" | "partner_left" | "no_answer" | "failed";
const RING_TIMEOUT_MS = 45_000;

interface VoiceCallRoomProps {
  token: string;
  serverUrl: string;
  partnerName: string;
  partnerEmoji: string;
  minimized: boolean;
  onToggleMinimize: () => void;
  onEnd: (reason: CallEndReason, seconds: number) => void;
}

export function formatDuration(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function VoiceCallRoom(props: VoiceCallRoomProps) {
  const { token, serverUrl, partnerName, partnerEmoji, minimized, onToggleMinimize } = props;
  const roomRef = useRef<Room | null>(null);
  const audioHost = useRef<HTMLDivElement>(null);
  const onEndRef = useRef(props.onEnd);
  onEndRef.current = props.onEnd;
  const secondsRef = useRef(0);

  const [partnerHere, setPartnerHere] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [soundOff, setSoundOff] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [partnerSpeaking, setPartnerSpeaking] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let closed = false;
    const room = new Room({
      // Voice only: clear mono speech, with echo and background noise removed on each phone.
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      publishDefaults: { audioPreset: AudioPresets.music, dtx: true, red: true },
      disconnectOnPageLeave: true,
    });
    roomRef.current = room;
    const end = (reason: CallEndReason) => {
      if (closed) return;
      closed = true;
      void room.disconnect();
      onEndRef.current(reason, secondsRef.current);
    };

    room
      .on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        if (track.kind !== Track.Kind.Audio) return;
        const el = track.attach();
        audioHost.current?.appendChild(el);
      })
      .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
        track.detach().forEach((el) => el.remove());
      })
      .on(RoomEvent.ParticipantConnected, () => setPartnerHere(true))
      .on(RoomEvent.ParticipantDisconnected, () => end("partner_left"))
      .on(RoomEvent.Reconnecting, () => setReconnecting(true))
      .on(RoomEvent.Reconnected, () => setReconnecting(false))
      .on(RoomEvent.Disconnected, () => end("failed"))
      .on(RoomEvent.AudioPlaybackStatusChanged, () => setNeedsTap(!room.canPlaybackAudio))
      .on(RoomEvent.ActiveSpeakersChanged, (speakers) =>
        setPartnerSpeaking(speakers.some((p) => p.identity !== room.localParticipant.identity)),
      );

    (async () => {
      try {
        await room.connect(serverUrl, token);
        if (closed) return;
        if (room.remoteParticipants.size > 0) setPartnerHere(true);
        void room.startAudio().catch(() => setNeedsTap(true));
        try {
          await room.localParticipant.setMicrophoneEnabled(true);
        } catch (err) {
          console.error("Microphone unavailable", err);
          setMicBlocked(true);
        }
      } catch (err) {
        console.error("Voice call failed to connect", err);
        end("failed");
      }
    })();

    return () => {
      closed = true;
      void room.disconnect();
      roomRef.current = null;
    };
  }, [token, serverUrl]);

  // Timer runs once you're both on the line; give up ringing after a while.
  useEffect(() => {
    if (partnerHere) {
      const t = setInterval(() => setSeconds((s) => (secondsRef.current = s + 1)), 1000);
      return () => clearInterval(t);
    }
    const t = setTimeout(() => {
      void roomRef.current?.disconnect();
      onEndRef.current("no_answer", 0);
    }, RING_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [partnerHere]);

  async function toggleMic() {
    const room = roomRef.current;
    if (!room) return;
    try {
      await room.localParticipant.setMicrophoneEnabled(muted);
      setMuted(!muted);
      setMicBlocked(false);
    } catch {
      setMicBlocked(true);
    }
  }

  function toggleSound() {
    const next = !soundOff;
    roomRef.current?.remoteParticipants.forEach((p) => p.setVolume(next ? 0 : 1));
    setSoundOff(next);
  }

  function hangUp() {
    void roomRef.current?.disconnect();
    onEndRef.current("hangup", secondsRef.current);
  }

  const status = micBlocked
    ? "Allow the microphone to be heard"
    : reconnecting
      ? "Reconnecting…"
      : partnerHere
        ? formatDuration(seconds)
        : `Ringing ${partnerName}…`;

  const roundBtn = "grid place-items-center rounded-full transition active:scale-95";

  return (
    <>
      <div ref={audioHost} className="hidden" />

      {minimized ? (
        <div className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-full border border-border bg-card/95 py-2 pr-2 pl-4 shadow-glow backdrop-blur-md">
          <span className={cn("size-2.5 shrink-0 rounded-full", partnerHere ? "bg-success" : "animate-pulse bg-accent")} />
          <button onClick={onToggleMinimize} className="min-w-0 flex-1 text-left">
            <p className="truncate text-sm font-semibold">{partnerName}</p>
            <p className="truncate text-xs text-muted-foreground">{status}</p>
          </button>
          <button
            onClick={toggleMic}
            aria-label={muted ? "Unmute" : "Mute"}
            className={cn(roundBtn, "size-9 shrink-0", muted ? "bg-foreground text-background" : "bg-secondary")}
          >
            {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          </button>
          <button onClick={onToggleMinimize} aria-label="Open call" className={cn(roundBtn, "size-9 shrink-0 bg-secondary")}>
            <Maximize2 className="size-4" />
          </button>
          <button
            onClick={hangUp}
            aria-label="End call"
            className={cn(roundBtn, "size-9 shrink-0 bg-destructive text-destructive-foreground")}
          >
            <PhoneOff className="size-4" />
          </button>
        </div>
      ) : (
        <div className="fixed inset-0 z-50 flex flex-col bg-dusk">
          <div className="flex items-center justify-between p-4">
            <button onClick={onToggleMinimize} aria-label="Back to chat" className={cn(roundBtn, "size-10 bg-secondary/70")}>
              <ChevronDown className="size-5" />
            </button>
            <span className="text-xs font-medium tracking-[0.25em] text-muted-foreground uppercase">Private line</span>
            <div className="size-10" />
          </div>

          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="relative grid size-56 place-items-center">
              {(partnerSpeaking || !partnerHere) && (
                <>
                  <span className="absolute size-32 animate-aura rounded-full bg-primary/40" />
                  <span className="absolute size-32 animate-aura rounded-full bg-primary/30 [animation-delay:1.2s]" />
                </>
              )}
              <div className="relative grid size-32 place-items-center rounded-full bg-rose-glow text-6xl shadow-glow">
                {partnerEmoji}
              </div>
            </div>
            <h2 className="mt-4 font-display text-4xl font-semibold">{partnerName}</h2>
            <p className="mt-2 text-base text-muted-foreground tabular-nums">{status}</p>
            {needsTap && (
              <button
                onClick={() => void roomRef.current?.startAudio().then(() => setNeedsTap(false))}
                className="mt-5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground"
              >
                Tap to hear {partnerName}
              </button>
            )}
          </div>

          <div className="flex items-end justify-center gap-8 px-8 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
            <CallControl label={muted ? "Unmute" : "Mute"} active={muted} onClick={toggleMic}>
              {muted ? <MicOff className="size-6" /> : <Mic className="size-6" />}
            </CallControl>
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={hangUp}
                aria-label="End call"
                className={cn(roundBtn, "size-20 bg-destructive text-destructive-foreground shadow-glow")}
              >
                <PhoneOff className="size-8" />
              </button>
              <span className="text-xs text-muted-foreground">End</span>
            </div>
            <CallControl label={soundOff ? "Sound off" : "Sound on"} active={soundOff} onClick={toggleSound}>
              {soundOff ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}
            </CallControl>
          </div>
        </div>
      )}
    </>
  );
}

function CallControl(props: { label: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={props.onClick}
        aria-pressed={props.active}
        className={cn(
          "grid size-16 place-items-center rounded-full transition active:scale-95",
          props.active ? "bg-foreground text-background" : "bg-secondary text-secondary-foreground",
        )}
      >
        {props.children}
      </button>
      <span className="text-xs text-muted-foreground">{props.label}</span>
    </div>
  );
}
