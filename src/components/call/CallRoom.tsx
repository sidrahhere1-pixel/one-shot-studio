import { useEffect, useRef, useState } from 'react';
import {
  Room,
  RoomEvent,
  VideoPresets,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
} from 'livekit-client';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Sparkles, SwitchCamera } from 'lucide-react';
import { VideoFilterProcessor, type FilterType, type FilterSettings } from '@/lib/filters/engine';

interface CallRoomProps {
  token: string;
  serverUrl: string;
  initialStream?: MediaStream | null;
  initialSettings?: FilterSettings;
  partnerName: string;
  onEndCall: () => void;
}

export function CallRoom({
  token,
  serverUrl,
  initialStream,
  initialSettings,
  partnerName,
  onEndCall,
}: CallRoomProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [remoteParticipant, setRemoteParticipant] = useState<RemoteParticipant | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [showFilterPicker, setShowFilterPicker] = useState(false);
  const [filterSettings, setFilterSettings] = useState<FilterSettings>(
    initialSettings || { filter: 'beauty', intensity: 70, brightness: 55 }
  );

  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  // Timer
  useEffect(() => {
    const timer = setInterval(() => setCallDuration((d) => d + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Format mm:ss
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

        // Publish audio
        await lkRoom.localParticipant.setMicrophoneEnabled(true);

        // Publish video (filtered track if available)
        if (initialStream) {
          const videoTrack = initialStream.getVideoTracks()[0];
          if (videoTrack) {
            await lkRoom.localParticipant.publishTrack(videoTrack, { name: 'camera' });
          }
        } else {
          await lkRoom.localParticipant.setCameraEnabled(true);
        }

        // Attach local preview
        if (localVideoRef.current && initialStream) {
          localVideoRef.current.srcObject = initialStream;
        }

        // Listen for remote partner tracks
        lkRoom.on(RoomEvent.TrackSubscribed, (track: RemoteTrack, pub: RemoteTrackPublication, participant: RemoteParticipant) => {
          setRemoteParticipant(participant);
          if (track.kind === 'video' && remoteVideoRef.current) {
            track.attach(remoteVideoRef.current);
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
  }, [token, serverUrl]);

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

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white">
      {/* Remote Video (Full Screen) */}
      <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />

        {/* If remote participant is not yet streaming */}
        {!remoteParticipant && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-center p-6">
            <div className="h-24 w-24 rounded-full bg-rose-500/20 border-2 border-rose-400 flex items-center justify-center text-4xl animate-pulse">
              🌸
            </div>
            <h3 className="mt-4 text-xl font-bold text-rose-300">Connecting with {partnerName}…</h3>
            <p className="mt-1 text-sm text-slate-400">Making the line crystal clear ♡</p>
          </div>
        )}

        {/* Top Header Information */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
          <div className="rounded-full bg-black/40 px-4 py-1.5 backdrop-blur-md flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-semibold">{partnerName}</span>
            <span className="text-xs text-rose-200">· {formatTime(callDuration)}</span>
          </div>

          <button
            onClick={() => setShowFilterPicker(!showFilterPicker)}
            className="rounded-full bg-rose-500/80 p-2.5 backdrop-blur-md text-white hover:bg-rose-600 transition"
          >
            <Sparkles className="h-5 w-5" />
          </button>
        </div>

        {/* Movable / Floating Self Picture-in-Picture */}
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
      </div>

      {/* Floating Filter Picker During Call */}
      {showFilterPicker && (
        <div className="bg-black/90 p-3 border-t border-white/10 flex gap-2 overflow-x-auto scrollbar-none z-30">
          {(['beauty', 'glow', 'hearts', 'bunny', 'cat', 'vintage', 'none'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilterSettings((prev) => ({ ...prev, filter: f }));
                setShowFilterPicker(false);
              }}
              className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium capitalize text-rose-200 hover:bg-rose-500/30 whitespace-nowrap"
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Call Controls */}
      <div className="flex items-center justify-around bg-slate-900/90 py-5 px-6 backdrop-blur-md border-t border-white/5 z-20">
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
          onClick={toggleVideo}
          className={`rounded-full p-4 transition ${isVideoOff ? 'bg-red-500/80 text-white' : 'bg-white/10 text-white'}`}
        >
          {isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
        </button>
      </div>
    </div>
  );
      }
        
