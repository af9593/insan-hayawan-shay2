import { Crown } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { GameState } from '../game/types';
import { catLabel, catStyle, LANG_NAMES, t } from '../i18n';
import { joinUrl, shortJoinUrl } from '../lib/ids';
import { qrSvg } from '../lib/qr';
import { Avatar } from '../ui/common';

export default function Lobby({ state }: { state: GameState }) {
  const { settings, code, players } = state;
  const lang = settings.lang;
  const [svg, setSvg] = useState('');
  useEffect(() => {
    qrSvg(joinUrl(code)).then(setSvg);
  }, [code]);
  const leader = players.find((p) => p.id === state.leaderId);
  const connected = players.filter((p) => p.connected);

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-6 p-6 pt-2">
      {/* Join */}
      <section className="card flex min-h-0 flex-col items-center justify-center gap-5 p-6 text-center">
        <div className="text-3xl font-extrabold">{t(lang, 'scanToJoin')}</div>
        <div className="qr aspect-square w-full max-w-[30rem] rounded-3xl bg-white p-5 shadow-2xl" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="text-xl text-white/70">
          {t(lang, 'orOpen')} <span className="font-bold text-white" dir="ltr">{shortJoinUrl()}</span> {t(lang, 'andEnter')}
        </div>
        <div className="flex gap-3" dir="ltr">
          {code.split('').map((c, i) => (
            <div key={i} className="flex h-24 w-20 items-center justify-center rounded-2xl bg-white/10 text-6xl font-extrabold text-amber-300 shadow-inner">
              {c}
            </div>
          ))}
        </div>
      </section>

      <section className="flex min-h-0 flex-col gap-6">
        {/* Players */}
        <div className="card flex min-h-0 flex-1 flex-col p-6">
          <h2 className="mb-4 flex items-center justify-between text-3xl font-extrabold">
            {t(lang, 'players')} <span className="rounded-full bg-white/10 px-4 text-2xl">{connected.length}</span>
          </h2>
          {players.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center text-2xl text-white/60">
              <div className="anim-wobble text-7xl">📱</div>
              {t(lang, 'waitingForPlayers')}
              <div className="text-xl text-amber-200/80">{t(lang, 'firstIsLeader')}</div>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto xl:grid-cols-3">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="anim-pop relative flex items-center gap-3 rounded-2xl bg-white/10 p-3"
                  style={{ opacity: p.connected ? 1 : 0.45, outline: p.id === state.leaderId ? '3px solid #fde047' : undefined }}
                >
                  <Avatar player={p} size={60} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-2xl font-extrabold">{p.name}</div>
                    {p.id === state.leaderId ? (
                      <div className="flex items-center gap-1 text-base font-bold text-amber-300">
                        <Crown size={16} fill="currentColor" /> {t(lang, 'leader')}
                      </div>
                    ) : (
                      !p.connected && <div className="text-sm text-white/60">{t(lang, 'offline')}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {leader && (
            <div className="mt-4 rounded-2xl bg-amber-300/15 px-5 py-3 text-center text-2xl font-bold text-amber-200">
              👑 {t(lang, 'leaderHint', { name: leader.name })}
            </div>
          )}
        </div>

        {/* Settings, read-only: the leader changes them on their phone */}
        <div className="card flex flex-col gap-3 p-6">
          <h2 className="text-2xl font-extrabold text-white/80">{t(lang, 'settings')}</h2>
          <div className="flex flex-wrap gap-2">
            {settings.categories.map((c) => (
              <span key={c.id} className="rounded-xl px-3 py-1 text-xl font-extrabold" style={{ background: catStyle(c).color + '33', color: catStyle(c).color }}>
                {catStyle(c).icon} {catLabel(lang, c, settings.placeMode)}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xl text-white/80">
            <span>🌐 {LANG_NAMES[lang]}</span>
            <span>
              🏆 {t(lang, settings.scoring)} <span className="text-white/50">({t(lang, settings.scoring === 'classic' ? 'classicDesc' : 'cancelDesc')})</span>
            </span>
            <span>
              🔁 {settings.rounds} {t(lang, 'rounds')}
            </span>
            <span>
              ⏱️ {settings.timer ? `${settings.timer}${t(lang, 'seconds')}` : t(lang, 'off')}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
