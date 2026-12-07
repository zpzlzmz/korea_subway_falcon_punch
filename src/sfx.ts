// 효과음: CC0 음원(Kenney Impact/Interface Sounds, Juhani Junkala 512 Sound Effects)을 쓰고,
// 아직 디코딩 전이면 WebAudio 합성음으로 대신한다. 라이선스는 src/sounds/LICENSE.txt
const RAW = import.meta.glob('./sounds/*.mp3', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const URLS: Record<string, string> = {};
for (const [p, u] of Object.entries(RAW)) URLS[p.split('/').pop()!.replace('.mp3', '')] = u;
const BUF: Partial<Record<string, AudioBuffer>> = {};
const PEND: Partial<Record<string, Promise<AudioBuffer | null>>> = {};
export function loadBuf(name: string): Promise<AudioBuffer | null> {
  if (BUF[name]) return Promise.resolve(BUF[name]);
  if (PEND[name]) return PEND[name];
  const u = URLS[name];
  if (!ctx || !u) return Promise.resolve(null);
  const c = ctx;
  PEND[name] = new Promise<AudioBuffer | null>((res) => {
    try {
      const bin = atob(u.split(',')[1]); const a = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      c.decodeAudioData(a.buffer, (b) => { BUF[name] = b; res(b); }, () => res(null));
    } catch { res(null); }
  });
  return PEND[name];
}
function play(name: string, vol = 1, rate = 1): boolean {
  const b = BUF[name];
  if (!ctx || !b) { if (ctx) loadBuf(name); return false; }
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(master); s.start();
  return true;
}
const pick = (base: string, n: number) => base + Math.floor(Math.random() * n);
const jit = () => 0.92 + Math.random() * 0.16;
let ctx: AudioContext | null = null;
let master: GainNode;

const hooks: (() => void)[] = [];
export const onUnlock = (f: () => void) => hooks.push(f);
export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    Object.keys(URLS).filter((k) => !k.startsWith('bgm_')).forEach((k) => loadBuf(k));
    hooks.forEach((f) => f());
  } catch { ctx = null; }
}

function noise(dur: number) {
  const c = ctx!;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  return src;
}

function env(g: GainNode, t: number, a: number, peak: number, dec: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}

function thump(f0: number, f1: number, dur: number, vol: number) {
  const c = ctx!, t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, 0.003, vol, dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function crack(dur: number, freq: number, vol: number, q = 0.8) {
  const c = ctx!, t = c.currentTime;
  const n = noise(dur), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  env(g, t, 0.002, vol, dur);
  n.connect(f).connect(g).connect(master);
  n.start(t);
}

export const sfx = {
  punch(power = 1) {
    if (!ctx) return;
    const p = 0.9 + Math.random() * 0.2;
    if (play(power > 1.1 ? pick('punchH', 5) : pick('punchM', 5), Math.min(1.4, 0.9 * power), jit())) {
      thump(160 * p, 45, 0.14, 0.5 * power); // 저음 보강
      return;
    }
    thump(180 * p, 45, 0.16, 0.9 * power);
    crack(0.09, 2200 * p, 0.7 * power, 1.2);
    crack(0.05, 5000, 0.3 * power);
  },
  bonk() {
    if (!ctx) return;
    if (play('soft', 0.9, jit())) return;
    thump(420, 160, 0.12, 0.35);
    crack(0.06, 900, 0.3, 3);
  },
  boom() {
    if (!ctx) return;
    if (play(Math.random() < 0.5 ? 'boom1' : 'boom2', 0.75, jit())) { thump(120, 30, 0.5, 0.7); return; }
    thump(120, 30, 0.6, 1);
    crack(0.5, 400, 0.8, 0.5);
    crack(0.2, 3000, 0.4);
  },
  charge(level: number) {
    if (!ctx) return;
    const c = ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110 + level * 330, t);
    env(g, t, 0.01, 0.06, 0.09);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + level * 1800;
    o.connect(f).connect(g).connect(master);
    o.start(t); o.stop(t + 0.12);
  },
  whoosh(dur = 0.25) {
    if (!ctx) return;
    if (dur < 0.4 && play('swing', 0.55, 0.85 + Math.random() * 0.3)) return;
    const c = ctx, t = c.currentTime;
    const n = noise(dur), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.Q.value = 1.5;
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(2500, t + dur * 0.6);
    f.frequency.exponentialRampToValueAtTime(600, t + dur);
    env(g, t, dur * 0.4, 0.5, dur * 0.6);
    n.connect(f).connect(g).connect(master);
    n.start(t);
  },
  chime(boss = false) {
    if (!ctx) return;
    const c = ctx;
    const notes = boss ? [784, 622, 784, 622] : [880, 698];
    notes.forEach((fq, i) => {
      const t = c.currentTime + i * 0.22;
      const o = c.createOscillator(), g = c.createGain();
      o.type = boss ? 'square' : 'sine';
      o.frequency.value = fq;
      env(g, t, 0.01, boss ? 0.12 : 0.25, 0.4);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 0.5);
    });
  },
  click() { if (ctx && !play('ui_click', 0.9)) this.bonk(); },
  select() { if (ctx && !play('ui_select', 0.9)) this.bonk(); },
  open() { if (ctx && !play('ui_open', 0.9)) this.bonk(); },
  error() { if (ctx && !play('ui_error', 0.8)) this.bonk(); },
  coin() { if (ctx && !play('coins', 0.8)) this.combo(6); },
  reward() { if (ctx && !play('powerup', 0.7)) this.boom(); },
  fanfare() { if (ctx && !play('fanfare', 0.8)) this.chime(false); },
  combo(n: number) {
    if (!ctx) return;
    const c = ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle';
    o.frequency.value = 440 * Math.pow(2, Math.min(n, 24) / 12);
    env(g, t, 0.005, 0.12, 0.12);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.15);
  },
};

// 흔들림·진동 설정 (멀미 나는 사람용). 끄면 진동은 없고 화면 흔들림은 1/4로
export let calm = (() => { try { return localStorage.getItem('subway-punch-calm') === '1'; } catch { return false; } })();
export function toggleCalm() { calm = !calm; try { localStorage.setItem('subway-punch-calm', calm ? '1' : '0'); } catch { /* 저장 불가 */ } return calm; }
export function vibrate(p: number | number[]) {
  if (calm) return;
  try { (navigator as any).vibrate?.(p); } catch {}
}
export const audio = () => (ctx ? { ctx, master } : null);

// 첫 터치/키 입력에서 오디오 켜기 (브라우저 자동재생 정책)
if (typeof window !== 'undefined') {
  (window as any).__sfxBuf = BUF;
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
}
