import type { CSSProperties, ReactNode } from 'react';
import type { Player } from '../game/types';

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'text-6xl' : size === 'sm' ? 'text-2xl' : 'text-4xl';
  return (
    <div className={`font-display font-extrabold leading-none tracking-tight ${cls}`} dir="ltr">
      <span className="text-pink-400">Insan</span> <span className="text-amber-300">Hayawan</span> <span className="text-sky-300">Shay2</span>
    </div>
  );
}

export function Avatar({ player, size = 48, dim = false, style }: { player: Pick<Player, 'avatar' | 'color'>; size?: number; dim?: boolean; style?: CSSProperties }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.58,
        background: `radial-gradient(circle at 30% 25%, ${player.color}ee, ${player.color}88)`,
        boxShadow: `0 0 0 ${Math.max(2, size / 16)}px rgba(255,255,255,0.85)`,
        opacity: dim ? 0.4 : 1,
        ...style,
      }}
    >
      <span style={{ lineHeight: 1 }}>{player.avatar || '🙂'}</span>
    </div>
  );
}

export function Screen({ children, dir, className = '' }: { children: ReactNode; dir?: 'rtl' | 'ltr'; className?: string }) {
  return (
    <div dir={dir} className={`bg-party min-h-full w-full ${className}`}>
      {children}
    </div>
  );
}

export function Spinner() {
  return <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/20 border-t-amber-300" />;
}
