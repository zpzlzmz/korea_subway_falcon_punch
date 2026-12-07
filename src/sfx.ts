// 효과음은 전부 WebAudio로 합성. 외부 파일/라이선스 없음.
let ctx: AudioContext | null = null;
let master: GainNode;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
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
    thump(180 * p, 45, 0.16, 0.9 * power);
    crack(0.09, 2200 * p, 0.7 * power, 1.2);
    crack(0.05, 5000, 0.3 * power);
  },
  bonk() {
    if (!ctx) return;
    thump(420, 160, 0.12, 0.35);
    crack(0.06, 900, 0.3, 3);
  },
  boom() {
    if (!ctx) return;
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
