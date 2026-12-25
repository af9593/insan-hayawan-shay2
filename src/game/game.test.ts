import { describe, expect, it } from 'vitest';
import ar from '../data/words/ar';
import en from '../data/words/en';
import sv from '../data/words/sv';
import { hostReducer, newGame, totals } from './hostReducer';
import { normalize, stripArticle } from './normalize';
import { accepted, scoreCells } from './scoring';
import { BUILTIN_CATEGORIES } from './settings';
import type { Cell, GameState } from './types';
import { Validator } from './validate';

const cat = (id: string) => BUILTIN_CATEGORIES.find((c) => c.id === id)!;

describe('normalize', () => {
  it('folds Arabic forms', () => {
    expect(normalize('أَحْمَد', 'ar')).toBe('احمد');
    expect(normalize('فاطمة', 'ar')).toBe(normalize('فاطمه', 'ar'));
    expect(normalize('مصطفى', 'ar')).toBe('مصطفي');
    expect(stripArticle(normalize('الأسد', 'ar'))).toBe('اسد');
  });
  it('keeps Swedish letters but drops other accents', () => {
    expect(normalize('Älg', 'sv')).toBe('älg');
    expect(normalize('Café', 'sv')).toBe('cafe');
    expect(normalize('Zürich', 'en')).toBe('zurich');
    expect(normalize('  new   York! ', 'en')).toBe('new york');
  });
});

describe('validator', () => {
  const ve = new Validator('en', en);
  const vs = new Validator('sv', sv);
  const va = new Validator('ar', ar);
  it('accepts listed words with the right letter', () => {
    expect(ve.check(cat('animal'), 'countryOrCity', 'L', 'Lion').auto).toBe('valid');
    expect(ve.check(cat('place'), 'country', 'S', 'sweden').auto).toBe('valid');
    expect(ve.check(cat('name'), 'country', 'M', 'Moustafa').auto).toBe('valid');
  });
  it('rejects wrong letters and empty answers', () => {
    expect(ve.check(cat('animal'), 'country', 'C', 'Lion')).toMatchObject({ auto: 'invalid', reason: 'letter' });
    expect(ve.check(cat('animal'), 'country', 'C', '  ')).toMatchObject({ auto: 'invalid', reason: 'empty' });
  });
  it('marks unknown words for a vote', () => {
    expect(ve.check(cat('thing'), 'country', 'Z', 'Zorbblex').auto).toBe('unknown');
  });
  it('forgives a typo and a plural', () => {
    expect(ve.check(cat('animal'), 'country', 'E', 'Elefant').auto).toBe('valid');
    expect(ve.check(cat('animal'), 'country', 'C', 'cats').auto).toBe('valid');
  });
  it('is forgiving with spelling but not with one-letter answers', () => {
    const a = ve.check(cat('animal'), 'country', 'S', 'Squirell');
    const b = ve.check(cat('animal'), 'country', 'S', 'Squiral');
    expect(a.auto).toBe('valid');
    expect(b.auto).toBe('valid');
    expect(a.key).toBe(b.key);
    expect(ve.check(cat('place'), 'country', 'S', 'Sirilanka').auto).toBe('valid');
    expect(ve.check(cat('animal'), 'country', 'G', 'Giraf').auto).toBe('valid');
    expect(ve.check(cat('animal'), 'country', 'K', 'Kangaro').auto).toBe('valid');
    expect(ve.check(cat('plant'), 'country', 'S', 'S')).toMatchObject({ auto: 'invalid', reason: 'short' });
    expect(va.check(cat('animal'), 'country', 'ث', 'ثعلب').auto).toBe('valid');
    expect(va.check(cat('animal'), 'country', 'ز', 'زرافه').auto).toBe('valid');
    expect(va.check(cat('animal'), 'country', 'د', 'دلفين').auto).toBe('valid');
  });
  it('respects the city setting', () => {
    expect(ve.check(cat('place'), 'country', 'P', 'Paris').auto).toBe('unknown');
    expect(ve.check(cat('place'), 'countryOrCity', 'P', 'Paris').auto).toBe('valid');
  });
  it('treats aliases as the same answer', () => {
    const a = vs.check(cat('place'), 'countryOrCity', 'G', 'Göteborg');
    const b = vs.check(cat('place'), 'countryOrCity', 'G', 'Gothenburg');
    expect(a.auto).toBe('valid');
    expect(a.key).toBe(b.key);
    expect(vs.check(cat('animal'), 'country', 'Ä', 'älg').auto).toBe('valid');
  });
  it('handles the Arabic article and hamza', () => {
    expect(va.check(cat('animal'), 'country', 'أ', 'الأسد').auto).toBe('valid');
    expect(va.check(cat('animal'), 'country', 'ف', 'الفيل').auto).toBe('valid');
    expect(va.check(cat('animal'), 'country', 'ا', 'الفيل')).toMatchObject({ auto: 'invalid', reason: 'letter' });
    expect(va.check(cat('place'), 'country', 'س', 'السويد').auto).toBe('valid');
    expect(va.check(cat('place'), 'country', 'ا', 'ألمانيا').auto).toBe('valid');
    expect(va.check(cat('place'), 'country', 'ا', 'المانيا').auto).toBe('valid');
    expect(va.check(cat('name'), 'country', 'ا', 'إلياس').auto).toBe('valid');
    expect(va.check(cat('name'), 'country', 'ف', 'فاطمه').auto).toBe('valid');
    expect(va.check(cat('place'), 'countryOrCity', 'د', 'دمشق').auto).toBe('valid');
    const a = va.check(cat('animal'), 'country', 'أ', 'أسد');
    const b = va.check(cat('animal'), 'country', 'أ', 'الاسد');
    expect(a.key).toBe(b.key);
  });
});

const cell = (key: string, auto: Cell['auto'] = 'valid', extra: Partial<Cell> = {}): Cell => ({ raw: key, key, auto, votes: {}, ...extra });

describe('scoring', () => {
  const cats = [cat('animal')];
  it('classic: unique 10, shared 5, alone 20', () => {
    expect(scoreCells({ a: { animal: cell('lion') }, b: { animal: cell('lion') }, c: { animal: cell('lynx') } }, cats, 'classic')).toEqual({
      a: { animal: 5 },
      b: { animal: 5 },
      c: { animal: 10 },
    });
    expect(scoreCells({ a: { animal: cell('lion') }, b: { animal: cell('x', 'invalid') } }, cats, 'classic').a.animal).toBe(20);
  });
  it('cancel: duplicates score nothing', () => {
    const s = scoreCells({ a: { animal: cell('lion') }, b: { animal: cell('lion') }, c: { animal: cell('lynx') } }, cats, 'cancel');
    expect(s).toEqual({ a: { animal: 0 }, b: { animal: 0 }, c: { animal: 10 } });
  });
  it('votes and overrides decide unknown answers', () => {
    expect(accepted(cell('x', 'unknown'))).toBe(true);
    expect(accepted(cell('x', 'unknown', { votes: { a: false, b: false, c: true } }))).toBe(false);
    expect(accepted(cell('x', 'valid', { override: false }))).toBe(false);
    expect(accepted(cell('x', 'invalid', { override: true }))).toBe(true);
  });
});

describe('host flow', () => {
  const now = 1000;
  const join = (s: GameState, pid: string) => hostReducer(s, { type: 'msg', now, msg: { t: 'hello', pid, name: pid, avatar: '🦁' } });
  it('plays a full round where the first Done wins', () => {
    let s = newGame('ABCD');
    s.settings.categories = [cat('animal'), cat('name')];
    s.settings.rounds = 1;
    s = join(join(s, 'p1'), 'p2');
    s = hostReducer(s, { type: 'start', now, rand: 0 });
    expect(s.phase).toBe('draw');
    const letter = s.round!.letter;
    s = hostReducer(s, { type: 'begin', now });
    expect(s.phase).toBe('round');
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'done', pid: 'p2', round: 1, answers: { animal: 'Ant', name: 'Adam' } } });
    expect(s.phase).toBe('collect');
    expect(s.round!.stoppedBy).toBe('p2');
    // A second Done is ignored; p1 sends answers instead.
    const again = hostReducer(s, { type: 'msg', now, msg: { t: 'done', pid: 'p1', round: 1, answers: {} } });
    expect(again.round!.stoppedBy).toBe('p2');
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'answers', pid: 'p1', round: 1, answers: { animal: 'Ant', name: '' } } });
    const v = new Validator('en', en);
    s = hostReducer(s, { type: 'finishCollect', validate: (c, l, raw) => v.check(c, 'country', l, raw) });
    expect(letter).toBe('A');
    expect(s.phase).toBe('review');
    s = hostReducer(s, { type: 'review', delta: 1 });
    s = hostReducer(s, { type: 'review', delta: 1 });
    expect(s.phase).toBe('scores');
    expect(totals(s)).toEqual({ p1: 5, p2: 25 });
    s = hostReducer(s, { type: 'next', now, rand: 0 });
    expect(s.phase).toBe('final');
  });
  it('lets votes from others count, not your own', () => {
    let s = newGame('ABCD');
    s.settings.categories = [cat('thing')];
    s = join(join(s, 'p1'), 'p2');
    s = hostReducer(s, { type: 'start', now, rand: 0 });
    s = hostReducer(s, { type: 'begin', now });
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'done', pid: 'p1', round: 1, answers: { thing: 'Aqwerty' } } });
    s = hostReducer(s, { type: 'finishCollect', validate: (c, l, raw) => new Validator('en', en).check(c, 'country', l, raw) });
    const self = hostReducer(s, { type: 'msg', now, msg: { t: 'vote', pid: 'p1', round: 1, target: 'p1', cat: 'thing', yes: true } });
    expect(self).toBe(s);
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'vote', pid: 'p2', round: 1, target: 'p1', cat: 'thing', yes: false } });
    expect(accepted(s.round!.cells!.p1.thing)).toBe(false);
  });
  it('applies votes to identical answers together', () => {
    let s = newGame('ABCD');
    s.settings.categories = [cat('thing')];
    s = join(join(join(s, 'p1'), 'p2'), 'p3');
    s = hostReducer(s, { type: 'start', now, rand: 0 });
    s = hostReducer(s, { type: 'begin', now });
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'done', pid: 'p1', round: 1, answers: { thing: 'Aqwerty' } } });
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'answers', pid: 'p2', round: 1, answers: { thing: 'aqwerty' } } });
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'answers', pid: 'p3', round: 1, answers: { thing: 'Azzzz' } } });
    s = hostReducer(s, { type: 'finishCollect', validate: (c, l, raw) => new Validator('en', en).check(c, 'country', l, raw) });
    // p2 has the same answer as p1, so p2 cannot vote on it.
    expect(hostReducer(s, { type: 'msg', now, msg: { t: 'vote', pid: 'p2', round: 1, target: 'p1', cat: 'thing', yes: false } })).toBe(s);
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'vote', pid: 'p3', round: 1, target: 'p1', cat: 'thing', yes: false } });
    expect(accepted(s.round!.cells!.p1.thing)).toBe(false);
    expect(accepted(s.round!.cells!.p2.thing)).toBe(false);
    // The leader's decision only touches the answer that was tapped.
    s = hostReducer(s, { type: 'override', pid: 'p2', cat: 'thing', value: true });
    expect(accepted(s.round!.cells!.p2.thing)).toBe(true);
    expect(accepted(s.round!.cells!.p1.thing)).toBe(false);
  });
  it('makes the first player the leader and only obeys the leader', () => {
    let s = join(join(newGame('ABCD'), 'p1'), 'p2');
    expect(s.leaderId).toBe('p1');
    const ignored = hostReducer(s, { type: 'ctrl', pid: 'p2', a: { k: 'start' }, now, rand: 0 });
    expect(ignored.phase).toBe('lobby');
    s = hostReducer(s, { type: 'ctrl', pid: 'p1', a: { k: 'settings', patch: { rounds: 99, timer: 7, lang: 'ar' } }, now, rand: 0 });
    expect(s.settings.rounds).toBe(15);
    expect(s.settings.timer).toBe(0);
    expect(s.settings.lang).toBe('ar');
    s = hostReducer(s, { type: 'ctrl', pid: 'p1', a: { k: 'leader', pid: 'p2' }, now, rand: 0 });
    expect(s.leaderId).toBe('p2');
    s = hostReducer(s, { type: 'ctrl', pid: 'p2', a: { k: 'start' }, now, rand: 0 });
    expect(s.phase).toBe('draw');
  });
  it('passes leadership on when the leader leaves or drops out', () => {
    let s = join(join(join(newGame('ABCD'), 'p1'), 'p2'), 'p3');
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'leave', pid: 'p1' } });
    expect(s.leaderId).toBe('p2');
    s = hostReducer(s, { type: 'presence', ids: ['p3'] });
    expect(s.leaderId).toBe('p2');
    s = hostReducer(s, { type: 'pickLeader' });
    expect(s.leaderId).toBe('p3');
  });
  it('lets the leader end the game from any phase, and leave mid-game', () => {
    let s = join(join(newGame('ABCD'), 'p1'), 'p2');
    s = hostReducer(s, { type: 'ctrl', pid: 'p1', a: { k: 'start' }, now, rand: 0 });
    s = hostReducer(s, { type: 'begin', now });
    expect(s.phase).toBe('round');
    s = hostReducer(s, { type: 'ctrl', pid: 'p1', a: { k: 'end' }, now, rand: 0 });
    expect(s.phase).toBe('final');
    s = hostReducer(s, { type: 'ctrl', pid: 'p1', a: { k: 'start' }, now, rand: 0 });
    s = hostReducer(s, { type: 'begin', now });
    s = hostReducer(s, { type: 'msg', now, msg: { t: 'leave', pid: 'p1' } });
    expect(s.leaderId).toBe('p2');
    s = hostReducer(s, { type: 'ctrl', pid: 'p2', a: { k: 'lobby' }, now, rand: 0 });
    expect(s.phase).toBe('lobby');
  });
});
