import { Maximize, Volume2, VolumeX, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isRtl, t } from '../i18n';
import { sound } from '../lib/sound';
import { Logo, Screen } from '../ui/common';
import Lobby from './Lobby';
import Review from './Review';
import { CollectView, DrawView, RoundView } from './RoundViews';
import { FinalView, ScoresView } from './Scores';
import { useHost } from './useHost';

export default function HostApp() {
  const { state, act, status, serverTrouble, newRoom } = useHost();
  const [muted, setMuted] = useState(sound.isMuted());
  const lang = state.settings.lang;

  useEffect(() => {
    const el = document.documentElement;
    el.style.fontSize = 'clamp(10px, 0.9vw, 30px)';
    el.lang = lang;
    el.dir = isRtl(lang) ? 'rtl' : 'ltr';
    return () => {
      el.style.fontSize = '';
    };
  }, [lang]);

  // Keyboard shortcuts for the TV remote / PC keyboard.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const fwd = isRtl(lang) ? 'ArrowLeft' : 'ArrowRight';
      const back = isRtl(lang) ? 'ArrowRight' : 'ArrowLeft';
      if (state.phase === 'review') {
        if (e.key === fwd || e.key === ' ' || e.key === 'Enter') act({ type: 'review', delta: 1 });
        if (e.key === back) act({ type: 'review', delta: -1 });
      } else if (state.phase === 'scores' && (e.key === fwd || e.key === 'Enter')) {
        act({ type: 'next', now: Date.now(), rand: Math.random() });
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [state.phase, lang, act]);

  const r = state.round;
  const roundLabel = r && state.phase !== 'lobby' && state.phase !== 'final' ? `${t(lang, 'round')} ${r.index} ${t(lang, 'of')} ${state.settings.rounds}` : '';

  return (
    <Screen dir={isRtl(lang) ? 'rtl' : 'ltr'} className="flex h-full flex-col overflow-hidden">
      <header className="flex items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-4">
          <Logo size="sm" />
          <span className="text-xl text-white/50">{t(lang, 'tagline')}</span>
        </div>
        <div className="flex items-center gap-3">
          {roundLabel && <span className="rounded-full bg-white/10 px-4 py-1 text-xl font-bold">{roundLabel}</span>}
          {state.phase !== 'lobby' && (
            <span className="rounded-full bg-white/10 px-4 py-1 text-xl font-bold tracking-widest text-amber-300" dir="ltr">
              {state.code}
            </span>
          )}
          {status !== 'online' && <WifiOff className="text-rose-400" />}
          <button
            className="btn btn-ghost h-10 w-10"
            title={t(lang, 'sound')}
            onClick={() => {
              sound.setMuted(!muted);
              setMuted(!muted);
              sound.unlock();
            }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            className="btn btn-ghost h-10 w-10"
            title={t(lang, 'fullscreen')}
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)}
          >
            <Maximize size={18} />
          </button>
        </div>
      </header>

      {serverTrouble && (
        <div className="mx-6 mb-2 rounded-2xl bg-rose-500/90 px-5 py-3 text-lg font-bold">
          {t(lang, 'serverDown')} <span className="font-medium opacity-90">{t(lang, 'serverPaused')}</span>
        </div>
      )}

      <main className="min-h-0 flex-1">
        {state.phase === 'lobby' && <Lobby state={state} act={act} newRoom={newRoom} />}
        {state.phase === 'draw' && <DrawView state={state} />}
        {state.phase === 'round' && <RoundView state={state} act={act} />}
        {state.phase === 'collect' && <CollectView state={state} />}
        {state.phase === 'review' && <Review state={state} act={act} />}
        {state.phase === 'scores' && <ScoresView state={state} act={act} />}
        {state.phase === 'final' && <FinalView state={state} act={act} />}
      </main>
    </Screen>
  );
}
