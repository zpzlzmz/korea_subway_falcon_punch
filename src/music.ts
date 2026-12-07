import { audio } from './sfx';

// 배경음악: WebAudio로 실시간 합성하는 오리지널 루프 (외부 음원·라이선스 없음).
// 메뉴는 느긋한 출근길, 게임은 빠른 비트, 보스는 리드 멜로디까지 더한다.
type Kind = 'menu' | 'game' | 'boss' | 'none';
const A = 440;
const hz = (n: number) => A * Math.pow(2, (n - 69) / 12); // MIDI 번호 → 주파수
// Am - F - C - G (마디마다)
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const BASS = [45, 41, 36, 43];
const LEAD = [76, 74, 72, 69, 72, 74, 76, 79, 77, 76, 74, 72, 74, 72, 69, 67];

let kind: Kind = 'none', timer = 0, step = 0, nextT = 0, bus: GainNode | null = null;
let muted = (() => { try { return localStorage.getItem('subway-punch-mute') === '1'; } catch { return false; } })();

function voice(c: AudioContext, type: OscillatorType, f: number, t: number, dur: number, vol: number, cutoff = 0) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node: AudioNode = o;
  if (cutoff) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; o.connect(lp); node = lp; }
  node.connect(g).connect(bus!);
  o.start(t); o.stop(t + dur + 0.02);
}
function hit(c: AudioContext, t: number, dur: number, vol: number, type: BiquadFilterType, freq: number) {
  const len = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(bus!); s.start(t);
}
function kick(c: AudioContext, t: number, vol: number) {
  const o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g).connect(bus!); o.start(t); o.stop(t + 0.22);
}

function tick() {
  const a = audio();
  if (!a || kind === 'none') return;
  const c = a.ctx;
  if (!bus) { bus = c.createGain(); bus.gain.value = muted ? 0 : 0.32; bus.connect(a.master); }
  const bpm = kind === 'menu' ? 96 : kind === 'boss' ? 138 : 124;
  const sp = 60 / bpm / 4; // 16분음표
  if (nextT < c.currentTime) nextT = c.currentTime + 0.05;
  while (nextT < c.currentTime + 0.15) {
    const s = step % 16, bar = Math.floor(step / 16) % 4, t = nextT;
    const ch = CHORDS[bar];
    if (kind === 'menu') {
      if (s % 4 === 0) voice(c, 'triangle', hz(BASS[bar]), t, sp * 3.5, 0.35);
      if (s % 2 === 0) voice(c, 'sine', hz(ch[(s / 2) % 3] + 12), t, sp * 1.8, 0.12);
      if (s === 4 || s === 12) hit(c, t, 0.05, 0.12, 'highpass', 6000);
    } else {
      if (s % 4 === 0) kick(c, t, 0.9);
      if (s === 4 || s === 12) hit(c, t, 0.14, 0.35, 'bandpass', 1800);
      if (s % 2 === 1) hit(c, t, 0.03, 0.12, 'highpass', 8000);
      // 옥타브 왕복 베이스 (펑키한 출근 러시)
      voice(c, 'sawtooth', hz(BASS[bar] + (s % 2 ? 12 : 0)), t, sp * 0.9, 0.16, 900);
      if (s % 4 === 2) ch.forEach((n) => voice(c, 'square', hz(n + 12), t, sp * 0.8, 0.035, 2400));
      if (kind === 'boss' && s % 2 === 0) voice(c, 'square', hz(LEAD[(s / 2 + bar * 8) % 16]), t, sp * 1.7, 0.06, 3200);
    }
    step++; nextT += sp;
  }
}

export const music = {
  play(k: Kind) {
    if (k === kind) return;
    kind = k; step = 0; nextT = 0;
    if (!timer) timer = window.setInterval(tick, 40);
  },
  stop() { kind = 'none'; },
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    try { localStorage.setItem('subway-punch-mute', muted ? '1' : '0'); } catch { /* 저장 불가 */ }
    if (bus) bus.gain.value = muted ? 0 : 0.32;
    return muted;
  },
};
