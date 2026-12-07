import Phaser from 'phaser';
import { baseCam } from './res';
import { W, H } from './bg';
import { sfx } from './sfx';

// 화면 전환: 지하철 문이 "닫혔다가" 다음 화면에서 "열린다".
// 전체 화면끼리 scene.start 할 때만 끼어들고, 증강·UI 같은 겹치는 화면은 그대로 둔다.
const FULL = new Set(['title', 'game', 'result', 'shop', 'chars', 'gear', 'pets', 'cos', 'dungeon', 'missions']);
const CLOSE = 170, HOLD = 60, OPEN = 230;

export class Trans extends Phaser.Scene {
  L!: Phaser.GameObjects.Container;
  R!: Phaser.GameObjects.Container;
  busy = false;
  constructor() { super('trans'); }

  door(side: -1 | 1) {
    const c = this.add.container(0, 0);
    const w = W / 2 + 4;
    const g = this.add.graphics();
    // 문짝: 스테인리스 회색 + 아래 고무 + 가운데 고무 패킹
    g.fillStyle(0x9aa3b0, 1).fillRect(-w / 2, 0, w, H);
    g.fillStyle(0xb9c1cc, 1).fillRect(-w / 2 + 10, 0, w - 20, H);
    g.fillStyle(0x2b2f38, 1).fillRect(side < 0 ? w / 2 - 14 : -w / 2, 0, 14, H);
    // 창문
    const wy = H * 0.2, wh = H * 0.32;
    g.fillStyle(0x1a2233, 1).fillRoundedRect(-w / 2 + 50, wy, w - 100, wh, 26);
    g.fillStyle(0xffffff, 0.08).fillRoundedRect(-w / 2 + 64, wy + 14, (w - 128) * 0.4, wh - 28, 20);
    g.lineStyle(10, 0x6f7783, 1).strokeRoundedRect(-w / 2 + 50, wy, w - 100, wh, 26);
    // 2호선 초록 띠 + 노란 경고선
    g.fillStyle(0x23b14d, 1).fillRect(-w / 2, H * 0.62, w, 34);
    g.fillStyle(0xffd23a, 1).fillRect(-w / 2, H - 90, w, 18);
    c.add(g);
    c.setPosition(side < 0 ? -w / 2 : W + w / 2, 0);
    c.setDepth(10);
    return c;
  }

  create() {
    baseCam(this);
    this.L = this.door(-1);
    this.R = this.door(1);
    this.scene.bringToTop();
    const plugin = Phaser.Scenes.ScenePlugin.prototype as any;
    if (plugin.__transPatched) return;
    plugin.__transPatched = true;
    const orig = plugin.start;
    const self = this;
    plugin.start = function (key: string, data?: object) {
      const from = this.key as string;
      if (self.busy || !FULL.has(from) || !FULL.has(key) || from === 'trans') return orig.call(this, key, data);
      self.busy = true;
      self.close(() => { orig.call(this, key, data); self.time.delayedCall(HOLD, () => self.open()); });
      return this;
    };
  }

  close(done: () => void) {
    this.scene.bringToTop();
    const w = W / 2 + 4;
    this.tweens.killTweensOf([this.L, this.R]);
    this.tweens.add({ targets: this.L, x: w / 2, duration: CLOSE, ease: 'Cubic.in' });
    this.tweens.add({
      targets: this.R, x: W - w / 2, duration: CLOSE, ease: 'Cubic.in',
      onComplete: () => { this.cameras.main.shake(80, 0.004); try { sfx.bonk(); } catch { /* 소리 없음 */ } done(); },
    });
  }

  open() {
    this.scene.bringToTop();
    const w = W / 2 + 4;
    this.tweens.add({ targets: this.L, x: -w / 2, duration: OPEN, ease: 'Cubic.out' });
    this.tweens.add({ targets: this.R, x: W + w / 2, duration: OPEN, ease: 'Cubic.out', onComplete: () => { this.busy = false; } });
  }
}
