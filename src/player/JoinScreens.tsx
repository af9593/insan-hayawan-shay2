import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { AVATARS } from '../game/settings';
import type { Lang } from '../game/types';
import { t } from '../i18n';
import { isRoomCode } from '../lib/ids';
import { Logo } from '../ui/common';
import Keyboard, { applyChar } from './Keyboard';

export function CodeEntry({ lang }: { lang: Lang }) {
  const [code, setCode] = useState('');
  const go = (c: string) => {
    if (isRoomCode(c)) location.hash = `#/join/${c}`;
  };
  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
        <Logo size="sm" />
        <div className="text-xl font-bold text-white/80">{t(lang, 'enterCode')}</div>
        <div className="flex gap-2" dir="ltr">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`flex h-16 w-14 items-center justify-center rounded-2xl text-4xl font-extrabold ${i === code.length ? 'bg-white/25 ring-4 ring-amber-300' : 'bg-white/10'}`}>
              {code[i] ?? ''}
            </div>
          ))}
        </div>
        <button className="btn btn-primary px-10 py-3 text-2xl" disabled={!isRoomCode(code)} onClick={() => go(code)}>
          {t(lang, 'continue')} <ArrowRight />
        </button>
      </div>
      <Keyboard
        layout="code"
        onChar={(c) => {
          const next = (code + c).slice(0, 4);
          setCode(next);
          if (next.length === 4) go(next);
        }}
        onBackspace={() => setCode(code.slice(0, -1))}
      />
    </div>
  );
}

export function ProfileScreen({
  lang,
  initialName,
  initialAvatar,
  takenAvatars,
  onSave,
}: {
  lang: Lang;
  initialName: string;
  initialAvatar: string;
  takenAvatars: string[];
  onSave: (name: string, avatar: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(() => {
    if (initialAvatar) return initialAvatar;
    const free = AVATARS.filter((a) => !takenAvatars.includes(a));
    return free[Math.floor(Math.random() * free.length)] ?? AVATARS[0];
  });
  const ok = name.trim().length > 0;
  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
        <div className="text-center">
          <Logo size="sm" />
        </div>
        <div>
          <div className="mb-1 text-sm font-bold tracking-wide text-white/60 uppercase">{t(lang, 'yourName')}</div>
          <div className="flex min-h-14 items-center rounded-2xl border-2 border-amber-300 bg-white/10 px-4 text-3xl font-extrabold">
            {name}
            <span className="caret ms-0.5" />
          </div>
        </div>
        <div>
          <div className="mb-2 text-sm font-bold tracking-wide text-white/60 uppercase">{t(lang, 'pickAvatar')}</div>
          <div className="grid grid-cols-8 gap-1.5">
            {AVATARS.map((a) => {
              const taken = takenAvatars.includes(a) && a !== initialAvatar;
              return (
                <button
                  key={a}
                  disabled={taken}
                  onClick={() => setAvatar(a)}
                  className={`aspect-square rounded-xl text-2xl transition ${a === avatar ? 'scale-110 bg-amber-300 shadow-lg' : 'bg-white/10'} ${taken ? 'opacity-25' : ''}`}
                >
                  {a}
                </button>
              );
            })}
          </div>
        </div>
        <button className="btn btn-primary mt-auto w-full py-3 text-2xl" disabled={!ok} onClick={() => onSave(name.trim(), avatar)}>
          {avatar} {t(lang, 'joinGame')}
        </button>
      </div>
      <Keyboard
        layout={lang}
        switchable
        spaceLabel={t(lang, 'space')}
        onChar={(c) => setName((n) => applyChar(n, c, 14))}
        onBackspace={() => setName((n) => n.slice(0, -1))}
        onEnter={() => ok && onSave(name.trim(), avatar)}
      />
    </div>
  );
}
