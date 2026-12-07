import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { getCallToken } from '@/lib/livekit.functions';
import { PreCallStudio } from '@/components/call/PreCallStudio';
import { CallRoom } from '@/components/call/CallRoom';
import { type FilterSettings } from '@/lib/filters/engine';
import { Video, Phone, Heart, Sparkles, LogOut } from 'lucide-react';

export const Route = createFileRoute('/home')({
  head: () => ({ meta: [{ title: 'Home · JUST US ♡' }, { name: 'robots', content: 'noindex' }] }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const { session, loading, name } = useAuth();
  const tokenFn = useServerFn(getCallToken);

  const [inStudio, setInStudio] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [callType, setCallType] = useState<'video' | 'voice'>('video');
  const [livekitData, setLivekitData] = useState<{ token: string; url: string } | null>(null);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [settings, setSettings] = useState<FilterSettings | undefined>(undefined);

  const partnerName = name === 'Priyanshu' ? 'Sidrah' : 'Priyanshu';

  useEffect(() => {
    if (!loading && !session) navigate({ to: '/' });
  }, [loading, session, navigate]);

  async function handleStartVideoCall(stream: MediaStream, initialSettings: FilterSettings) {
    setActiveStream(stream);
    setSettings(initialSettings);
    setInStudio(false);
    setCallType('video');

    const res = await tokenFn();
    if ('token' in res && res.url) {
      setLivekitData({ token: res.token, url: res.url });
      setInCall(true);
    } else {
      alert(res.error || 'Could not connect call');
    }
  }

  async function handleStartVoiceCall() {
    setCallType('voice');
    const res = await tokenFn();
    if ('token' in res && res.url) {
      setLivekitData({ token: res.token, url: res.url });
      setInCall(true);
    } else {
      alert(res.error || 'Could not connect voice call');
    }
  }

  function handleEndCall() {
    setInCall(false);
    setLivekitData(null);
    activeStream?.getTracks().forEach((t) => t.stop());
    setActiveStream(null);
  }

  if (!session) return null;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-between bg-gradient-to-b from-rose-50 via-pink-100 to-rose-200 px-6 py-10 font-sans">
      {/* Header */}
      <header className="flex w-full max-w-sm items-center justify-between">
        <div className="flex items-center gap-1.5 text-rose-500 font-bold tracking-tight text-xl">
          <Heart className="h-5 w-5 fill-rose-500" />
          <span>JUST US</span>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="rounded-full bg-white/60 p-2 text-rose-400 backdrop-blur-sm hover:text-rose-600 transition"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      {/* Couple Profile Card & Actions */}
      <div className="w-full max-w-sm space-y-4 my-auto">
        <div className="rounded-3xl bg-white/70 p-6 shadow-xl backdrop-blur-md border border-white/50 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-tr from-rose-400 to-pink-300 text-3xl shadow-md text-white">
            {name === 'Sidrah' ? '🌸' : '✨'}
          </div>
          <h2 className="mt-3 text-2xl font-bold text-rose-700">{name} & {partnerName}</h2>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Private Line Active</span>
          </div>
        </div>

        {/* Video Call Trigger */}
        <button
          onClick={() => setInStudio(true)}
          className="group relative w-full overflow-hidden rounded-3xl bg-linear-to-r from-rose-500 to-pink-500 p-5 text-white shadow-xl shadow-rose-500/25 transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-center gap-3 font-semibold text-lg">
            <Video className="h-6 w-6" />
            <span>Video Call {partnerName} ♡</span>
          </div>
          <p className="mt-1 text-center text-xs text-rose-100 flex items-center justify-center gap-1">
            <Sparkles className="h-3 w-3" /> Doll Glam & Beauty Studio
          </p>
        </button>

        {/* Voice Call Trigger */}
        <button
          onClick={handleStartVoiceCall}
          className="group relative w-full overflow-hidden rounded-3xl bg-white/80 p-4 text-rose-600 shadow-md backdrop-blur-md border border-white/60 transition active:scale-[0.98] hover:bg-white"
        >
          <div className="flex items-center justify-center gap-3 font-semibold text-base">
            <Phone className="h-5 w-5 text-rose-500" />
            <span>Voice Call {partnerName} ♡</span>
          </div>
          <p className="mt-0.5 text-center text-xs text-rose-400">
            Audio-only crystal clear line
          </p>
        </button>
      </div>

      {/* Footer */}
      <footer className="text-xs text-rose-400 font-medium">
        Private line strictly for {name} & {partnerName} ♡
      </footer>

      {/* Pre-Call Studio Overlay */}
      {inStudio && (
        <PreCallStudio
          partnerName={partnerName}
          onStartCall={handleStartVideoCall}
          onCancel={() => setInStudio(false)}
        />
      )}

      {/* Active Call Room (Video or Voice) */}
      {inCall && livekitData && (
        <CallRoom
          token={livekitData.token}
          serverUrl={livekitData.url}
          initialStream={activeStream}
          initialSettings={settings}
          partnerName={partnerName}
          callType={callType}
          onEndCall={handleEndCall}
        />
      )}
    </main>
  );
          }
