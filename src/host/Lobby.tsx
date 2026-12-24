import { Minus, Play, Plus, RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { HostAction } from '../game/hostReducer';
import { ALL_LETTERS, BUILTIN_CATEGORIES, MAX_ROUNDS, TIMER_OPTIONS } from '../game/settings';
import type { GameState, Lang } from '../game/types';
import { catLabel, catStyle, LANG_NAMES, t } from '../i18n';
import { joinUrl, makeId, shortJoinUrl } from '../lib/ids';
import { qrSvg } from '../lib/qr';
import { sound } from '../lib/sound';
import { Avatar } from '../ui/common';

interface Props {
  state: GameState;
  act: (a: HostAction) => void;
  newRoom: () => void;
}

export default function Lobby({ state, act, newRoom }: Props) {
  const { settings, code, players } = state;
  const lang = settings.lang;
  const [svg, setSvg] = useState('');
  useEffect(() => {
    qrSvg(joinUrl(code)).then(setSvg);
  }, [code]);

  const connected = players.filter((p) => p.connected);
  const canStart = connected.length >= 1 && settings.categories.length > 0;

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-6 p-6 pt-2">
      {/* Join */}
      <section className="card flex min-h-0 flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="text-2xl font-bold text-white/80">{t(lang, 'scanToJoin')}</div>
        <div className="qr aspect-square w-full max-w-[22rem] rounded-3xl bg-white p-4 shadow-2xl" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="text-lg text-white/70">
          {t(lang, 'orOpen')} <span className="font-bold text-white" dir="ltr">{shortJoinUrl()}</span> {t(lang, 'andEnter')}
        </div>
        <div className="flex gap-2" dir="ltr">
          {code.split('').map((c, i) => (
            <div key={i} className="flex h-20 w-16 items-center justify-center rounded-2xl bg-white/10 text-5xl font-extrabold text-amber-300 shadow-inner">
              {c}
            </div>
          ))}
        </div>
        <button className="btn btn-ghost px-4 py-1 text-sm" onClick={newRoom}>
          <RefreshCw size={14} /> {t(lang, 'newRoom')}
        </button>
      </section>

      {/* Players */}
      <section className="card flex min-h-0 flex-col p-6">
        <h2 className="mb-4 flex items-center justify-between text-3xl font-extrabold">
          {t(lang, 'players')} <span className="rounded-full bg-white/10 px-4 text-2xl">{connected.length}</span>
        </h2>
        {players.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center text-2xl text-white/60">
            <div className="anim-wobble text-7xl">📱</div>
            {t(lang, 'waitingForPlayers')}
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto">
            {players.map((p) => (
              <div key={p.id} className="anim-pop group relative flex items-center gap-3 rounded-2xl bg-white/10 p-3" style={{ opacity: p.connected ? 1 : 0.45 }}>
                <Avatar player={p} size={56} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-2xl font-extrabold">{p.name}</div>
                  {!p.connected && <div className="text-sm text-white/60">{t(lang, 'offline')}</div>}
                </div>
                <button
                  className="absolute end-2 top-2 rounded-full bg-black/30 p-1 opacity-0 transition group-hover:opacity-100"
                  title={t(lang, 'kick')}
                  onClick={() => act({ type: 'remove', pid: p.id })}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
        <button
          className="btn btn-primary mt-4 w-full py-4 text-3xl"
          disabled={!canStart}
          onClick={() => {
            sound.unlock();
            act({ type: 'start', now: Date.now(), rand: Math.random() });
          }}
        >
          <Play size={30} fill="currentColor" /> {t(lang, 'start')}
        </button>
        {!canStart && <div className="mt-2 text-center text-white/60">{t(lang, 'needPlayers')}</div>}
      </section>

      {/* Settings */}
      <SettingsPanel state={state} act={act} />
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-sm font-bold tracking-wide text-white/60 uppercase">{label}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function SettingsPanel({ state, act }: { state: GameState; act: (a: HostAction) => void }) {
  const s = state.settings;
  const lang = s.lang;
  const [custom, setCustom] = useState('');
  const set = (patch: Partial<typeof s>) => act({ type: 'settings', patch });

  const hasCat = (id: string) => s.categories.some((c) => c.id === id);
  const toggleBuiltin = (id: string) => {
    if (hasCat(id)) {
      if (s.categories.length > 1) set({ categories: s.categories.filter((c) => c.id !== id) });
    } else {
      // Keep the classic order, custom ones at the end.
      const order = BUILTIN_CATEGORIES.map((c) => c.id);
      const next = [...s.categories, BUILTIN_CATEGORIES.find((c) => c.id === id)!];
      next.sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
      set({ categories: next });
    }
  };
  const addCustom = () => {
    const label = custom.trim().slice(0, 20);
    if (!label || s.categories.length >= 8) return;
    set({ categories: [...s.categories, { id: `c-${makeId()}`, label }] });
    setCustom('');
  };
  const toggleLetter = (l: string) => {
    const cur = s.letters[lang];
    const next = cur.includes(l) ? cur.filter((x) => x !== l) : ALL_LETTERS[lang].filter((x) => cur.includes(x) || x === l);
    if (next.length >= 3) set({ letters: { ...s.letters, [lang]: next } });
  };

  return (
    <section className="card flex min-h-0 flex-col gap-5 overflow-y-auto p-6">
      <h2 className="text-3xl font-extrabold">{t(lang, 'settings')}</h2>

      <Row label={t(lang, 'language')}>
        {(['ar', 'en', 'sv'] as Lang[]).map((l) => (
          <button key={l} className="chip text-xl" data-on={l === lang} onClick={() => set({ lang: l })}>
            {LANG_NAMES[l]}
          </button>
        ))}
      </Row>

      <Row label={t(lang, 'categories')}>
        {BUILTIN_CATEGORIES.map((c) => (
          <button key={c.id} className="chip text-lg" data-on={hasCat(c.id)} onClick={() => toggleBuiltin(c.id)}>
            {catStyle(c).icon} {catLabel(lang, c, s.placeMode)}
          </button>
        ))}
        {s.categories
          .filter((c) => !c.builtin)
          .map((c) => (
            <span key={c.id} className="chip flex items-center gap-1 text-lg" data-on="true">
              ⭐ {c.label}
              <button onClick={() => s.categories.length > 1 && set({ categories: s.categories.filter((x) => x.id !== c.id) })}>
                <X size={16} />
              </button>
            </span>
          ))}
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            addCustom();
          }}
        >
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={t(lang, 'addCategory')}
            maxLength={20}
            className="w-44 rounded-full border-2 border-white/20 bg-white/5 px-3 py-1 text-lg outline-none focus:border-amber-300"
          />
          <button className="btn btn-ghost h-9 w-9" type="submit" aria-label={t(lang, 'add')}>
            <Plus size={18} />
          </button>
        </form>
      </Row>

      {hasCat('place') && (
        <Row label={t(lang, 'placeMode')}>
          <button className="chip text-lg" data-on={s.placeMode === 'country'} onClick={() => set({ placeMode: 'country' })}>
            {t(lang, 'countryOnly')}
          </button>
          <button className="chip text-lg" data-on={s.placeMode === 'countryOrCity'} onClick={() => set({ placeMode: 'countryOrCity' })}>
            {t(lang, 'countryOrCity')}
          </button>
        </Row>
      )}

      <Row label={t(lang, 'scoring')}>
        {(['classic', 'cancel'] as const).map((m) => (
          <button
            key={m}
            onClick={() => set({ scoring: m })}
            className={`flex-1 rounded-2xl border-2 p-3 text-start transition ${s.scoring === m ? 'border-amber-300 bg-amber-300/15' : 'border-white/15 bg-white/5'}`}
          >
            <div className="text-xl font-extrabold">{t(lang, m)}</div>
            <div className="text-sm text-white/70">{t(lang, m === 'classic' ? 'classicDesc' : 'cancelDesc')}</div>
          </button>
        ))}
      </Row>

      <div className="grid grid-cols-2 gap-5">
        <Row label={t(lang, 'rounds')}>
          <button className="btn btn-ghost h-10 w-10" onClick={() => set({ rounds: Math.max(1, s.rounds - 1) })}>
            <Minus size={18} />
          </button>
          <span className="w-12 text-center text-3xl font-extrabold">{s.rounds}</span>
          <button className="btn btn-ghost h-10 w-10" onClick={() => set({ rounds: Math.min(MAX_ROUNDS, s.rounds + 1) })}>
            <Plus size={18} />
          </button>
        </Row>
        <Row label={t(lang, 'timer')}>
          {TIMER_OPTIONS.map((sec) => (
            <button key={sec} className="chip" data-on={s.timer === sec} onClick={() => set({ timer: sec })}>
              {sec ? `${sec}${t(lang, 'seconds')}` : t(lang, 'off')}
            </button>
          ))}
        </Row>
      </div>

      <Row label={t(lang, 'letters')}>
        <div className="flex flex-wrap gap-1" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          {ALL_LETTERS[lang].map((l) => {
            const on = s.letters[lang].includes(l);
            return (
              <button
                key={l}
                onClick={() => toggleLetter(l)}
                className={`h-9 w-9 rounded-lg text-lg font-extrabold transition ${on ? 'bg-white/20 text-white' : 'bg-white/5 text-white/25 line-through'}`}
              >
                {l}
              </button>
            );
          })}
        </div>
      </Row>
    </section>
  );
}
