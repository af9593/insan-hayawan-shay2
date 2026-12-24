let ctx: AudioContext | null = null;
let muted = localStorage.getItem('ihs:muted') === '1';

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.15, delay = 0) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const sound = {
  isMuted: () => muted,
  setMuted(m: boolean) {
    muted = m;
    localStorage.setItem('ihs:muted', m ? '1' : '0');
  },
  /** Call from a click so browsers allow audio later. */
  unlock() {
    ac();
  },
  tick() {
    tone(900 + Math.random() * 300, 0.05, 'square', 0.05);
  },
  reveal() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.18, i * 0.09));
  },
  join() {
    tone(660, 0.12, 'sine', 0.15);
    tone(990, 0.15, 'sine', 0.12, 0.08);
  },
  stop() {
    tone(220, 0.5, 'sawtooth', 0.15);
    tone(165, 0.6, 'sawtooth', 0.12, 0.12);
  },
  good() {
    tone(784, 0.12, 'triangle', 0.14);
    tone(1175, 0.18, 'triangle', 0.12, 0.07);
  },
  bad() {
    tone(200, 0.2, 'square', 0.08);
  },
  fanfare() {
    [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.14));
  },
  warn() {
    tone(1000, 0.08, 'square', 0.06);
  },
};
