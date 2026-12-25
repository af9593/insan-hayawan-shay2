import { ChevronLeft, ChevronRight, Crown, Flag, Home, Pencil, Play, RotateCcw, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { liveRoundPoints } from '../game/hostReducer';
import { accepted, isShared, voteTally } from '../game/scoring';
import type { Cell, CtrlAction, GameState } from '../game/types';
import { catLabel, catStyle, t } from '../i18n';
import { Avatar } from '../ui/common';
import SettingsPanel from '../ui/SettingsPanel';

type Ctrl = (a: CtrlAction) => void;

export function LeaderLobby({
  state,
  myId,
  ctrl,
  onEdit,
  menu,
}: {
  state: GameState;
  myId: string;
  ctrl: Ctrl;
  onEdit: () => void;
  menu?: React.ReactNode;
}) {
  const lang = state.settings.lang;
  const me = state.players.find((p) => p.id === myId);
  const others = state.players.filter((p) => p.id !== myId);
  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 pb-6">
        <div className="flex items-center gap-3">
          {me && <Avatar player={me} size={52} />}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 truncate text-2xl font-extrabold">
              {me?.name}
              <button className="btn btn-ghost h-8 w-8" onClick={onEdit} aria-label={t(lang, 'edit')}>
                <Pencil size={14} />
              </button>
            </div>
            <div className="text-base font-bold text-amber-300">{t(lang, 'youAreLeader')}</div>
          </div>
          {menu}
        </div>

        <div className="card p-3">
          <div className="mb-2 text-xs font-bold tracking-wide text-white/60 uppercase">
            {t(lang, 'players')} ({state.players.filter((p) => p.connected).length})
          </div>
          {others.length === 0 ? (
            <div className="text-white/60">{t(lang, 'waitingForPlayers')}</div>
          ) : (
            <div className="flex flex-col gap-2">
              {others.map((p) => (
                <div key={p.id} className="flex items-center gap-2" style={{ opacity: p.connected ? 1 : 0.45 }}>
                  <Avatar player={p} size={34} />
                  <span className="min-w-0 flex-1 truncate text-lg font-bold">
                    {p.name} {!p.connected && <span className="text-sm text-white/50">({t(lang, 'offline')})</span>}
                  </span>
                  <button className="btn btn-ghost h-9 px-3 text-xs" onClick={() => ctrl({ k: 'leader', pid: p.id })} title={t(lang, 'makeLeader')}>
                    <Crown size={14} /> {t(lang, 'makeLeader')}
                  </button>
                  <button className="btn btn-ghost h-9 w-9" onClick={() => ctrl({ k: 'remove', pid: p.id })} aria-label={t(lang, 'kick')}>
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <SettingsPanel settings={state.settings} onPatch={(patch) => ctrl({ k: 'settings', patch })} />
      </div>
      <div className="border-t border-white/10 bg-black/30 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mb-2 text-center text-sm text-white/60">{t(lang, 'everyoneIn')}</div>
        <button className="btn btn-primary w-full py-4 text-2xl" onClick={() => ctrl({ k: 'start' })}>
          <Play fill="currentColor" /> {t(lang, 'start')}
        </button>
      </div>
    </div>
  );
}

export function LeaderReview({ state, ctrl, menu }: { state: GameState; ctrl: Ctrl; menu?: React.ReactNode }) {
  const r = state.round!;
  const { settings } = state;
  const lang = settings.lang;
  const rtl = lang === 'ar';
  const cat = settings.categories[r.reviewIndex];
  const st = catStyle(cat);
  const cells = r.cells ?? {};
  const points = liveRoundPoints(state);
  const last = r.reviewIndex === settings.categories.length - 1;
  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;

  const toggle = (pid: string, cell: Cell) => {
    const want = !accepted(cell);
    const natural = accepted({ ...cell, override: undefined });
    ctrl({ k: 'override', pid, cat: cat.id, value: want === natural ? undefined : want });
  };

  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="flex items-center justify-between p-4 pb-2">
        <div className="rounded-2xl px-4 py-1 text-2xl font-extrabold" style={{ background: st.color + '33', color: st.color }}>
          {st.icon} {catLabel(lang, cat, settings.placeMode)}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-white/60" dir="ltr">
            {r.reviewIndex + 1}/{settings.categories.length}
          </span>
          <span className="letter-glow text-4xl font-extrabold">{r.letter}</span>
          {menu}
        </div>
      </div>
      <div className="px-4 pb-2 text-sm text-white/60">{t(lang, 'leaderReviewHint')}</div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-3">
        {Object.entries(cells).map(([pid, row]) => {
          const p = state.players.find((x) => x.id === pid);
          const cell = row[cat.id];
          if (!p || !cell) return null;
          const ok = accepted(cell);
          const pts = points[pid]?.[cat.id] ?? 0;
          const { yes, no } = voteTally(cell);
          return (
            <button
              key={pid}
              onClick={() => toggle(pid, cell)}
              className="flex items-center gap-3 rounded-2xl border-2 p-3 text-start"
              style={{ borderColor: ok ? '#4ade80' : '#f43f5e66', background: ok ? 'rgba(74,222,128,0.1)' : 'rgba(244,63,94,0.08)' }}
            >
              <Avatar player={p} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm text-white/60">{p.name}</div>
                <div className={`truncate text-xl font-extrabold ${ok ? '' : 'text-white/40 line-through'}`}>{cell.raw || '—'}</div>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  {cell.reason === 'letter' && <span className="text-rose-300">{t(lang, 'wrongLetter')}</span>}
                  {cell.reason === 'short' && <span className="text-rose-300">{t(lang, 'tooShort')}</span>}
                  {cell.auto === 'unknown' && (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      {t(lang, 'vote')} <ThumbsUp size={12} /> {yes} <ThumbsDown size={12} /> {no}
                    </span>
                  )}
                  {isShared(cells, pid, cat.id) && <span className="text-indigo-300">{t(lang, 'same')}</span>}
                </div>
              </div>
              <div className={`text-2xl font-extrabold ${pts ? 'text-green-300' : 'text-white/30'}`} dir="ltr">
                {pts ? `+${pts}` : '0'}
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 border-t border-white/10 bg-black/30 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button className="btn btn-ghost px-5 py-3 text-lg" disabled={r.reviewIndex === 0} onClick={() => ctrl({ k: 'review', delta: -1 })}>
          <Prev />
        </button>
        <button className="btn btn-primary flex-1 py-3 text-2xl" onClick={() => ctrl({ k: 'review', delta: 1 })}>
          {last ? t(lang, 'showScores') : t(lang, 'next')} <Next />
        </button>
      </div>
    </div>
  );
}

export function LeaderScoreButtons({ state, ctrl }: { state: GameState; ctrl: Ctrl }) {
  const lang = state.settings.lang;
  if (state.phase === 'scores') {
    const isLast = state.history.length >= state.settings.rounds;
    return (
      <div className="mt-4 flex w-full max-w-xs flex-col gap-3">
        <button className="btn btn-primary w-full py-4 text-2xl" onClick={() => ctrl({ k: 'next' })}>
          {isLast ? t(lang, 'seeResults') : t(lang, 'nextRound')}
        </button>
        <button className="btn btn-ghost w-full py-2" onClick={() => ctrl({ k: 'end' })}>
          <Flag size={16} /> {t(lang, 'endGame')}
        </button>
      </div>
    );
  }
  return (
    <div className="mt-4 flex w-full max-w-xs flex-col gap-3">
      <button className="btn btn-primary w-full py-4 text-2xl" onClick={() => ctrl({ k: 'start' })}>
        <RotateCcw /> {t(lang, 'playAgain')}
      </button>
      <button className="btn btn-ghost w-full py-2" onClick={() => ctrl({ k: 'lobby' })}>
        <Home size={16} /> {t(lang, 'changeSettings')}
      </button>
    </div>
  );
}
