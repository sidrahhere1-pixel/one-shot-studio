import { useEffect, useRef, useState } from 'react';
import {
  Room,
  RoomEvent,
  VideoPresets,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
} from 'livekit-client';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { type FilterType, type FilterSettings } from '@/lib/filters/engine';

interface CallRoomProps {
  token: string;
  serverUrl: string;
  initialStream?: MediaStream | null;
  initialSettings?: FilterSettings;
  partnerName: string;
  callType?: 'video' | 'voice';
  onEndCall: () => void;
}

export function CallRoom({
  token,
  serverUrl,
  initialStream,
  initialSettings,
  partnerName,
  callType = 'video',
  onEndCall,
}: CallRoomProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [remoteParticipant, setRemoteParticipant] = useState<RemoteParticipant | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(callType === 'voice');
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [showFilterPicker, setShowFilterPicker] = useState(false);
  const [filterSettings, setFilterSettings] = useState<FilterSettings>(
    initialSettings || { filter: 'doll_glam', intensity: 80, brightness: 55 }
  );

  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  // Live call timer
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
      videoCaptureDefaults: {
        resolution: VideoPresets.h720.resolution,
      },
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

        // Always publish audio
        await lkRoom.localParticipant.setMicrophoneEnabled(true);

        // Publish video only if it's a video call
        if (callType === 'video') {
          if (initialStream) {
            const videoTrack = initialStream.getVideoTracks()[0];
            if (videoTrack) {
              await lkRoom.localParticipant.publishTrack(videoTrack, { name: 'camera' });
            }
          } else {
            await lkRoom.localParticipant.setCameraEnabled(true);
          }

          if (localVideoRef.current && initialStream) {
            localVideoRef.current.srcObject = initialStream;
          }
        }

        // Subscriptions for incoming tracks
        lkRoom.on(RoomEvent.TrackSubscribed, (track: RemoteTrack, pub: RemoteTrackPublication, participant: RemoteParticipant) => {
          setRemoteParticipant(participant);
          if (track.kind === 'video' && remoteVideoRef.current) {
            track.attach(remoteVideoRef.current);
          }
          if (track.kind === 'audio' && remoteAudioRef.current) {
            track.attach(remoteAudioRef.current);
          }
        });

        lkRoom.on(RoomEvent.ParticipantDisconnected, () => {
          onEndCall();
        });
      } catch (err) {
        console.error('Call connection error:', err);
      }
    }

    connect();

    return () => {
      lkRoom.disconnect();
    };
  }, [token, serverUrl, callType]);

  async function toggleMic() {
    if (room) {
      const next = !isMuted;
      await room.localParticipant.setMicrophoneEnabled(!next);
      setIsMuted(next);
    }
  }

  async function toggleVideo() {
    if (room) {
      const next = !isVideoOff;
      await room.localParticipant.setCameraEnabled(!next);
      setIsVideoOff(next);
    }
  }

  function toggleSpeaker() {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !isSpeakerMuted;
      setIsSpeakerMuted(!isSpeakerMuted);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white font-sans">
      <audio ref={remoteAudioRef} autoPlay />

      {/* Call Content Area */}
      {callType === 'voice' ? (
        /* Voice Call Interface */
        <div className="relative flex-1 flex flex-col items-center justify-center bg-gradient-to-b from-rose-950 via-slate-950 to-black p-6 text-center">
          <div className="relative flex items-center justify-center">
            {/* Pulsing Aura Rings */}
            <div className="absolute h-44 w-44 rounded-full bg-rose-500/20 animate-ping" />
            <div className="absolute h-36 w-36 rounded-full bg-pink-500/30 animate-pulse" />
            <div className="relative h-28 w-28 rounded-full bg-linear-to-tr from-rose-500 to-pink-400 flex items-center justify-center text-5xl shadow-2xl border-4 border-rose-300/40">
              {partnerName === 'Sidrah' ? '🌸' : '✨'}
            </div>
          </div>

          <h2 className="mt-8 text-2xl font-bold tracking-tight text-rose-100">{partnerName}</h2>
          <div className="mt-2 flex items-center gap-2 rounded-full bg-rose-500/20 px-4 py-1 border border-rose-400/30">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm font-medium text-rose-200">
              {remoteParticipant ? formatTime(callDuration) : 'Connecting voice line…'}
            </span>
          </div>
          <p className="mt-3 text-xs text-rose-300/60">Crystal-clear private audio line ♡</p>
        </div>
      ) : (
        /* Video Call Interface */
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />

          {!remoteParticipant && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-center p-6">
              <div className="h-24 w-24 rounded-full bg-rose-500/20 border-2 border-rose-400 flex items-center justify-center text-4xl animate-pulse">
                🌸
              </div>
              <h3 className="mt-4 text-xl font-bold text-rose-300">Connecting with {partnerName}…</h3>
              <p className="mt-1 text-sm text-slate-400">Making the line crystal clear ♡</p>
            </div>
          )}

          {/* Top Call Info */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
            <div className="rounded-full bg-black/40 px-4 py-1.5 backdrop-blur-md flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs font-semibold">{partnerName}</span>
              <span className="text-xs text-rose-200">· {formatTime(callDuration)}</span>
            </div>

            <button
              onClick={() => setShowFilterPicker(!showFilterPicker)}
              className="rounded-full bg-rose-500/80 p-2.5 backdrop-blur-md text-white hover:bg-rose-600 transition"
              title="Filters"
            >
              <Sparkles className="h-5 w-5" />
            </button>
          </div>

          {/* Floating Self Camera */}
          {!isVideoOff && (
            <div className="absolute bottom-24 right-4 z-20 h-44 w-32 overflow-hidden rounded-2xl border-2 border-white/20 shadow-2xl bg-black">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover -scale-x-100"
              />
              <div className="absolute bottom-1 left-2 text-[10px] text-white/80 font-medium">You</div>
            </div>
          )}
        </div>
      )}

      {/* In-Call Filter Switcher */}
      {callType === 'video' && showFilterPicker && (
        <div className="bg-black/90 p-3 border-t border-white/10 flex gap-2 overflow-x-auto scrollbar-none z-30">
          {(['doll_glam', 'beauty', 'glow', 'hearts', 'bunny', 'cat', 'vintage', 'none'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilterSettings((prev) => ({ ...prev, filter: f }));
                setShowFilterPicker(false);
              }}
              className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium capitalize text-rose-200 hover:bg-rose-500/30 whitespace-nowrap"
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Controls */}
      <div className="flex items-center justify-around bg-slate-900/90 py-5 px-6 backdrop-blur-md border-t border-white/5 z-20">
        <button
          onClick={toggleMic}
          className={`rounded-full p-4 transition ${isMuted ? 'bg-red-500/80 text-white' : 'bg-white/10 text-white'}`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
        </button>

        <button
          onClick={onEndCall}
          className="rounded-full bg-red-600 p-5 text-white shadow-lg shadow-red-600/40 active:scale-95 transition"
          title="End Call"
        >
          <PhoneOff className="h-7 w-7" />
        </button>

        {callType === 'video' ? (
          <button
            onClick={toggleVideo}
            className={`rounded-full p-4 transition ${isVideoOff ? 'bg-red-500/80 text-white' : 'bg-white/10 text-white'}`}
            title={isVideoOff ? 'Camera On' : 'Camera Off'}
          >
            {isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
          </button>
        ) : (
          <button
            onClick={toggleSpeaker}
            className={`rounded-full p-4 transition ${isSpeakerMuted ? 'bg-red-500/80 text-white' : 'bg-white/10 text-white'}`}
            title={isSpeakerMuted ? 'Unmute Speaker' : 'Mute Speaker'}
          >
            {isSpeakerMuted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
          </button>
        )}
      </div>
    </div>
  );
          }
      
