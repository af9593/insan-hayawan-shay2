import { useCallback, useEffect, useRef, useState } from 'react';
import type { Answers, CtrlAction, GameState, PlayerMsg } from '../game/types';
import { makeId } from '../lib/ids';
import { openRoom, type ConnStatus, type Room } from '../lib/room';

export interface Identity {
  pid: string;
  name: string;
  avatar: string;
}

const ID_STORE = 'ihs:me';

export function loadIdentity(): Identity {
  try {
    const raw = localStorage.getItem(ID_STORE);
    if (raw) {
      const me = JSON.parse(raw) as Identity;
      if (me.pid) return me;
    }
  } catch {
    /* ignore */
  }
  const me = { pid: makeId(), name: '', avatar: '' };
  localStorage.setItem(ID_STORE, JSON.stringify(me));
  return me;
}

export function saveIdentity(me: Identity) {
  localStorage.setItem(ID_STORE, JSON.stringify(me));
}

const ansKey = (code: string, round: number, letter: string) => `ihs:ans:${code}:${round}:${letter}`;

export function usePlayer(code: string, me: Identity, ready: boolean) {
  const [state, setState] = useState<GameState | null>(null);
  const [status, setStatus] = useState<ConnStatus>('connecting');
  const [hostHere, setHostHere] = useState(true);
  const [answers, setAnswers] = useState<Answers>({});
  const roomRef = useRef<Room | null>(null);
  const meRef = useRef(me);
  const readyRef = useRef(ready);
  const last = useRef<{ epoch: string; rev: number }>({ epoch: '', rev: 0 });
  const stateRef = useRef<GameState | null>(null);
  const answersRef = useRef(answers);
  const sentAnswers = useRef<string>('');
  const lastHello = useRef(0);
  const left = useRef(false);
  meRef.current = me;
  readyRef.current = ready;
  answersRef.current = answers;

  const send = useCallback((msg: PlayerMsg) => roomRef.current?.send('p', msg), []);

  const hello = useCallback(() => {
    if (!readyRef.current || left.current) return;
    lastHello.current = Date.now();
    const m = meRef.current;
    send({ t: 'hello', pid: m.pid, name: m.name, avatar: m.avatar });
  }, [send]);

  useEffect(() => {
    const room = openRoom({
      code,
      key: me.pid,
      onMessage: (event, payload) => {
        if (event !== 'h') return;
        const p = payload as { t: string; epoch: string; state: GameState };
        if (p?.t !== 'state' || !p.state) return;
        if (p.epoch === last.current.epoch && p.state.rev < last.current.rev) return;
        last.current = { epoch: p.epoch, rev: p.state.rev };
        stateRef.current = p.state;
        setState(p.state);
        // The TV forgot us (new room, restarted): say hello again.
        if (readyRef.current && !p.state.players.some((pl) => pl.id === meRef.current.pid) && Date.now() - lastHello.current > 3000) hello();
      },
      onPresence: (keys) => setHostHere(keys.includes('host')),
      onStatus: setStatus,
      onJoined: () => {
        send({ t: 'sync', pid: meRef.current.pid });
        hello();
      },
    });
    roomRef.current = room;
    return () => {
      room.close();
      roomRef.current = null;
    };
  }, [code, me.pid, hello, send]);

  // Say hello as soon as the player has picked a name (or changes it).
  useEffect(() => {
    if (ready) hello();
  }, [ready, me.name, me.avatar, hello]);

  // Restore in-progress answers for the current round (after a refresh).
  const round = state?.round;
  const roundTag = round ? `${round.index}:${round.letter}` : '';
  useEffect(() => {
    if (!round) return;
    try {
      const raw = localStorage.getItem(ansKey(code, round.index, round.letter));
      setAnswers(raw ? JSON.parse(raw) : {});
    } catch {
      setAnswers({});
    }
    sentAnswers.current = '';
  }, [code, roundTag]); // eslint-disable-line react-hooks/exhaustive-deps

  const amIn = !!state && !!round && round.participants.includes(me.pid);

  const updateAnswers = useCallback(
    (next: Answers) => {
      const s = stateRef.current;
      if (!s || s.phase !== 'round' || !s.round) return;
      setAnswers(next);
      localStorage.setItem(ansKey(code, s.round.index, s.round.letter), JSON.stringify(next));
      const filled = s.settings.categories.filter((c) => (next[c.id] ?? '').trim()).length;
      send({ t: 'progress', pid: meRef.current.pid, round: s.round.index, filled });
    },
    [code, send],
  );

  const done = useCallback(() => {
    const s = stateRef.current;
    if (!s || s.phase !== 'round' || !s.round) return;
    sentAnswers.current = roundTag;
    send({ t: 'done', pid: meRef.current.pid, round: s.round.index, answers: answersRef.current });
  }, [send, roundTag]);

  // When the round stops, hand in whatever we have (again on every state until the TV has it).
  useEffect(() => {
    if (!state || !round || state.phase !== 'collect' || !amIn) return;
    if (round.collected[me.pid]) return;
    send({ t: 'answers', pid: me.pid, round: round.index, answers: answersRef.current });
    sentAnswers.current = roundTag;
  }, [state, round, amIn, me.pid, send, roundTag]);

  const vote = useCallback(
    (target: string, cat: string, yes: boolean) => {
      const s = stateRef.current;
      if (!s?.round) return;
      send({ t: 'vote', pid: meRef.current.pid, round: s.round.index, target, cat, yes });
    },
    [send],
  );

  const leave = useCallback(() => {
    left.current = true;
    send({ t: 'leave', pid: meRef.current.pid });
    // Give the message a moment to go out before the channel closes.
    window.setTimeout(() => (location.hash = '#/join'), 700);
  }, [send]);
  const ctrl = useCallback((a: CtrlAction) => send({ t: 'ctrl', pid: meRef.current.pid, a }), [send]);

  return { state, status, hostHere, answers, updateAnswers, done, vote, amIn, leave, ctrl };
}
