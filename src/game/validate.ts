import { keyOf, levenshtein, loose, normalize, normalizeLetter, stripArticle } from './normalize';
import type { Category, Cell, Lang, PlaceMode } from './types';

/** Comma/newline separated entries. `a|b` = aliases of one answer. Leading `!` (Arabic) = the ال belongs to the word. */
export interface WordBank {
  names: string;
  animals: string;
  plants: string;
  things: string;
  countries: string;
  cities: string;
}

/** Arabic: a leading أل/إل/آل (with hamza) is part of the word, not the article. */
export function hamzaStart(raw: string): boolean {
  return /^[أإآ]ل/.test(raw.trim());
}

function isIntrinsic(alias: string): boolean {
  return alias.startsWith('!') || hamzaStart(alias);
}

interface Entry {
  canon: string;
  intrinsic: boolean;
}

export class Dict {
  private exact = new Map<string, Entry>();
  /** Forgiving keys (see `loose`) -> entry, bucketed by first letter for typo search. */
  private looseMap = new Map<string, Entry>();
  private byFirst = new Map<string, string[]>();

  constructor(
    private lang: Lang,
    sources: string[],
  ) {
    for (const src of sources) {
      for (const line of src.split(/[,\n]/)) {
        const aliases = line.split('|').map((a) => a.trim()).filter(Boolean);
        if (!aliases.length) continue;
        const first = aliases[0].replace(/^!/, '');
        const canon = this.formKey(normalize(first, lang), isIntrinsic(aliases[0]));
        for (const alias of aliases) {
          const intrinsic = isIntrinsic(alias);
          const n = normalize(alias.replace(/^!/, ''), lang);
          if (!n) continue;
          this.add(keyOf(n), { canon, intrinsic });
          if (lang === 'ar' && !intrinsic) this.add(keyOf(stripArticle(n)), { canon, intrinsic });
        }
      }
    }
  }

  private formKey(n: string, intrinsic: boolean) {
    return keyOf(this.lang === 'ar' && !intrinsic ? stripArticle(n) : n);
  }

  private add(k: string, e: Entry) {
    if (!k) return;
    if (!this.exact.has(k)) this.exact.set(k, e);
    const l = loose(k, this.lang);
    if (this.looseMap.has(l)) return;
    this.looseMap.set(l, e);
    const list = this.byFirst.get(l[0]);
    if (list) list.push(l);
    else this.byFirst.set(l[0], [l]);
  }

  get size() {
    return this.exact.size;
  }

  lookup(norm: string): Entry | undefined {
    const forms = [keyOf(norm)];
    if (this.lang === 'ar') forms.push(keyOf(stripArticle(norm)));
    for (const f of forms) {
      const hit = this.exact.get(f);
      if (hit) return hit;
    }
    // Latin: tolerate a plural ending ("cats", "hundar").
    if (this.lang !== 'ar') {
      const f = forms[0];
      for (const cut of ['es', 's', 'er', 'ar', 'or']) {
        if (f.endsWith(cut) && f.length - cut.length >= 3) {
          const hit = this.exact.get(f.slice(0, -cut.length));
          if (hit) return hit;
        }
      }
    }
    // Sound-alike spellings and doubled letters (squirel, elefant, sirilanka).
    const looseForms = forms.map((f) => loose(f, this.lang));
    for (const f of looseForms) {
      const hit = this.looseMap.get(f);
      if (hit) return hit;
    }
    // Then forgive typos: more of them in longer words.
    const tolerance = (len: number) => (len >= 10 ? 3 : len >= 7 ? 2 : len >= 4 ? 1 : 0);
    for (const f of looseForms) {
      if (tolerance(f.length) === 0) continue;
      let best: string | undefined;
      let bestDist = Infinity;
      for (const c of this.byFirst.get(f[0]) ?? []) {
        const tol = tolerance(Math.min(c.length, f.length));
        if (tol === 0 || Math.abs(c.length - f.length) > tol) continue;
        const d = levenshtein(f, c, tol);
        if (d <= tol && d < bestDist) {
          best = c;
          bestDist = d;
        }
      }
      if (best) return this.looseMap.get(best);
    }
    return undefined;
  }
}

export class Validator {
  private dicts = new Map<string, Dict>();

  constructor(
    private lang: Lang,
    private bank: WordBank,
  ) {}

  private dict(cat: Category, placeMode: PlaceMode): Dict | undefined {
    if (!cat.builtin) return undefined;
    const id = cat.builtin === 'place' ? `place-${placeMode}` : cat.builtin;
    let d = this.dicts.get(id);
    if (!d) {
      const b = this.bank;
      const sources: Record<string, string[]> = {
        name: [b.names],
        animal: [b.animals],
        plant: [b.plants],
        thing: [b.things],
        'place-country': [b.countries],
        'place-countryOrCity': [b.countries, b.cities],
      };
      d = new Dict(this.lang, sources[id]);
      this.dicts.set(id, d);
    }
    return d;
  }

  check(cat: Category, placeMode: PlaceMode, letter: string, raw: string): Cell {
    const text = (raw ?? '').trim().slice(0, 40);
    const n = normalize(text, this.lang);
    const base: Cell = { raw: text, key: '', auto: 'invalid', votes: {} };
    if (!n) return { ...base, reason: 'empty' };
    const L = normalizeLetter(letter, this.lang);
    const hit = this.dict(cat, placeMode)?.lookup(n);
    const keepArticle = this.lang !== 'ar' || (hit ? hit.intrinsic : hamzaStart(text));
    const letterForm = keepArticle ? n : stripArticle(n);
    const startsOk = letterForm.startsWith(L);
    const fallbackKey = loose(keyOf(letterForm), this.lang);
    if (!startsOk) return { ...base, key: fallbackKey, reason: 'letter' };
    if (keyOf(letterForm).length < 2) return { ...base, key: fallbackKey, reason: 'short' };
    if (hit) return { ...base, key: hit.canon, auto: 'valid' };
    return { ...base, key: fallbackKey, auto: 'unknown' };
  }
}
