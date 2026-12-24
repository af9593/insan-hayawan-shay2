import { CornerDownLeft, Delete } from 'lucide-react';
import { useState } from 'react';
import type { Lang } from '../game/types';

export type KbLayout = Lang | 'code';

const LAYOUTS: Record<KbLayout, string[][]> = {
  en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r) => r.split('')),
  sv: ['qwertyuiopå', 'asdfghjklöä', 'zxcvbnm'].map((r) => r.split('')),
  ar: ['ضصثقفغعهخحج', 'شسيبلاتنمكط', 'ذئءؤرىةوزظد'].map((r) => r.split('')),
  code: ['QWERTYUP', 'ASDFGHJKL', 'ZXCVBNM'].map((r) => r.split('')),
};

interface Props {
  layout: KbLayout;
  onChar: (c: string) => void;
  onBackspace: () => void;
  onEnter?: () => void;
  /** Allow switching between Latin and Arabic (for typing names). */
  switchable?: boolean;
  spaceLabel?: string;
  disabled?: boolean;
}

function press(e: React.PointerEvent, fn: () => void) {
  e.preventDefault();
  if (navigator.vibrate) navigator.vibrate(8);
  fn();
}

export default function Keyboard({ layout, onChar, onBackspace, onEnter, switchable, spaceLabel = 'space', disabled }: Props) {
  const [alt, setAlt] = useState(false);
  const base: KbLayout = switchable && alt ? (layout === 'ar' ? 'sv' : 'ar') : layout;
  const rows = LAYOUTS[base];
  const upper = base !== 'ar' && base !== 'code';
  const keyCls =
    'flex h-12 min-w-0 flex-1 items-center justify-center rounded-lg bg-white/90 text-[1.35rem] font-bold text-indigo-950 shadow-[0_2px_0_rgba(0,0,0,0.35)] active:translate-y-0.5 active:bg-amber-200 active:shadow-none';
  const fnCls =
    'flex h-12 items-center justify-center rounded-lg bg-indigo-300/40 font-bold text-white shadow-[0_2px_0_rgba(0,0,0,0.35)] active:translate-y-0.5 active:shadow-none';

  return (
    <div className={`no-select flex flex-col gap-1.5 bg-black/30 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${disabled ? 'pointer-events-none opacity-40' : ''}`} dir={base === 'ar' ? 'rtl' : 'ltr'}>
      {rows.map((row, i) => (
        <div key={i} className="flex justify-center gap-1">
          {row.map((k) => (
            <button key={k} className={keyCls} style={{ maxWidth: '2.6rem' }} onPointerDown={(e) => press(e, () => onChar(k))}>
              {upper ? k.toUpperCase() : k}
            </button>
          ))}
        </div>
      ))}
      <div className="flex justify-center gap-1" dir="ltr">
        {switchable && (
          <button className={`${fnCls} w-16 text-base`} onPointerDown={(e) => press(e, () => setAlt((a) => !a))}>
            {base === 'ar' ? 'ABC' : 'أبج'}
          </button>
        )}
        {base === 'ar' &&
          ['أ', 'إ', 'آ'].map((k) => (
            <button key={k} className={`${keyCls} max-w-[2.6rem]`} onPointerDown={(e) => press(e, () => onChar(k))}>
              {k}
            </button>
          ))}
        {base !== 'code' && (
          <button className={`${keyCls} flex-[4] text-base`} onPointerDown={(e) => press(e, () => onChar(' '))}>
            {spaceLabel}
          </button>
        )}
        <button className={`${fnCls} w-16`} onPointerDown={(e) => press(e, onBackspace)} aria-label="backspace">
          <Delete size={24} />
        </button>
        {onEnter && (
          <button className={`${fnCls} w-16`} onPointerDown={(e) => press(e, onEnter)} aria-label="next">
            <CornerDownLeft size={22} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Apply a key to a text value (auto-capitalising Latin words). */
export function applyChar(value: string, c: string, max = 30): string {
  if (value.length >= max) return value;
  if (c === ' ' && (value === '' || value.endsWith(' '))) return value;
  const startOfWord = value === '' || value.endsWith(' ');
  return value + (startOfWord && /[a-zåäö]/.test(c) ? c.toUpperCase() : c);
}
