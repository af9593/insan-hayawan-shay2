import { Check, Flag, Lock, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { liveRoundPoints } from '../game/hostReducer';
import { accepted } from '../game/scoring';
import type { Answers, GameState } from '../game/types';
import { catLabel, catStyle, t } from '../i18n';
import { Avatar } from '../ui/common';
import Keyboard, { applyChar } from './Keyboard';

export function RoundForm({
  state,
  answers,
  onChange,
  onDone,
  locked,
  myId,
  onStop,
  menu,
}: {
  state: GameState;
  answers: Answers;
  onChange: (a: Answers) => void;
  onDone: () => void;
  locked: boolean;
  myId: string;
  /** Party leader only: end the round even if nobody can fill everything. */
  onStop?: () => void;
  menu?: React.ReactNode;
}) {
  const r = state.round!;
  const { settings } = state;
  const lang = settings.lang;
  const cats = settings.categories;
  const [active, setActive] = useState(() => Math.max(0, cats.findIndex((c) => !(answers[c.id] ?? '').trim())));
  const listRef = useRef<HTMLDivElement>(null);
  const allFilled = cats.every((c) => (answers[c.id] ?? '').trim());
  const [now, setNow] = useState(Date.now());
  const [confirmStop, setConfirmStop] = useState(false);
  useEffect(() => {
    if (!confirmStop) return;
    const id = window.setTimeout(() => setConfirmStop(false), 3000);
    return () => window.clearTimeout(id);
  }, [confirmStop]);
  useEffect(() => {
    if (!r.endsAt || locked) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [r.endsAt, locked]);
  const left = r.endsAt ? Math.max(0, Math.ceil((r.endsAt - now) / 1000)) : null;

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [active]);

  const cat = cats[active] ?? cats[0];
  const value = answers[cat.id] ?? '';
  const set = (v: string) => onChange({ ...answers, [cat.id]: v });
  const nextField = () => {
    for (let i = 1; i <= cats.length; i++) {
      const j = (active + i) % cats.length;
      if (!(answers[cats[j].id] ?? '').trim()) return setActive(j);
    }
    setActive((active + 1) % cats.length);
  };
  const stopper = state.players.find((p) => p.id === r.stoppedBy);

  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="flex items-center gap-3 px-4 pt-3 pb-2">
        <div className="letter-glow flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-amber-300/60 bg-white/10 text-5xl font-extrabold">
          {r.letter}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm text-white/60">
            {t(lang, 'round')} {r.index} {t(lang, 'of')} {settings.rounds}
          </div>
          {locked ? (
            <div className="flex items-center gap-1 text-lg font-extrabold text-rose-300">
              <Lock size={18} /> {stopper ? (stopper.id === myId ? t(lang, 'youStopped') : t(lang, 'stoppedBy', { name: stopper.name })) : t(lang, 'timeUp')}
            </div>
          ) : (
            <div className="text-lg font-bold">{allFilled ? '✅' : t(lang, 'fillAll')}</div>
          )}
        </div>
        {left !== null && !locked && (
          <div className={`rounded-full px-3 py-1 text-xl font-extrabold ${left <= 10 ? 'bg-rose-500' : 'bg-indigo-500'}`} dir="ltr">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </div>
        )}
        {menu}
      </div>

      <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-2">
        {cats.map((c, i) => {
          const v = answers[c.id] ?? '';
          const on = i === active && !locked;
          const st = catStyle(c);
          return (
            <button
              key={c.id}
              data-idx={i}
              onClick={() => !locked && setActive(i)}
              className="flex items-center gap-2 rounded-2xl border-2 p-2 text-start transition"
              style={{ borderColor: on ? '#fde047' : 'rgba(255,255,255,0.12)', background: on ? 'rgba(253,224,71,0.12)' : 'rgba(255,255,255,0.06)' }}
            >
              <span className="w-24 shrink-0 rounded-xl px-2 py-1 text-center text-sm font-extrabold" style={{ background: st.color + '33', color: st.color }}>
                {st.icon} {catLabel(lang, c, settings.placeMode)}
              </span>
              <span className="min-w-0 flex-1 truncate text-2xl font-extrabold">
                {v}
                {on && <span className="caret ms-0.5" />}
              </span>
              {v.trim() && <Check size={20} className="shrink-0 text-green-400" />}
            </button>
          );
        })}
        <button
          className={`btn btn-primary mt-1 w-full py-3 text-3xl ${allFilled && !locked ? 'anim-pulse' : ''}`}
          disabled={!allFilled || locked}
          onClick={onDone}
        >
          {locked ? <Lock /> : null} {t(lang, 'done')}
        </button>
        {onStop && !locked && (
          <button
            className={`btn mx-auto mt-1 px-4 py-1.5 text-sm ${confirmStop ? 'bg-rose-500 text-white' : 'btn-ghost'}`}
            onClick={() => (confirmStop ? onStop() : setConfirmStop(true))}
          >
            <Flag size={14} /> {confirmStop ? t(lang, 'tapAgain') : t(lang, 'endRound')}
          </button>
        )}
      </div>

      <Keyboard
        layout={lang}
        disabled={locked}
        spaceLabel={t(lang, 'space')}
        onChar={(ch) => set(applyChar(value, ch))}
        onBackspace={() => set(value.slice(0, -1))}
        onEnter={nextField}
      />
    </div>
  );
}

export function VotePanel({
  state,
  myId,
  onVote,
  menu,
}: {
  state: GameState;
  myId: string;
  onVote: (target: string, cat: string, yes: boolean) => void;
  menu?: React.ReactNode;
}) {
  const r = state.round!;
  const { settings } = state;
  const lang = settings.lang;
  const cat = settings.categories[r.reviewIndex];
  const cells = r.cells ?? {};
  const mine = cells[myId]?.[cat.id];
  const pts = liveRoundPoints(state)[myId]?.[cat.id];
  // One card per distinct answer; skip answers identical to mine.
  const groups = new Map<string, { pid: string; cell: (typeof cells)[string][string]; players: GameState['players'] }>();
  for (const [pid, row] of Object.entries(cells)) {
    const c = row[cat.id];
    if (pid === myId || c?.auto !== 'unknown' || c.key === mine?.key) continue;
    const p = state.players.find((x) => x.id === pid);
    const g = groups.get(c.key);
    if (g) {
      if (p) g.players.push(p);
    } else groups.set(c.key, { pid, cell: c, players: p ? [p] : [] });
  }
  const items = [...groups.values()];
  const st = catStyle(cat);

  return (
    <div className="flex h-[100dvh] flex-col gap-4 overflow-y-auto p-4">
      <div className="flex items-center justify-between">
        <div className="rounded-2xl px-4 py-1 text-2xl font-extrabold" style={{ background: st.color + '33', color: st.color }}>
          {st.icon} {catLabel(lang, cat, settings.placeMode)}
        </div>
        <div className="flex items-center gap-2">
          <div className="letter-glow text-4xl font-extrabold">{r.letter}</div>
          {menu}
        </div>
      </div>

      {mine && (
        <div className="card flex items-center justify-between p-4">
          <div className="min-w-0">
            <div className="text-sm text-white/60">{t(lang, 'you')}</div>
            <div className={`truncate text-2xl font-extrabold ${accepted(mine) ? '' : 'text-white/40 line-through'}`}>{mine.raw || '—'}</div>
          </div>
          <div className={`text-3xl font-extrabold ${pts ? 'text-green-300' : 'text-white/40'}`} dir="ltr">
            {pts ? `+${pts}` : '0'}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-2xl font-bold text-white/70">
          <div className="text-6xl">📺</div>
          {t(lang, 'nothingToVote')}
        </div>
      ) : (
        <>
          <div className="text-xl font-extrabold">{t(lang, 'voteTitle')}</div>
          {items.map(({ players, cell, pid }) => {
            const my = cell.votes[myId];
            return (
              <div key={pid} className="card anim-rise flex items-center gap-3 p-3">
                <div className="flex -space-x-3 rtl:space-x-reverse">
                  {players.slice(0, 3).map((p) => (
                    <Avatar key={p.id} player={p} size={40} />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-white/60">{players.map((p) => p.name).join(', ')}</div>
                  <div className="truncate text-2xl font-extrabold">{cell.raw}</div>
                </div>
                <button
                  className={`btn h-14 w-14 ${my === true ? 'bg-green-500 text-white' : 'btn-ghost'}`}
                  onClick={() => onVote(pid, cat.id, true)}
                  aria-label={t(lang, 'yes')}
                >
                  <ThumbsUp />
                </button>
                <button
                  className={`btn h-14 w-14 ${my === false ? 'bg-rose-500 text-white' : 'btn-ghost'}`}
                  onClick={() => onVote(pid, cat.id, false)}
                  aria-label={t(lang, 'no')}
                >
                  <ThumbsDown />
                </button>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
