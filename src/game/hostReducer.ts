import { scoreCells, sumRow } from './scoring';
import { ALL_LETTERS, defaultSettings, MAX_ROUNDS, PLAYER_COLORS, TIMER_OPTIONS } from './settings';
import type { Category, Cell, CtrlAction, GameState, Lang, Player, PlayerMsg, Settings } from './types';

export type ValidateFn = (cat: Category, letter: string, raw: string) => Cell;

export type HostAction =
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'presence'; ids: string[] }
  | { type: 'msg'; msg: PlayerMsg; now: number }
  | { type: 'remove'; pid: string }
  | { type: 'start'; now: number; rand: number }
  | { type: 'begin'; now: number }
  | { type: 'stop'; now: number }
  | { type: 'finishCollect'; validate: ValidateFn }
  | { type: 'override'; pid: string; cat: string; value: boolean | undefined }
  | { type: 'review'; delta: number }
  | { type: 'next'; now: number; rand: number }
  | { type: 'end' }
  | { type: 'lobby' }
  | { type: 'ctrl'; pid: string; a: CtrlAction; now: number; rand: number }
  | { type: 'pickLeader' }
  | { type: 'replace'; state: GameState };

export function newGame(code: string, settings?: Settings): GameState {
  return { code, phase: 'lobby', settings: settings ?? defaultSettings(), players: [], usedLetters: [], history: [], rev: 1 };
}

export function totals(state: GameState): Record<string, number> {
  const t: Record<string, number> = {};
  for (const p of state.players) t[p.id] = 0;
  for (const r of state.history) for (const [pid, pts] of Object.entries(r.points)) t[pid] = (t[pid] ?? 0) + pts;
  return t;
}

export function liveRoundPoints(state: GameState) {
  const r = state.round;
  if (!r?.cells) return {} as Record<string, Record<string, number>>;
  return scoreCells(r.cells, state.settings.categories, state.settings.scoring);
}

function applyToSameAnswer(
  cells: Record<string, Record<string, Cell>>,
  cat: string,
  key: string,
  fn: (c: Cell) => Cell,
): Record<string, Record<string, Cell>> {
  let changed = false;
  const out: Record<string, Record<string, Cell>> = {};
  for (const [pid, row] of Object.entries(cells)) {
    const c = row[cat];
    if (c && c.key === key) {
      const n = fn(c);
      if (n !== c) {
        changed = true;
        out[pid] = { ...row, [cat]: n };
        continue;
      }
    }
    out[pid] = row;
  }
  return changed ? out : cells;
}

const LANGS: Lang[] = ['en', 'sv', 'ar'];

/** Settings arrive from a phone: keep only sane values. */
export function sanitizePatch(patch: Partial<Settings>, cur: Settings): Partial<Settings> {
  const out: Partial<Settings> = {};
  if (patch.lang && LANGS.includes(patch.lang)) out.lang = patch.lang;
  if (patch.placeMode === 'country' || patch.placeMode === 'countryOrCity') out.placeMode = patch.placeMode;
  if (patch.scoring === 'classic' || patch.scoring === 'cancel') out.scoring = patch.scoring;
  if (typeof patch.rounds === 'number') out.rounds = Math.max(1, Math.min(MAX_ROUNDS, Math.round(patch.rounds)));
  if (typeof patch.timer === 'number' && TIMER_OPTIONS.includes(patch.timer)) out.timer = patch.timer;
  if (Array.isArray(patch.categories)) {
    const cats = patch.categories
      .filter((c) => c && typeof c.id === 'string')
      .slice(0, 8)
      .map((c) => (c.builtin ? { id: c.builtin, builtin: c.builtin } : { id: String(c.id).slice(0, 30), label: String(c.label ?? '').trim().slice(0, 20) }))
      .filter((c) => c.builtin || c.label);
    if (cats.length) out.categories = cats;
  }
  if (patch.letters && typeof patch.letters === 'object') {
    const letters = { ...cur.letters };
    for (const l of LANGS) {
      const list = patch.letters[l];
      if (Array.isArray(list)) {
        const ok = ALL_LETTERS[l].filter((x) => list.includes(x));
        if (ok.length >= 3) letters[l] = ok;
      }
    }
    out.letters = letters;
  }
  return out;
}

/** Keep a valid leader: the earliest-joined player still in the room, preferring connected ones. */
function ensureLeader(state: GameState): GameState {
  if (state.leaderId && state.players.some((p) => p.id === state.leaderId)) return state;
  const byJoin = [...state.players].sort((a, b) => a.joinedAt - b.joinedAt);
  const leader = byJoin.find((p) => p.connected) ?? byJoin[0];
  if (leader?.id === state.leaderId) return state;
  return { ...state, leaderId: leader?.id };
}

function ctrlToAction(a: CtrlAction, now: number, rand: number): HostAction | null {
  switch (a.k) {
    case 'settings':
      return { type: 'settings', patch: a.patch };
    case 'start':
      return { type: 'start', now, rand };
    case 'stop':
      return { type: 'stop', now };
    case 'review':
      return { type: 'review', delta: a.delta > 0 ? 1 : -1 };
    case 'override':
      return { type: 'override', pid: a.pid, cat: a.cat, value: a.value };
    case 'next':
      return { type: 'next', now, rand };
    case 'end':
      return { type: 'end' };
    case 'lobby':
      return { type: 'lobby' };
    case 'remove':
      return { type: 'remove', pid: a.pid };
    default:
      return null;
  }
}

function drawLetter(state: GameState, now: number, rand: number): GameState {
  const all = state.settings.letters[state.settings.lang];
  let pool = all.filter((l) => !state.usedLetters.includes(l));
  let used = state.usedLetters;
  if (!pool.length) {
    pool = all;
    used = [];
  }
  const letter = pool[Math.min(pool.length - 1, Math.floor(rand * pool.length))];
  const participants = state.players.filter((p) => p.connected).map((p) => p.id);
  return {
    ...state,
    phase: 'draw',
    usedLetters: [...used, letter],
    round: {
      index: state.history.length + 1,
      letter,
      startedAt: now,
      participants,
      progress: {},
      collected: {},
      reviewIndex: 0,
    },
  };
}

function upsertPlayer(state: GameState, msg: Extract<PlayerMsg, { t: 'hello' }>, now: number): GameState {
  const name = msg.name.trim().slice(0, 16) || '?';
  const existing = state.players.find((p) => p.id === msg.pid);
  let players: Player[];
  if (existing) {
    players = state.players.map((p) => (p.id === msg.pid ? { ...p, name, avatar: msg.avatar, connected: true } : p));
  } else {
    const used = new Set(state.players.map((p) => p.color));
    const color = PLAYER_COLORS.find((c) => !used.has(c)) ?? PLAYER_COLORS[state.players.length % PLAYER_COLORS.length];
    players = [...state.players, { id: msg.pid, name, avatar: msg.avatar, color, connected: true, joinedAt: now }];
  }
  let round = state.round;
  if (round && state.phase === 'round' && !round.participants.includes(msg.pid)) {
    round = { ...round, participants: [...round.participants, msg.pid] };
  }
  return { ...state, players, round };
}

function handleMsg(state: GameState, msg: PlayerMsg, now: number): GameState {
  const r = state.round;
  switch (msg.t) {
    case 'hello':
      return upsertPlayer(state, msg, now);
    case 'leave':
      return { ...state, players: state.players.filter((p) => p.id !== msg.pid) };
    case 'progress':
      if (state.phase !== 'round' || !r || r.index !== msg.round || r.progress[msg.pid] === msg.filled) return state;
      return { ...state, round: { ...r, progress: { ...r.progress, [msg.pid]: msg.filled } } };
    case 'done':
      if (state.phase !== 'round' || !r || r.index !== msg.round || !r.participants.includes(msg.pid)) return state;
      return {
        ...state,
        phase: 'collect',
        round: { ...r, stoppedBy: msg.pid, stoppedAt: now, collected: { ...r.collected, [msg.pid]: msg.answers } },
      };
    case 'answers':
      if (!r || r.index !== msg.round || !r.participants.includes(msg.pid)) return state;
      if (state.phase === 'collect') {
        if (r.collected[msg.pid]) return state;
        return { ...state, round: { ...r, collected: { ...r.collected, [msg.pid]: msg.answers } } };
      }
      return state;
    case 'vote': {
      if (state.phase !== 'review' || !r?.cells || r.index !== msg.round || msg.target === msg.pid) return state;
      const cell = r.cells[msg.target]?.[msg.cat];
      if (!cell || cell.auto !== 'unknown') return state;
      // You can't vote on an answer you gave yourself.
      if (r.cells[msg.pid]?.[msg.cat]?.key === cell.key) return state;
      const cells = applyToSameAnswer(r.cells, msg.cat, cell.key, (c) =>
        c.auto === 'unknown' && c.votes[msg.pid] !== msg.yes ? { ...c, votes: { ...c.votes, [msg.pid]: msg.yes } } : c,
      );
      return cells === r.cells ? state : { ...state, round: { ...r, cells } };
    }
    case 'sync':
    case 'ctrl':
      return state;
  }
}

function reduce(state: GameState, a: HostAction): GameState {
  switch (a.type) {
    case 'replace':
      return a.state;
    case 'settings':
      if (state.phase !== 'lobby' && state.phase !== 'final') return state;
      return { ...state, settings: { ...state.settings, ...sanitizePatch(a.patch, state.settings) } };
    case 'ctrl': {
      const c = a.a;
      if (!a.pid || a.pid !== state.leaderId || !c) return state;
      if (c.k === 'leader') return state.players.some((p) => p.id === c.pid) ? { ...state, leaderId: c.pid } : state;
      if (c.k === 'remove' && c.pid === a.pid) return state;
      const mapped = ctrlToAction(c, a.now, a.rand);
      return mapped ? reduce(state, mapped) : state;
    }
    case 'pickLeader': {
      const cur = state.players.find((p) => p.id === state.leaderId);
      if (cur?.connected) return state;
      const next = [...state.players].sort((x, y) => x.joinedAt - y.joinedAt).find((p) => p.connected);
      return next ? { ...state, leaderId: next.id } : state;
    }
    case 'presence': {
      const ids = new Set(a.ids);
      let changed = false;
      const players = state.players.map((p) => {
        const c = ids.has(p.id);
        if (c === p.connected) return p;
        changed = true;
        return { ...p, connected: c };
      });
      return changed ? { ...state, players } : state;
    }
    case 'msg':
      return handleMsg(state, a.msg, a.now);
    case 'remove':
      return { ...state, players: state.players.filter((p) => p.id !== a.pid) };
    case 'start':
      if (state.phase !== 'lobby' && state.phase !== 'final') return state;
      return drawLetter({ ...state, history: [], usedLetters: [] }, a.now, a.rand);
    case 'begin': {
      if (state.phase !== 'draw' || !state.round) return state;
      const t = state.settings.timer;
      // Anyone who joined while the letter was spinning plays too.
      const participants = Array.from(new Set([...state.round.participants, ...state.players.filter((p) => p.connected).map((p) => p.id)]));
      return { ...state, phase: 'round', round: { ...state.round, participants, startedAt: a.now, endsAt: t ? a.now + t * 1000 : undefined } };
    }
    case 'stop':
      if (state.phase !== 'round' || !state.round) return state;
      return { ...state, phase: 'collect', round: { ...state.round, stoppedAt: a.now } };
    case 'finishCollect': {
      const r = state.round;
      if (state.phase !== 'collect' || !r) return state;
      const cells: Record<string, Record<string, Cell>> = {};
      const alive = new Set(state.players.map((p) => p.id));
      for (const pid of r.participants) {
        if (!alive.has(pid)) continue;
        cells[pid] = {};
        for (const cat of state.settings.categories) {
          cells[pid][cat.id] = a.validate(cat, r.letter, r.collected[pid]?.[cat.id] ?? '');
        }
      }
      return { ...state, phase: 'review', round: { ...r, cells, reviewIndex: 0 } };
    }
    case 'override': {
      const r = state.round;
      const cell = r?.cells?.[a.pid]?.[a.cat];
      if (state.phase !== 'review' || !r?.cells || !cell) return state;
      // Identical answers share the host's decision (empty answers are each their own).
      const cells = cell.key
        ? applyToSameAnswer(r.cells, a.cat, cell.key, (c) => ({ ...c, override: a.value }))
        : { ...r.cells, [a.pid]: { ...r.cells[a.pid], [a.cat]: { ...cell, override: a.value } } };
      return { ...state, round: { ...r, cells } };
    }
    case 'review': {
      const r = state.round;
      if (state.phase !== 'review' || !r?.cells) return state;
      const idx = r.reviewIndex + a.delta;
      if (idx < 0) return state;
      if (idx >= state.settings.categories.length) {
        const pts = liveRoundPoints(state);
        const points: Record<string, number> = {};
        for (const pid of Object.keys(r.cells)) points[pid] = sumRow(pts[pid]);
        return { ...state, phase: 'scores', history: [...state.history, { letter: r.letter, points }] };
      }
      return { ...state, round: { ...r, reviewIndex: idx } };
    }
    case 'next':
      if (state.phase !== 'scores') return state;
      if (state.history.length >= state.settings.rounds) return { ...state, phase: 'final' };
      return drawLetter(state, a.now, a.rand);
    case 'end':
      if (state.phase === 'lobby') return state;
      return { ...state, phase: 'final', round: state.phase === 'scores' ? state.round : undefined };
    case 'lobby':
      return { ...state, phase: 'lobby', round: undefined, history: [], usedLetters: [] };
  }
}

export function hostReducer(state: GameState, a: HostAction): GameState {
  const next = ensureLeader(reduce(state, a));
  if (next === state || a.type === 'replace') return next;
  return { ...next, rev: state.rev + 1 };
}
