import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { hostReducer, newGame, type HostAction } from '../game/hostReducer';
import { COLLECT_MS, DRAW_MS } from '../game/settings';
import type { GameState, Lang, PlayerMsg } from '../game/types';
import { Validator, type WordBank } from '../game/validate';
import { makeId, makeRoomCode } from '../lib/ids';
import { openRoom, type ConnStatus, type Room } from '../lib/room';
import { sound } from '../lib/sound';
import { pingServer } from '../lib/supabase';

const STORE = 'ihs:host';

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const s = JSON.parse(raw) as GameState;
      if (s?.code && s.settings) return { ...s, players: s.players.map((p) => ({ ...p, connected: false })) };
    }
  } catch {
    /* ignore */
  }
  return newGame(makeRoomCode());
}

const banks: Partial<Record<Lang, Promise<WordBank>>> = {};
function loadBank(lang: Lang): Promise<WordBank> {
  banks[lang] ??= (lang === 'ar' ? import('../data/words/ar') : lang === 'sv' ? import('../data/words/sv') : import('../data/words/en')).then(
    (m) => m.default,
  );
  return banks[lang]!;
}

export function useHost() {
  const [state, dispatch] = useReducer(hostReducer, undefined, loadState);
  const [status, setStatus] = useState<ConnStatus>('connecting');
  const [offlineSince, setOfflineSince] = useState<number | null>(null);
  const roomRef = useRef<Room | null>(null);
  const stateRef = useRef(state);
  const epoch = useRef(makeId());
  const validators = useRef<Partial<Record<Lang, Validator>>>({});
  // Presence updates arrive in batches (seconds late), so anyone we heard from recently also counts as online.
  const presenceKeys = useRef<string[]>([]);
  const lastHeard = useRef<Record<string, number>>({});
  stateRef.current = state;

  const syncPresence = useCallback(() => {
    const now = Date.now();
    const ids = new Set(presenceKeys.current.filter((k) => k !== 'host'));
    for (const [pid, at] of Object.entries(lastHeard.current)) if (now - at < 8000) ids.add(pid);
    dispatch({ type: 'presence', ids: [...ids] });
  }, []);

  const broadcast = useCallback(() => {
    roomRef.current?.send('h', { t: 'state', epoch: epoch.current, state: stateRef.current });
  }, []);

  // Realtime room.
  useEffect(() => {
    pingServer();
    const room = openRoom({
      code: state.code,
      key: 'host',
      onMessage: (event, payload) => {
        if (event !== 'p') return;
        const msg = payload as PlayerMsg;
        if (!msg || typeof msg !== 'object' || !('t' in msg) || !msg.pid) return;
        if (msg.t === 'hello' && !stateRef.current.players.some((p) => p.id === msg.pid)) sound.join();
        if (msg.t !== 'leave') lastHeard.current[msg.pid] = Date.now();
        if (msg.t === 'ctrl') {
          sound.unlock();
          dispatch({ type: 'ctrl', pid: msg.pid, a: msg.a, now: Date.now(), rand: Math.random() });
        } else dispatch({ type: 'msg', msg, now: Date.now() });
        if (msg.t !== 'leave') syncPresence();
        if (msg.t === 'sync' || msg.t === 'hello') setTimeout(broadcast, 50);
      },
      onPresence: (keys) => {
        presenceKeys.current = keys;
        syncPresence();
      },
      onStatus: (s) => {
        setStatus(s);
        setOfflineSince((prev) => (s === 'online' ? null : (prev ?? Date.now())));
      },
      onJoined: () => broadcast(),
    });
    roomRef.current = room;
    return () => {
      room.close();
      roomRef.current = null;
    };
  }, [state.code, broadcast, syncPresence]);
  useEffect(() => {
    const id = window.setInterval(syncPresence, 3000);
    return () => window.clearInterval(id);
  }, [syncPresence]);

  // Share every change, save it, and send a heartbeat so late phones catch up.
  useEffect(() => {
    broadcast();
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, broadcast]);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (stateRef.current.players.some((p) => p.connected)) broadcast();
    }, 8000);
    const ping = window.setInterval(pingServer, 6 * 3600 * 1000);
    return () => {
      window.clearInterval(id);
      window.clearInterval(ping);
    };
  }, [broadcast]);

  // If the party leader's phone is gone for a while, the next player takes over.
  const leader = state.players.find((p) => p.id === state.leaderId);
  const leaderOffline = !!leader && !leader.connected;
  useEffect(() => {
    if (!leaderOffline) return;
    const id = window.setTimeout(() => dispatch({ type: 'pickLeader' }), 20000);
    return () => window.clearTimeout(id);
  }, [leaderOffline, state.leaderId]);

  // Preload the word list for the chosen language.
  useEffect(() => {
    const lang = state.settings.lang;
    loadBank(lang).then((bank) => {
      validators.current[lang] ??= new Validator(lang, bank);
    });
  }, [state.settings.lang]);

  // Phase timers.
  const { phase } = state;
  const round = state.round;
  useEffect(() => {
    if (phase !== 'draw' || !round) return;
    const wait = Math.max(300, DRAW_MS - (Date.now() - round.startedAt));
    const id = window.setTimeout(() => dispatch({ type: 'begin', now: Date.now() }), wait);
    return () => window.clearTimeout(id);
  }, [phase, round?.index, round?.startedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== 'round' || !round?.endsAt) return;
    const id = window.setTimeout(() => dispatch({ type: 'stop', now: Date.now() }), Math.max(0, round.endsAt - Date.now()));
    return () => window.clearTimeout(id);
  }, [phase, round?.endsAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const finishCollect = useCallback(async () => {
    const s = stateRef.current;
    if (s.phase !== 'collect') return;
    const lang = s.settings.lang;
    if (!validators.current[lang]) validators.current[lang] = new Validator(lang, await loadBank(lang));
    const v = validators.current[lang]!;
    const placeMode = s.settings.placeMode;
    dispatch({ type: 'finishCollect', validate: (cat, letter, raw) => v.check(cat, placeMode, letter, raw) });
  }, []);

  useEffect(() => {
    if (phase !== 'collect' || !round) return;
    sound.stop();
    const id = window.setTimeout(finishCollect, Math.max(0, COLLECT_MS - (Date.now() - (round.stoppedAt ?? Date.now()))));
    return () => window.clearTimeout(id);
  }, [phase, round?.index]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== 'collect' || !round) return;
    const connected = new Set(state.players.filter((p) => p.connected).map((p) => p.id));
    const waiting = round.participants.filter((pid) => connected.has(pid) && !round.collected[pid]);
    if (!waiting.length) {
      const id = window.setTimeout(finishCollect, 600);
      return () => window.clearTimeout(id);
    }
  }, [phase, round, state.players, finishCollect]);

  const act = useCallback((a: HostAction) => dispatch(a), []);

  const newRoom = useCallback(() => {
    dispatch({ type: 'replace', state: { ...newGame(makeRoomCode(), stateRef.current.settings), rev: stateRef.current.rev + 1 } });
  }, []);

  const [serverTrouble, setServerTrouble] = useState(false);
  useEffect(() => {
    if (offlineSince === null) {
      setServerTrouble(false);
      return;
    }
    const id = window.setTimeout(() => setServerTrouble(true), Math.max(0, 10000 - (Date.now() - offlineSince)));
    return () => window.clearTimeout(id);
  }, [offlineSince]);

  return { state, act, status, serverTrouble, newRoom };
}
