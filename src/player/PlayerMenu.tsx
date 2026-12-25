import { Crown, Flag, Home, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { CtrlAction, GameState } from '../game/types';
import { t } from '../i18n';
import { Avatar } from '../ui/common';

/** The ☰ button on every phone screen: leave the game; the leader can also end it or hand over. */
export function PlayerMenu({
  state,
  myId,
  ctrl,
  onLeave,
}: {
  state: GameState;
  myId: string;
  ctrl: (a: CtrlAction) => void;
  onLeave: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<'' | 'end' | 'leave'>('');
  const lang = state.settings.lang;
  const isLeader = state.leaderId === myId;
  const inGame = state.phase !== 'lobby' && state.phase !== 'final';
  const others = state.players.filter((p) => p.id !== myId && p.connected);
  const close = () => {
    setOpen(false);
    setConfirm('');
  };
  const run = (a: CtrlAction) => {
    ctrl(a);
    close();
  };

  return (
    <>
      <button className="btn btn-ghost h-10 w-10 shrink-0" onClick={() => setOpen(true)} aria-label={t(lang, 'menu')}>
        <Menu size={20} />
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60" onClick={close}>
          <div
            className="anim-rise flex max-h-[85dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-3xl bg-slate-900 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-xl font-extrabold">{t(lang, 'menu')}</div>
              <button className="btn btn-ghost h-10 w-10" onClick={close} aria-label={t(lang, 'close')}>
                <X size={20} />
              </button>
            </div>

            {isLeader && inGame && (
              <>
                <button
                  className={`btn w-full py-3 text-lg ${confirm === 'end' ? 'bg-rose-500 text-white' : 'btn-primary'}`}
                  onClick={() => (confirm === 'end' ? run({ k: 'end' }) : setConfirm('end'))}
                >
                  <Flag size={18} /> {confirm === 'end' ? t(lang, 'tapAgainEnd') : t(lang, 'endGame')}
                </button>
                <button className="btn btn-ghost w-full py-3 text-lg" onClick={() => run({ k: 'lobby' })}>
                  <Home size={18} /> {t(lang, 'backToLobby')}
                </button>
              </>
            )}
            {isLeader && state.phase === 'final' && (
              <button className="btn btn-ghost w-full py-3 text-lg" onClick={() => run({ k: 'lobby' })}>
                <Home size={18} /> {t(lang, 'backToLobby')}
              </button>
            )}

            {isLeader && (
              <div className="card p-3">
                <div className="mb-2 text-xs font-bold tracking-wide text-white/60 uppercase">{t(lang, 'giveLeader')}</div>
                {others.length === 0 ? (
                  <div className="text-white/60">{t(lang, 'noOneElse')}</div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {others.map((p) => (
                      <button key={p.id} className="btn btn-ghost w-full justify-start py-2" onClick={() => run({ k: 'leader', pid: p.id })}>
                        <Avatar player={p} size={30} /> <span className="flex-1 truncate text-start text-lg font-bold">{p.name}</span>
                        <Crown size={16} className="text-amber-300" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              className={`btn w-full py-3 text-lg ${confirm === 'leave' ? 'bg-rose-500 text-white' : 'btn-ghost'}`}
              onClick={() => (confirm === 'leave' ? (close(), onLeave()) : setConfirm('leave'))}
            >
              <LogOut size={18} /> {confirm === 'leave' ? t(lang, 'tapAgainLeave') : t(lang, 'leaveGame')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
