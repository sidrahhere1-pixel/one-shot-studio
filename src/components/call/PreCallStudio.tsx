import { useEffect, useRef, useState } from 'react';
import { VideoFilterProcessor, type FilterType, type FilterSettings } from '@/lib/filters/engine';
import { Sparkles, Camera, Sliders, Sun, Heart, X, Video } from 'lucide-react';

interface PreCallStudioProps {
  onStartCall: (processedStream: MediaStream, initialSettings: FilterSettings) => void;
  onCancel: () => void;
  partnerName: string;
}

const FILTERS: Array<{ id: FilterType; label: string; icon: string }> = [
  { id: 'beauty', label: 'Beauty Smooth', icon: '✨' },
  { id: 'glow', label: 'Soft Glow', icon: '🌸' },
  { id: 'hearts', label: 'Floating Hearts', icon: '💖' },
  { id: 'bunny', label: 'Bunny Ears', icon: '🐰' },
  { id: 'cat', label: 'Cute Kitty', icon: '🐱' },
  { id: 'vintage', label: 'Warm Glow', icon: '🌅' },
  { id: 'bw', label: 'Classic B&W', icon: '🎞️' },
  { id: 'none', label: 'Natural', icon: '🌿' },
];

export function PreCallStudio({ onStartCall, onCancel, partnerName }: PreCallStudioProps) {
  const rawVideoRef = useRef<HTMLVideoElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const processorRef = useRef<VideoFilterProcessor | null>(null);
  const processedStreamRef = useRef<MediaStream | null>(null);

  const [activeFilter, setActiveFilter] = useState<FilterType>('beauty');
  const [intensity, setIntensity] = useState(70);
  const [brightness, setBrightness] = useState(55);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [showSliders, setShowSliders] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let animId: number;

    async function initCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true,
        });

        if (rawVideoRef.current) {
          rawVideoRef.current.srcObject = stream;
          await rawVideoRef.current.play();

          const proc = new VideoFilterProcessor();
          processorRef.current = proc;
          proc.setSettings({ filter: activeFilter, intensity, brightness });

          const filteredStream = proc.start(rawVideoRef.current);
          processedStreamRef.current = filteredStream;

          // Render filtered stream to preview canvas
          const previewVideo = document.createElement('video');
          previewVideo.srcObject = filteredStream;
          previewVideo.muted = true;
          await previewVideo.play();

          const ctx = previewCanvasRef.current?.getContext('2d');
          const render = () => {
            if (previewCanvasRef.current && ctx && previewVideo.videoWidth > 0) {
              previewCanvasRef.current.width = previewVideo.videoWidth;
              previewCanvasRef.current.height = previewVideo.videoHeight;
              ctx.drawImage(previewVideo, 0, 0);
            }
            animId = requestAnimationFrame(render);
          };
          animId = requestAnimationFrame(render);
        }
      } catch (err) {
        console.error('Camera access error:', err);
      }
    }

    initCamera();

    return () => {
      cancelAnimationFrame(animId);
      processorRef.current?.stop();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facingMode]);

  useEffect(() => {
    processorRef.current?.setSettings({
      filter: activeFilter,
      intensity,
      brightness,
    });
  }, [activeFilter, intensity, brightness]);

  function flipCamera() {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  }

  function handleCall() {
    if (processedStreamRef.current) {
      onStartCall(processedStreamRef.current, {
        filter: activeFilter,
        intensity,
        brightness,
      });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      {/* Hidden raw camera element */}
      <video ref={rawVideoRef} playsInline muted className="hidden" />

      {/* Fullscreen Filtered Preview */}
      <div className="relative flex-1 overflow-hidden flex items-center justify-center">
        <canvas
          ref={previewCanvasRef}
          className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
        />

        {/* Top Controls */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
          <button
            onClick={onCancel}
            className="rounded-full bg-black/40 p-3 backdrop-blur-md text-white/90 hover:bg-black/60"
          >
            <X className="h-6 w-6" />
          </button>

          <span className="rounded-full bg-rose-500/80 px-4 py-1.5 text-xs font-semibold tracking-wide backdrop-blur-md">
            BEAUTY STUDIO ♡
          </span>

          <div className="flex gap-2">
            <button
              onClick={() => setShowSliders(!showSliders)}
              className={`rounded-full p-3 backdrop-blur-md ${showSliders ? 'bg-rose-500 text-white' : 'bg-black/40 text-white/90'}`}
            >
              <Sliders className="h-6 w-6" />
            </button>
            <button
              onClick={flipCamera}
              className="rounded-full bg-black/40 p-3 backdrop-blur-md text-white/90 hover:bg-black/60"
            >
              <Camera className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Adjustment Sliders Drawer */}
        {showSliders && (
          <div className="absolute top-20 right-4 z-20 w-64 rounded-3xl bg-black/70 p-4 backdrop-blur-lg border border-white/10 space-y-4">
            <div>
              <div className="flex justify-between text-xs text-rose-200 mb-1">
                <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> Filter Intensity</span>
                <span>{intensity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-rose-200 mb-1">
                <span className="flex items-center gap-1"><Sun className="h-3 w-3" /> Brightness</span>
                <span>{brightness}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Filter Carousel and Call Initiation */}
      <div className="bg-linear-to-t from-black via-black/80 to-transparent pb-8 pt-4 px-4 space-y-4">
        {/* Horizontal Filter Swiper */}
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none px-2">
          {FILTERS.map((f) => {
            const isSelected = activeFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id)}
                className={`flex flex-col items-center gap-1.5 shrink-0 transition-transform ${isSelected ? 'scale-105' : 'opacity-70'}`}
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl transition-all shadow-md ${
                    isSelected
                      ? 'border-2 border-rose-400 bg-rose-500/30 shadow-rose-500/40 ring-4 ring-rose-400/20'
                      : 'border border-white/20 bg-white/10'
                  }`}
                >
                  {f.icon}
                </div>
                <span className={`text-[11px] font-medium ${isSelected ? 'text-rose-300 font-semibold' : 'text-white/70'}`}>
                  {f.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Start Call Button */}
        <button
          onClick={handleCall}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-rose-500 to-pink-500 py-4 font-semibold text-white shadow-lg shadow-rose-500/30 active:scale-[0.98] transition"
        >
          <Video className="h-5 w-5" />
          <span>Call {partnerName} ♡</span>
        </button>
      </div>
    </div>
  );
  }
    
