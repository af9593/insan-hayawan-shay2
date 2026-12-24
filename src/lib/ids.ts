const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O

export function makeRoomCode(): string {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

export function isRoomCode(s: string): boolean {
  return /^[A-Z]{4}$/.test(s);
}

export function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function joinUrl(code: string): string {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/join/${code}`;
}

export function shortJoinUrl(): string {
  return `${location.host}${location.pathname}`.replace(/\/$/, '');
}
