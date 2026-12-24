import type { Category, Lang, Settings } from './types';

export const ALL_LETTERS: Record<Lang, string[]> = {
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  sv: 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ'.split(''),
  ar: 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split(' '),
};

const EXCLUDED: Record<Lang, string[]> = {
  en: ['Q', 'X', 'Y', 'Z'],
  sv: ['Q', 'W', 'X', 'Y', 'Z', 'Å'],
  ar: ['ظ', 'ض'],
};

export function defaultLetters(lang: Lang): string[] {
  return ALL_LETTERS[lang].filter((l) => !EXCLUDED[lang].includes(l));
}

export const BUILTIN_CATEGORIES: Category[] = [
  { id: 'name', builtin: 'name' },
  { id: 'animal', builtin: 'animal' },
  { id: 'plant', builtin: 'plant' },
  { id: 'thing', builtin: 'thing' },
  { id: 'place', builtin: 'place' },
];

export function defaultSettings(lang: Lang = 'en'): Settings {
  return {
    lang,
    categories: BUILTIN_CATEGORIES.map((c) => ({ ...c })),
    placeMode: 'countryOrCity',
    scoring: 'classic',
    rounds: 5,
    timer: 0,
    letters: { en: defaultLetters('en'), sv: defaultLetters('sv'), ar: defaultLetters('ar') },
  };
}

export const PLAYER_COLORS = [
  '#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ec4899',
  '#14b8a6', '#f97316', '#84cc16', '#6366f1', '#06b6d4', '#eab308',
];

export const AVATARS = [
  '🦁', '🐯', '🐼', '🦊', '🐸', '🐵', '🐨', '🐰', '🦄', '🐙', '🐢', '🦉',
  '🐳', '🦋', '🐝', '🐧', '🐻', '🐱', '🐶', '🦖', '🌵', '⭐', '🚀', '⚽',
];

export const MAX_ROUNDS = 15;
export const TIMER_OPTIONS = [0, 60, 90, 120, 180];
export const DRAW_MS = 3600;
export const COLLECT_MS = 4000;
