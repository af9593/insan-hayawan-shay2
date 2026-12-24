import { Check, Hand } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { HostAction } from '../game/hostReducer';
import { DRAW_MS } from '../game/settings';
import type { GameState } from '../game/types';
import { catLabel, catStyle, t } from '../i18n';
import { sound } from '../lib/sound';
import { Avatar, Spinner } from '../ui/common';

export function DrawView({ state }: { state: GameState }) {
  const r = state.round!;
  const lang = state.settings.lang;
  const pool = state.settings.letters[lang];
  const [shown, setShown] = useState(pool[0]);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let delay = 60;
    const end = r.startedAt + DRAW_MS - 700;
    const step = () => {
      if (cancelled) return;
      if (Date.now() >= end) {
        setShown(r.letter);
        setLanded(true);
        sound.reveal();
        return;
      }
      setShown(pool[Math.floor(Math.random() * pool.length)]);
      sound.tick();
      delay = Math.min(260, delay * 1.09);
      window.setTimeout(step, delay);
    };
    step();
    return () => {
      cancelled = true;
    };
  }, [r.index, r.startedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <div className="text-4xl font-bold text-white/70">{landed ? t(lang, 'theLetter') : t(lang, 'getReady')}</div>
      <div
        key={landed ? 'landed' : 'spin'}
        className={`flex h-[22rem] w-[22rem] items-center justify-center rounded-full border-8 border-amber-300/60 bg-white/10 ${landed ? 'anim-pop anim-pulse' : ''}`}
      >
        <span className="letter-glow text-[14rem] leading-none font-extrabold">{shown}</span>
      </div>
    </div>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

export function RoundView({ state, act }: { state: GameState; act: (a: HostAction) => void }) {
  const r = state.round!;
  const { settings } = state;
  const lang = settings.lang;
  const total = settings.categories.length;
  const now = useNow(!!r.endsAt);
  const left = r.endsAt ? Math.max(0, Math.ceil((r.endsAt - now) / 1000)) : null;
  useEffect(() => {
    if (left !== null && left <= 5 && left > 0) sound.warn();
  }, [left]);

  const playing = state.players.filter((p) => r.participants.includes(p.id));

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 p-8 pt-2">
      <div className="flex flex-col items-center justify-center gap-8">
        <div className="relative flex h-[20rem] w-[20rem] items-center justify-center rounded-full border-8 border-amber-300/60 bg-white/10">
          <span className="letter-glow text-[12rem] leading-none font-extrabold">{r.letter}</span>
          {left !== null && (
            <div
              className={`absolute -bottom-4 rounded-full px-6 py-1 text-4xl font-extrabold shadow-lg ${left <= 10 ? 'bg-rose-500 anim-pulse' : 'bg-indigo-500'}`}
              dir="ltr"
            >
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
            </div>
          )}
        </div>
        <div className="flex max-w-xl flex-wrap justify-center gap-3">
          {settings.categories.map((c) => (
            <div key={c.id} className="rounded-2xl px-5 py-2 text-3xl font-extrabold" style={{ background: catStyle(c).color + '33', color: catStyle(c).color }}>
              {catStyle(c).icon} {catLabel(lang, c, settings.placeMode)}
            </div>
          ))}
        </div>
      </div>

      <div className="card flex min-h-0 flex-col gap-3 overflow-y-auto p-6">
        {playing.map((p) => {
          const filled = r.progress[p.id] ?? 0;
          const full = filled >= total;
          return (
            <div key={p.id} className="flex items-center gap-4 rounded-2xl bg-white/5 p-3" style={{ opacity: p.connected ? 1 : 0.4 }}>
              <Avatar player={p} size={60} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-3xl font-extrabold">{p.name}</span>
                  <span className="text-xl text-white/70" dir="ltr">
                    {filled}/{total}
                  </span>
                </div>
                <div className="mt-2 h-4 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${(filled / total) * 100}%`, background: full ? '#4ade80' : p.color }}
                  />
                </div>
              </div>
              {full && <Check className="text-green-400" size={36} strokeWidth={3} />}
            </div>
          );
        })}
        <div className="flex-1" />
        <button className="btn btn-ghost self-center px-6 py-2 text-lg" onClick={() => act({ type: 'stop', now: Date.now() })}>
          <Hand size={20} /> {t(lang, 'stopRound')}
        </button>
      </div>
    </div>
  );
}

export function CollectView({ state }: { state: GameState }) {
  const r = state.round!;
  const lang = state.settings.lang;
  const by = state.players.find((p) => p.id === r.stoppedBy);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8">
      <div className="anim-pop rounded-[3rem] bg-rose-500 px-20 py-6 text-[9rem] leading-none font-extrabold shadow-2xl" dir="ltr">
        STOP!
      </div>
      {by ? (
        <div className="anim-rise flex items-center gap-5 text-5xl font-extrabold">
          <Avatar player={by} size={96} />
          {t(lang, 'finishedFirst', { name: by.name })}
        </div>
      ) : (
        <div className="anim-rise text-5xl font-extrabold">{t(lang, 'timeUp')}</div>
      )}
      <div className="flex items-center gap-3 text-2xl text-white/70">
        <Spinner /> {t(lang, 'collecting')}
      </div>
    </div>
  );
}
