import { useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, type RemoteParticipant, type RemoteTrack } from 'livekit-client';
import { Mic, MicOff, PhoneOff, Volume2, VolumeX, Minimize2 } from 'lucide-react';

interface VoiceCallRoomProps {
  token: string;
  serverUrl: string;
  partnerName: string;
  onEndCall: () => void;
  isMinimized: boolean;
  onToggleMinimize: () => void;
}

export function VoiceCallRoom({
  token,
  serverUrl,
  partnerName,
  onEndCall,
  isMinimized,
  onToggleMinimize,
}: VoiceCallRoomProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [remoteParticipant, setRemoteParticipant] = useState<RemoteParticipant | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setCallDuration((d) => d + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const lkRoom = new Room({
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: {
        autoGainControl: true,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });

    async function connect() {
      try {
        await lkRoom.connect(serverUrl, token);
        setRoom(lkRoom);
        await lkRoom.localParticipant.setMicrophoneEnabled(true);

        lkRoom.on(RoomEvent.TrackSubscribed, (track: RemoteTrack, _, participant: RemoteParticipant) => {
          setRemoteParticipant(participant);
          if (track.kind === 'audio' && remoteAudioRef.current) {
            track.attach(remoteAudioRef.current);
          }
        });

        lkRoom.on(RoomEvent.ParticipantDisconnected, () => {
          onEndCall();
        });
      } catch (err) {
        console.error('Voice call error:', err);
      }
    }

    connect();

    return () => {
      lkRoom.disconnect();
    };
  }, [token, serverUrl]);

  async function toggleMic() {
    if (room) {
      const next = !isMuted;
      await room.localParticipant.setMicrophoneEnabled(!next);
      setIsMuted(next);
    }
  }

  function toggleSpeaker() {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !isSpeakerMuted;
      setIsSpeakerMuted(!isSpeakerMuted);
    }
  }

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay />

      {/* Minimized Floating Call Bar */}
      {isMinimized ? (
        <div className="fixed top-4 left-4 right-4 z-50 flex items-center justify-between rounded-2xl bg-rose-950/90 border border-rose-500/30 px-4 py-3 backdrop-blur-md shadow-xl text-rose-100">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <div>
              <p className="text-xs font-semibold">{partnerName}</p>
              <p className="text-[10px] text-rose-300/80">{formatTime(callDuration)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMic}
              className={`p-2 rounded-full ${isMuted ? 'bg-red-500/80 text-white' : 'bg-white/10 text-rose-200'}`}
            >
              {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              onClick={onToggleMinimize}
              className="p-2 rounded-full bg-white/10 text-rose-200 hover:bg-white/20"
              title="Expand call"
            >
              <Minimize2 className="h-4 w-4 rotate-180" />
            </button>
            <button
              onClick={onEndCall}
              className="p-2 rounded-full bg-red-600 text-white hover:bg-red-700"
              title="End call"
            >
              <PhoneOff className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Fullscreen Voice Call Screen */
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white">
          <div className="flex items-center justify-between p-4 z-10">
            <button
              onClick={onToggleMinimize}
              className="rounded-full bg-white/10 p-2 text-rose-200 hover:bg-white/20 transition"
              title="Minimize to chat"
            >
              <Minimize2 className="h-5 w-5" />
            </button>
            <span className="text-xs uppercase tracking-widest text-rose-300/60 font-semibold">Private Voice Line</span>
            <div className="w-9" />
          </div>

          {/* Voice Aura & Avatar */}
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="relative flex items-center justify-center">
              <div className="absolute h-48 w-48 rounded-full bg-rose-500/20 animate-ping" />
              <div className="absolute h-36 w-36 rounded-full bg-pink-500/30 animate-pulse" />
              <div className="relative h-28 w-28 rounded-full bg-linear-to-tr from-rose-500 to-pink-400 flex items-center justify-center text-5xl shadow-2xl border-4 border-rose-300/40">
                {partnerName === 'Sidrah' ? '🌸' : '✨'}
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-bold tracking-tight text-rose-100">{partnerName}</h2>
            <div className="mt-2 flex items-center gap-2 rounded-full bg-rose-500/20 px-4 py-1 border border-rose-400/30">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-medium text-rose-200">
                {remoteParticipant ? formatTime(callDuration) : 'Connecting audio line…'}
              </span>
            </div>
            <p className="mt-3 text-xs text-rose-300/60">Crystal-clear private audio line ♡</p>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-around bg-slate-900/90 py-6 px-8 backdrop-blur-md border-t border-white/5">
            <button
              onClick={toggleMic}
              className={`rounded-full p-4 transition ${isMuted ? 'bg-red-500/80 text-white' : 'bg-white/10 text-white'}`}
            >
              {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            </button>

            <button
              onClick={onEndCall}
              className="rounded-full bg-red-600 p-5 text-white shadow-lg shadow-red-600/40 active:scale-95 transition"
            >
              <PhoneOff className="h-7 w-7" />
            </button>

            <button
              onClick={toggleSpeaker}
              className={`rounded-full p-4 transition ${isSpeakerMuted ? 'bg-red-500/80 text-white' : 'bg-white/10 text-white'}`}
            >
              {isSpeakerMuted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
