import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect } from 'react';
import { liveRoundPoints } from '../game/hostReducer';
import { accepted, isShared, voteTally } from '../game/scoring';
import type { GameState } from '../game/types';
import { catLabel, catStyle, t } from '../i18n';
import { sound } from '../lib/sound';
import { Avatar } from '../ui/common';

export default function Review({ state }: { state: GameState }) {
  const r = state.round!;
  const cells = r.cells ?? {};
  const { settings } = state;
  const lang = settings.lang;
  const cat = settings.categories[r.reviewIndex];
  const style = catStyle(cat);
  const points = liveRoundPoints(state);
  const leader = state.players.find((p) => p.id === state.leaderId);
  const pids = Object.keys(cells);
  const players = pids.map((pid) => state.players.find((p) => p.id === pid)).filter((p) => !!p);

  useEffect(() => {
    sound.good();
  }, [r.reviewIndex]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-5 p-8 pt-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="letter-glow flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-6xl font-extrabold">{r.letter}</div>
          <div key={cat.id} className="anim-pop rounded-3xl px-8 py-2 text-5xl font-extrabold" style={{ background: style.color + '33', color: style.color }}>
            {style.icon} {catLabel(lang, cat, settings.placeMode)}
          </div>
        </div>
        <div className="flex gap-2">
          {settings.categories.map((c, i) => (
            <div key={c.id} className="h-3 w-10 rounded-full" style={{ background: i <= r.reviewIndex ? catStyle(c).color : 'rgba(255,255,255,0.15)' }} />
          ))}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-4 overflow-y-auto xl:grid-cols-3">
        {players.map((p, i) => {
          const cell = cells[p.id][cat.id];
          const ok = accepted(cell);
          const shared = isShared(cells, p.id, cat.id);
          const pts = points[p.id]?.[cat.id] ?? 0;
          const { yes, no } = voteTally(cell);
          return (
            <div
              key={`${cat.id}-${p.id}`}
              className="anim-rise relative flex items-center gap-4 rounded-3xl border-4 p-4 text-start transition"
              style={{
                animationDelay: `${i * 90}ms`,
                borderColor: ok ? (cell.auto === 'unknown' && cell.override === undefined ? '#fbbf24' : '#4ade80') : '#f43f5e55',
                background: ok ? 'rgba(74,222,128,0.10)' : 'rgba(244,63,94,0.08)',
              }}
            >
              <Avatar player={p} size={64} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xl font-bold text-white/70">{p.name}</div>
                <div className={`truncate text-4xl font-extrabold ${ok ? '' : 'text-white/40 line-through'}`}>{cell.raw || '—'}</div>
                <div className="mt-1 flex flex-wrap gap-2 text-base font-bold">
                  {cell.reason === 'empty' && <Tag color="#64748b">{t(lang, 'noAnswer')}</Tag>}
                  {cell.reason === 'letter' && <Tag color="#f43f5e">{t(lang, 'wrongLetter')}</Tag>}
                  {cell.reason === 'short' && <Tag color="#f43f5e">{t(lang, 'tooShort')}</Tag>}
                  {cell.auto === 'unknown' && (
                    <Tag color="#f59e0b">
                      {t(lang, 'vote')} <ThumbsUp size={14} /> {yes} <ThumbsDown size={14} /> {no}
                    </Tag>
                  )}
                  {shared && <Tag color="#6366f1">{t(lang, 'same')}</Tag>}
                </div>
              </div>
              <div className={`text-5xl font-extrabold ${pts ? 'text-green-300' : 'text-white/30'}`} dir="ltr">
                {pts ? `+${pts}` : '0'}
              </div>
            </div>
          );
        })}
      </div>

      {leader && <div className="text-center text-2xl font-bold text-amber-200/90">👑 {t(lang, 'leaderControls', { name: leader.name })}</div>}
    </div>
  );
}

function Tag({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-3 py-0.5" style={{ background: color + '33', color }}>
      {children}
    </span>
  );
}
