import { ChevronLeft, ChevronRight, Crown, Home, RotateCcw, Trophy } from 'lucide-react';
import { useEffect } from 'react';
import { totals, type HostAction } from '../game/hostReducer';
import type { GameState, Player } from '../game/types';
import { t } from '../i18n';
import { sound } from '../lib/sound';
import { Avatar } from '../ui/common';

export function ranked(state: GameState): Array<{ p: Player; total: number; rank: number }> {
  const tot = totals(state);
  const list = state.players.map((p) => ({ p, total: tot[p.id] ?? 0 })).sort((a, b) => b.total - a.total);
  let rank = 0;
  let prev = -1;
  return list.map((x, i) => {
    if (x.total !== prev) rank = i + 1;
    prev = x.total;
    return { ...x, rank };
  });
}

export function ScoresView({ state, act }: { state: GameState; act: (a: HostAction) => void }) {
  const lang = state.settings.lang;
  const rtl = lang === 'ar';
  const lastRound = state.history[state.history.length - 1];
  const list = ranked(state);
  const isLast = state.history.length >= state.settings.rounds;
  const Next = rtl ? ChevronLeft : ChevronRight;

  return (
    <div className="flex h-full min-h-0 flex-col items-center gap-6 p-8 pt-2">
      <h1 className="flex items-center gap-4 text-6xl font-extrabold">
        <Trophy className="text-amber-300" size={56} /> {t(lang, 'scores')}
      </h1>
      <div className="flex min-h-0 w-full max-w-4xl flex-1 flex-col gap-3 overflow-y-auto">
        {list.map(({ p, total, rank }, i) => (
          <div
            key={p.id}
            className="anim-rise flex items-center gap-5 rounded-3xl bg-white/10 px-6 py-3"
            style={{ animationDelay: `${i * 120}ms`, outline: rank === 1 ? '4px solid #fde047' : undefined }}
          >
            <div className="w-12 text-center text-4xl font-extrabold text-white/60">{rank}</div>
            <Avatar player={p} size={68} />
            <div className="min-w-0 flex-1 truncate text-4xl font-extrabold">{p.name}</div>
            {lastRound && p.id in lastRound.points && (
              <div className="text-3xl font-extrabold text-green-300" dir="ltr">
                +{lastRound.points[p.id]}
              </div>
            )}
            <div className="w-32 text-end text-5xl font-extrabold text-amber-300" dir="ltr">
              {total}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-4">
        <button className="btn btn-ghost px-6 py-3 text-xl" onClick={() => act({ type: 'end' })}>
          {t(lang, 'endGame')}
        </button>
        <button className="btn btn-primary px-12 py-4 text-3xl" onClick={() => act({ type: 'next', now: Date.now(), rand: Math.random() })}>
          {isLast ? t(lang, 'seeResults') : t(lang, 'nextRound')} <Next size={32} />
        </button>
      </div>
    </div>
  );
}

export function FinalView({ state, act }: { state: GameState; act: (a: HostAction) => void }) {
  const lang = state.settings.lang;
  const list = ranked(state);
  const winners = list.filter((x) => x.rank === 1);
  useEffect(() => {
    sound.fanfare();
  }, []);

  const podium = [list[1], list[0], list[2]].filter(Boolean);
  const heights: Record<number, string> = { 1: '16rem', 2: '11rem', 3: '8rem' };

  return (
    <div className="flex h-full min-h-0 flex-col items-center justify-center gap-6 p-8 pt-2">
      <div className="text-7xl">🎉🏆🎉</div>
      <h1 className="text-center text-6xl font-extrabold">
        {winners.length > 1 ? t(lang, 'tie') : `${winners[0]?.p.name ?? ''} ${t(lang, 'winner')}`}
      </h1>
      <div className="flex items-end gap-6" dir="ltr">
        {podium.map(({ p, total, rank }) => (
          <div key={p.id} className="anim-rise flex w-56 flex-col items-center gap-3">
            {rank === 1 && <Crown className="anim-wobble text-amber-300" size={56} fill="currentColor" />}
            <Avatar player={p} size={rank === 1 ? 120 : 92} />
            <div className="max-w-full truncate text-3xl font-extrabold">{p.name}</div>
            <div
              className="flex w-full flex-col items-center justify-start rounded-t-3xl pt-4"
              style={{ height: heights[rank] ?? '6rem', background: rank === 1 ? 'linear-gradient(#fde047,#f59e0b)' : rank === 2 ? 'linear-gradient(#e2e8f0,#94a3b8)' : 'linear-gradient(#fdba74,#c2410c)' }}
            >
              <span className="text-6xl font-extrabold text-black/70">{rank}</span>
              <span className="text-3xl font-extrabold text-black/60">{total}</span>
            </div>
          </div>
        ))}
      </div>
      {list.length > 3 && (
        <div className="flex flex-wrap justify-center gap-3">
          {list.slice(3).map(({ p, total, rank }) => (
            <div key={p.id} className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-2xl font-bold">
              {rank}. <Avatar player={p} size={36} /> {p.name} <span className="text-amber-300">{total}</span>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-4">
        <button className="btn btn-ghost px-6 py-3 text-2xl" onClick={() => act({ type: 'lobby' })}>
          <Home size={24} /> {t(lang, 'backToLobby')}
        </button>
        <button className="btn btn-primary px-10 py-3 text-3xl" onClick={() => act({ type: 'start', now: Date.now(), rand: Math.random() })}>
          <RotateCcw size={28} /> {t(lang, 'playAgain')}
        </button>
      </div>
    </div>
  );
}
