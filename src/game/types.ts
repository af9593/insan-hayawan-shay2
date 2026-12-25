export type Lang = 'en' | 'sv' | 'ar';
export type BuiltinCat = 'name' | 'animal' | 'plant' | 'thing' | 'place';
export type ScoringMode = 'classic' | 'cancel';
export type PlaceMode = 'country' | 'countryOrCity';

export interface Category {
  id: string;
  builtin?: BuiltinCat;
  /** Label for custom categories (typed by the host). */
  label?: string;
}

export interface Settings {
  lang: Lang;
  categories: Category[];
  placeMode: PlaceMode;
  scoring: ScoringMode;
  rounds: number;
  /** Seconds per round, 0 = no timer. */
  timer: number;
  /** Letters per language that may be drawn. */
  letters: Record<Lang, string[]>;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  connected: boolean;
  joinedAt: number;
}

export type Verdict = 'valid' | 'unknown' | 'invalid';

export interface Cell {
  raw: string;
  /** Key used to detect identical answers. */
  key: string;
  auto: Verdict;
  /** Why it is invalid, if it is. */
  reason?: 'empty' | 'letter' | 'short';
  /** Host decision that beats everything else. */
  override?: boolean;
  /** voterId -> accept? */
  votes: Record<string, boolean>;
}

export type Answers = Record<string, string>; // catId -> text

export interface RoundState {
  index: number; // 1-based
  letter: string;
  startedAt: number;
  endsAt?: number;
  participants: string[];
  progress: Record<string, number>;
  stoppedBy?: string;
  stoppedAt?: number;
  collected: Record<string, Answers>;
  cells?: Record<string, Record<string, Cell>>; // pid -> catId -> cell
  reviewIndex: number;
}

export type Phase = 'lobby' | 'draw' | 'round' | 'collect' | 'review' | 'scores' | 'final';

export interface RoundResult {
  letter: string;
  points: Record<string, number>;
}

export interface GameState {
  code: string;
  phase: Phase;
  settings: Settings;
  players: Player[];
  usedLetters: string[];
  round?: RoundState;
  history: RoundResult[];
  /** The party leader controls the game from their phone (first player to join). */
  leaderId?: string;
  /** Bumped on every change so phones can ignore stale states. */
  rev: number;
}

/** What the party leader can do from their phone. */
export type CtrlAction =
  | { k: 'settings'; patch: Partial<Settings> }
  | { k: 'start' }
  | { k: 'stop' }
  | { k: 'review'; delta: number }
  | { k: 'override'; pid: string; cat: string; value: boolean | undefined }
  | { k: 'next' }
  | { k: 'end' }
  | { k: 'lobby' }
  | { k: 'remove'; pid: string }
  | { k: 'leader'; pid: string };

/** Messages phones send to the TV. */
export type PlayerMsg =
  | { t: 'hello'; pid: string; name: string; avatar: string }
  | { t: 'leave'; pid: string }
  | { t: 'progress'; pid: string; round: number; filled: number }
  | { t: 'done'; pid: string; round: number; answers: Answers }
  | { t: 'answers'; pid: string; round: number; answers: Answers }
  | { t: 'vote'; pid: string; round: number; target: string; cat: string; yes: boolean }
  | { t: 'sync'; pid: string }
  | { t: 'ctrl'; pid: string; a: CtrlAction };
