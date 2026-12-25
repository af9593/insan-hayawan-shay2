import { Pencil, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Lang } from '../game/types';
import { isRtl, t } from '../i18n';
import { ranked } from '../host/Scores';
import { Avatar, Logo, Screen, Spinner } from '../ui/common';
import { CodeEntry, ProfileScreen } from './JoinScreens';
import { LeaderLobby, LeaderReview, LeaderScoreButtons } from './LeaderViews';
import { PlayerMenu } from './PlayerMenu';
import { RoundForm, VotePanel } from './PlayerRound';
import { loadIdentity, saveIdentity, usePlayer, type Identity } from './usePlayer';

export function guessLang(): Lang {
  const saved = localStorage.getItem('ihs:lang') as Lang | null;
  if (saved === 'ar' || saved === 'sv' || saved === 'en') return saved;
  const n = (navigator.language || 'en').slice(0, 2);
  return n === 'ar' ? 'ar' : n === 'sv' ? 'sv' : 'en';
}

function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const req = () => {
      navigator.wakeLock
        .request('screen')
        .then((l) => (lock = l))
        .catch(() => undefined);
    };
    req();
    const onVis = () => document.visibilityState === 'visible' && req();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      lock?.release().catch(() => undefined);
    };
  }, [active]);
}

export default function PlayerApp({ code }: { code?: string }) {
  if (!code) {
    const lang = guessLang();
    return (
      <Screen dir={isRtl(lang) ? 'rtl' : 'ltr'}>
        <CodeEntry lang={lang} />
      </Screen>
    );
  }
  return <PlayerGame code={code} />;
}

function PlayerGame({ code }: { code: string }) {
  const [me, setMe] = useState<Identity>(loadIdentity);
  const [editing, setEditing] = useState(false);
  const ready = !!me.name && !!me.avatar && !editing;
  const g = usePlayer(code, me, ready);
  const { state } = g;
  const lang: Lang = state?.settings.lang ?? guessLang();
  const [waitedLong, setWaitedLong] = useState(false);

  useEffect(() => {
    if (state) localStorage.setItem('ihs:lang', state.settings.lang);
  }, [state?.settings.lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const id = window.setTimeout(() => setWaitedLong(true), 7000);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = isRtl(lang) ? 'rtl' : 'ltr';
  }, [lang]);
  useWakeLock(ready);

  const dir = isRtl(lang) ? 'rtl' : 'ltr';

  if (!ready) {
    return (
      <Screen dir={dir}>
        <ProfileScreen
          lang={lang}
          initialName={me.name}
          initialAvatar={me.avatar}
          takenAvatars={(state?.players ?? []).filter((p) => p.id !== me.pid).map((p) => p.avatar)}
          onSave={(name, avatar) => {
            const next = { ...me, name, avatar };
            saveIdentity(next);
            setMe(next);
            setEditing(false);
          }}
        />
      </Screen>
    );
  }

  const banner =
    g.status !== 'online' ? (
      <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-rose-500 py-1 text-sm font-bold">
        <WifiOff size={16} /> {t(lang, 'connecting')}
      </div>
    ) : !g.hostHere && state ? (
      <div className="fixed inset-x-0 top-0 z-50 bg-amber-500 py-1 text-center text-sm font-bold text-black">{t(lang, 'tvMissing')}</div>
    ) : null;

  if (!state) {
    return (
      <Screen dir={dir} className="flex h-[100dvh] flex-col items-center justify-center gap-5 p-6 text-center">
        {banner}
        <Logo size="sm" />
        <Spinner />
        <div className="text-xl text-white/80">{waitedLong ? t(lang, 'tvMissing') : t(lang, 'connecting')}</div>
        <div className="text-4xl font-extrabold tracking-widest text-amber-300" dir="ltr">
          {code}
        </div>
      </Screen>
    );
  }

  const self = state.players.find((p) => p.id === me.pid);
  const avatarP = self ?? { avatar: me.avatar, color: '#f59e0b' };
  const phase = state.phase;
  const r = state.round;
  const isLeader = state.leaderId === me.pid;
  const leader = state.players.find((p) => p.id === state.leaderId);

  const menu = <PlayerMenu state={state} myId={me.pid} ctrl={g.ctrl} onLeave={g.leave} />;
  let headerHasMenu = true;
  let body: React.ReactNode;
  if ((phase === 'round' || phase === 'collect') && g.amIn) {
    body = (
      <RoundForm
        state={state}
        answers={g.answers}
        onChange={g.updateAnswers}
        onDone={g.done}
        locked={phase === 'collect'}
        myId={me.pid}
        onStop={isLeader ? () => g.ctrl({ k: 'stop' }) : undefined}
        menu={menu}
      />
    );
  } else if (phase === 'lobby' && isLeader) {
    body = <LeaderLobby state={state} myId={me.pid} ctrl={g.ctrl} onEdit={() => setEditing(true)} menu={menu} />;
  } else if (phase === 'review' && isLeader) {
    body = <LeaderReview state={state} ctrl={g.ctrl} menu={menu} />;
  } else if (phase === 'review' && r?.cells?.[me.pid]) {
    body = <VotePanel state={state} myId={me.pid} onVote={g.vote} menu={menu} />;
  } else if (phase === 'lobby') {
    headerHasMenu = false;
    body = (
      <Center>
        <Avatar player={avatarP} size={110} />
        <div className="flex items-center gap-2 text-4xl font-extrabold">
          {me.name}
          <button className="btn btn-ghost h-9 w-9" onClick={() => setEditing(true)} aria-label={t(lang, 'edit')}>
            <Pencil size={16} />
          </button>
        </div>
        <div className="text-3xl font-extrabold text-green-300">{t(lang, 'youreIn')}</div>
        <div className="text-lg text-white/70">{leader ? `👑 ${t(lang, 'leaderChoosing', { name: leader.name })}` : t(lang, 'waitHost')}</div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {state.players
            .filter((p) => p.id !== me.pid && p.connected)
            .map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-full bg-white/10 py-1 ps-1 pe-3">
                <Avatar player={p} size={30} /> <span className="font-bold">{p.name}</span>
              </div>
            ))}
        </div>
      </Center>
    );
  } else if (phase === 'draw') {
    headerHasMenu = false;
    body = (
      <Center>
        <div className="anim-wobble text-8xl">📺</div>
        <div className="text-3xl font-extrabold">{t(lang, 'lookTv')}</div>
        <div className="text-xl text-white/70">{t(lang, 'getReady')}</div>
      </Center>
    );
  } else if (phase === 'scores' || phase === 'final') {
    headerHasMenu = false;
    const list = ranked(state);
    const mineRank = list.find((x) => x.p.id === me.pid);
    const lastPts = state.history[state.history.length - 1]?.points[me.pid];
    body = (
      <Center>
        <Avatar player={avatarP} size={90} />
        {phase === 'final' && mineRank?.rank === 1 && <div className="text-6xl">🏆</div>}
        <div className="text-xl text-white/70">
          {t(lang, 'place')} <span className="text-4xl font-extrabold text-white">{mineRank?.rank ?? '–'}</span> / {list.length}
        </div>
        <div className="text-lg text-white/70">{t(lang, 'yourScore')}</div>
        <div className="text-7xl font-extrabold text-amber-300" dir="ltr">
          {mineRank?.total ?? 0}
        </div>
        {phase === 'scores' && lastPts !== undefined && (
          <div className="text-3xl font-extrabold text-green-300" dir="ltr">
            +{lastPts}
          </div>
        )}
        {isLeader ? <LeaderScoreButtons state={state} ctrl={g.ctrl} /> : <div className="mt-4 text-lg text-white/60">{t(lang, 'lookTv')}</div>}
      </Center>
    );
  } else {
    // Joined in the middle of a round.
    headerHasMenu = false;
    body = (
      <Center>
        <Avatar player={avatarP} size={90} />
        <div className="text-2xl font-extrabold">{t(lang, 'nextRoundSoon')}</div>
        <div className="text-lg text-white/70">{t(lang, 'lookTv')}</div>
      </Center>
    );
  }

  return (
    <Screen dir={dir} className="h-[100dvh] overflow-hidden">
      {banner}
      {body}
      {!headerHasMenu && <div className="fixed end-3 top-3 z-40">{menu}</div>}
    </Screen>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="anim-rise flex h-[100dvh] flex-col items-center justify-center gap-3 p-6 text-center">{children}</div>;
}
