import { Check, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { ALL_LETTERS, BUILTIN_CATEGORIES, MAX_ROUNDS, TIMER_OPTIONS } from '../game/settings';
import type { Lang, Settings } from '../game/types';
import { catLabel, catStyle, LANG_NAMES, t } from '../i18n';
import { makeId } from '../lib/ids';
import Keyboard, { applyChar } from '../player/Keyboard';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold tracking-wide text-white/60 uppercase">{label}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/** Game settings, edited by the party leader on their phone. */
export default function SettingsPanel({ settings: s, onPatch }: { settings: Settings; onPatch: (patch: Partial<Settings>) => void }) {
  const lang = s.lang;
  const [adding, setAdding] = useState(false);

  const hasCat = (id: string) => s.categories.some((c) => c.id === id);
  const toggleBuiltin = (id: string) => {
    if (hasCat(id)) {
      if (s.categories.length > 1) onPatch({ categories: s.categories.filter((c) => c.id !== id) });
    } else {
      const order = BUILTIN_CATEGORIES.map((c) => c.id);
      const next = [...s.categories, BUILTIN_CATEGORIES.find((c) => c.id === id)!];
      next.sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
      onPatch({ categories: next });
    }
  };
  const toggleLetter = (l: string) => {
    const cur = s.letters[lang];
    const next = cur.includes(l) ? cur.filter((x) => x !== l) : ALL_LETTERS[lang].filter((x) => cur.includes(x) || x === l);
    if (next.length >= 3) onPatch({ letters: { ...s.letters, [lang]: next } });
  };

  return (
    <div className="flex flex-col gap-5">
      <Row label={t(lang, 'language')}>
        {(['ar', 'en', 'sv'] as Lang[]).map((l) => (
          <button key={l} className="chip text-lg" data-on={l === lang} onClick={() => onPatch({ lang: l })}>
            {LANG_NAMES[l]}
          </button>
        ))}
      </Row>

      <Row label={t(lang, 'categories')}>
        {BUILTIN_CATEGORIES.map((c) => (
          <button key={c.id} className="chip" data-on={hasCat(c.id)} onClick={() => toggleBuiltin(c.id)}>
            {catStyle(c).icon} {catLabel(lang, c, s.placeMode)}
          </button>
        ))}
        {s.categories
          .filter((c) => !c.builtin)
          .map((c) => (
            <button
              key={c.id}
              className="chip flex items-center gap-1"
              data-on="true"
              onClick={() => s.categories.length > 1 && onPatch({ categories: s.categories.filter((x) => x.id !== c.id) })}
            >
              ⭐ {c.label} <X size={14} />
            </button>
          ))}
        {s.categories.length < 8 && (
          <button className="chip flex items-center gap-1 border-dashed" onClick={() => setAdding(true)}>
            <Plus size={14} /> {t(lang, 'addCategory')}
          </button>
        )}
      </Row>

      {hasCat('place') && (
        <Row label={t(lang, 'placeMode')}>
          <button className="chip" data-on={s.placeMode === 'country'} onClick={() => onPatch({ placeMode: 'country' })}>
            {t(lang, 'countryOnly')}
          </button>
          <button className="chip" data-on={s.placeMode === 'countryOrCity'} onClick={() => onPatch({ placeMode: 'countryOrCity' })}>
            {t(lang, 'countryOrCity')}
          </button>
        </Row>
      )}

      <Row label={t(lang, 'scoring')}>
        {(['classic', 'cancel'] as const).map((m) => (
          <button
            key={m}
            onClick={() => onPatch({ scoring: m })}
            className={`min-w-0 flex-1 basis-40 rounded-2xl border-2 p-3 text-start transition ${s.scoring === m ? 'border-amber-300 bg-amber-300/15' : 'border-white/15 bg-white/5'}`}
          >
            <div className="text-lg font-extrabold">{t(lang, m)}</div>
            <div className="text-xs text-white/70">{t(lang, m === 'classic' ? 'classicDesc' : 'cancelDesc')}</div>
          </button>
        ))}
      </Row>

      <Row label={t(lang, 'rounds')}>
        <button className="btn btn-ghost h-11 w-11" onClick={() => onPatch({ rounds: Math.max(1, s.rounds - 1) })}>
          <Minus size={18} />
        </button>
        <span className="w-12 text-center text-3xl font-extrabold">{s.rounds}</span>
        <button className="btn btn-ghost h-11 w-11" onClick={() => onPatch({ rounds: Math.min(MAX_ROUNDS, s.rounds + 1) })}>
          <Plus size={18} />
        </button>
      </Row>

      <Row label={t(lang, 'timer')}>
        {TIMER_OPTIONS.map((sec) => (
          <button key={sec} className="chip" data-on={s.timer === sec} onClick={() => onPatch({ timer: sec })}>
            {sec ? `${sec}${t(lang, 'seconds')}` : t(lang, 'off')}
          </button>
        ))}
      </Row>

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

      {adding && (
        <AddCategory
          lang={lang}
          onClose={() => setAdding(false)}
          onAdd={(label) => {
            onPatch({ categories: [...s.categories, { id: `c-${makeId()}`, label }] });
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}

function AddCategory({ lang, onClose, onAdd }: { lang: Lang; onClose: () => void; onAdd: (label: string) => void }) {
  const [text, setText] = useState('');
  const ok = text.trim().length > 0;
  return (
    <div className="bg-party fixed inset-0 z-50 flex flex-col">
      <div className="flex flex-1 flex-col justify-center gap-4 p-5">
        <div className="text-xl font-extrabold">{t(lang, 'newCategory')}</div>
        <div className="flex min-h-14 items-center rounded-2xl border-2 border-amber-300 bg-white/10 px-4 text-3xl font-extrabold">
          ⭐ {text}
          <span className="caret ms-0.5" />
        </div>
        <div className="flex gap-3">
          <button className="btn btn-ghost flex-1 py-3 text-lg" onClick={onClose}>
            <X size={18} /> {t(lang, 'close')}
          </button>
          <button className="btn btn-primary flex-1 py-3 text-lg" disabled={!ok} onClick={() => onAdd(text.trim())}>
            <Check size={18} /> {t(lang, 'add')}
          </button>
        </div>
      </div>
      <Keyboard
        layout={lang}
        switchable
        spaceLabel={t(lang, 'space')}
        onChar={(c) => setText((v) => applyChar(v, c, 20))}
        onBackspace={() => setText((v) => v.slice(0, -1))}
        onEnter={() => ok && onAdd(text.trim())}
      />
    </div>
  );
}
