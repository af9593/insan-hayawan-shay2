import type { Lang } from './types';

const AR_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Lowercase, fold look-alike forms, drop punctuation, collapse spaces. */
export function normalize(input: string, lang: Lang): string {
  let t = input.normalize('NFC').toLowerCase();
  if (lang === 'ar') {
    t = t
      .replace(AR_MARKS, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ک/g, 'ك')
      .replace(/ی/g, 'ي');
  } else {
    // Swedish keeps å ä ö as letters of their own; everything else loses accents.
    const keep = lang === 'sv';
    if (keep) t = t.replace(/å/g, '\u0001').replace(/ä/g, '\u0002').replace(/ö/g, '\u0003');
    t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (keep) t = t.replace(/\u0001/g, 'å').replace(/\u0002/g, 'ä').replace(/\u0003/g, 'ö');
    t = t.replace(/ß/g, 'ss').replace(/æ/g, 'ä').replace(/ø/g, 'ö');
    if (!keep) t = t.replace(/ä/g, 'a').replace(/ö/g, 'o');
  }
  t = t.replace(/[-_/]/g, ' ').replace(/[^\p{L}\p{N} ]/gu, '');
  return t.replace(/\s+/g, ' ').trim();
}

/** Remove the Arabic definite article from the first word, if any. */
export function stripArticle(norm: string): string {
  if (norm.startsWith('ال') && norm.length > 3 && norm[2] !== ' ') return norm.slice(2);
  return norm;
}

/** Comparison key: normalized without spaces. */
export function keyOf(norm: string): string {
  return norm.replace(/ /g, '');
}

/**
 * A forgiving form of a key, used only to look words up and to spot identical answers:
 * sound-alike spellings and doubled letters fold together (kids, second-language spellers).
 */
export function loose(key: string, lang: Lang): string {
  let s = key;
  if (lang === 'ar') {
    s = s.replace(/ث/g, 'س').replace(/ص/g, 'س').replace(/ذ/g, 'ز').replace(/ظ/g, 'ض').replace(/ط/g, 'ت');
  } else {
    s = s
      .replace(/ph/g, 'f')
      .replace(/ck/g, 'k')
      .replace(/qu/g, 'kv')
      .replace(/[cq]/g, 'k')
      .replace(/x/g, 'ks')
      .replace(/y/g, 'i')
      .replace(/z/g, 's')
      .replace(/w/g, 'v')
      .replace(/ä/g, 'e')
      .replace(/[åö]/g, 'o');
  }
  return s.replace(/(.)\1+/g, '$1');
}

export function normalizeLetter(letter: string, lang: Lang): string {
  return normalize(letter, lang);
}

export function levenshtein(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    let rowMin = prev[0];
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
      if (prev[j] < rowMin) rowMin = prev[j];
    }
    if (rowMin > max) return max + 1;
  }
  return prev[b.length];
}
