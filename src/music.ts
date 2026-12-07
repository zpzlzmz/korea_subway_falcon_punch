import { audio, loadBuf, onUnlock } from './sfx';

// 배경음악: Juhani Junkala "5 Chiptunes (Action)" (CC0). src/sounds/LICENSE.txt
// 메뉴 = Title Screen, 게임 = Level 1, 보스 = Level 3, 결과 = Ending. 바뀔 때 0.5초 크로스페이드.
type Kind = 'menu' | 'game' | 'boss' | 'end' | 'none';
const FILE: Record<Exclude<Kind, 'none'>, string> = { menu: 'bgm_menu', game: 'bgm_game', boss: 'bgm_boss', end: 'bgm_end' };
const VOL = 0.42;

let kind: Kind = 'none', bus: GainNode | null = null, cur: { src: AudioBufferSourceNode; g: GainNode } | null = null, token = 0;
let muted = (() => { try { return localStorage.getItem('subway-punch-mute') === '1'; } catch { return false; } })();

function fadeOut() {
  const a = audio();
  if (!a || !cur) return;
  const { src, g } = cur, t = a.ctx.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.5);
  try { src.stop(t + 0.55); } catch { /* 이미 멈춤 */ }
  cur = null;
}

async function start(k: Kind, my: number) {
  const a = audio();
  if (!a || k === 'none') return;
  if (!bus) { bus = a.ctx.createGain(); bus.gain.value = muted ? 0 : VOL; bus.connect(a.master); }
  const buf = await loadBuf(FILE[k]);
  if (!buf || my !== token) return; // 그 사이 다른 곡으로 바뀜
  const c = a.ctx, src = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
  src.buffer = buf; src.loop = k !== 'end';
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.5);
  src.connect(g).connect(bus); src.start(t);
  cur = { src, g };
}

onUnlock(() => { if (kind !== 'none' && !cur) start(kind, ++token); });

export const music = {
  play(k: Kind) {
    if (k === kind && (cur || !audio())) return;
    kind = k; const my = ++token;
    fadeOut();
    start(k, my);
  },
  stop() { kind = 'none'; token++; fadeOut(); },
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    try { localStorage.setItem('subway-punch-mute', muted ? '1' : '0'); } catch { /* 저장 불가 */ }
    if (bus) bus.gain.value = muted ? 0 : VOL;
    return muted;
  },
};
