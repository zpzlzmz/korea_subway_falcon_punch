import Phaser from 'phaser';
import { RES, baseCam } from './res';
import { W, H } from './bg';
import { DISPLAY } from './game';
import { unlockAudio, sfx } from './sfx';

const BODY = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';

function button(scene: Phaser.Scene, x: number, y: number, label: string, onTap: () => void) {
  const c = scene.add.container(x, y);
  const shadow = scene.add.rectangle(8, 10, 440, 120, 0x1d1a24);
  const b = scene.add.rectangle(0, 0, 440, 120, 0xff6b2c).setStrokeStyle(6, 0x1d1a24).setInteractive({ useHandCursor: true });
  const t = scene.add.text(0, 0, label, { fontFamily: DISPLAY, fontSize: '54px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5);
  c.add([shadow, b, t]);
  b.on('pointerdown', () => { c.setScale(0.94); });
  b.on('pointerup', () => { c.setScale(1); unlockAudio(); sfx.punch(0.8); onTap(); });
  scene.tweens.add({ targets: c, y: y - 8, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  return c;
}

export class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    baseCam(this);
    this.add.image(0, 0, 'bg').setOrigin(0);
    this.add.rectangle(W / 2, H / 2, W, H, 0x101425, 0.55);
    // 포스터 구도: 주인공 크게, 날아가는 승객
    const hero = this.add.image(W / 2 + 40, H - 380, 'h_punch').setOrigin(0.5, 0.9).setScale(1.25);
    this.tweens.add({ targets: hero, y: H - 390, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
    const flyers = [[150, 640, 3, -30], [600, 560, 0, 40], [120, 900, 2, -70], [620, 860, 4, 60]] as const;
    flyers.forEach(([x, y0, look, a], i) => {
      const y = y0 + (H - 1280) * 0.6;
      const p = this.add.image(x, y, `p${look}_fly`).setScale(0.8 * (i % 2 ? 1 : -1), 0.8).setAngle(a);
      this.tweens.add({ targets: p, angle: a + (i % 2 ? 20 : -20), y: y - 14, yoyo: true, repeat: -1, duration: 600 + i * 120, ease: 'Sine.inOut' });
    });
    this.add.image(W / 2 + 150, H - 580, 'spark').setScale(0.9).setAlpha(0.95);
    this.add.text(W / 2, 200, '출근 펀치', { fontFamily: DISPLAY, fontSize: '150px', color: '#ff6b2c', stroke: '#1d1a24', strokeThickness: 16 }).setOrigin(0.5).setAngle(-4);
    this.add.rectangle(W / 2, 352, W, 64, 0x101425, 0.85);
    this.add.text(W / 2, 352, '2호선 신림 → 강남, 오늘도 무사히 내릴 수 있을까', { fontFamily: BODY, fontSize: '28px', fontStyle: '700', color: '#ffffff' }).setOrigin(0.5);
    button(this, W / 2, H - 180, '탭해서 탑승', () => this.scene.start('game'));
    this.add.text(W / 2, H - 70, '사당 · 강남은 문 열리자마자 몰려옵니다', { fontFamily: BODY, fontSize: '22px', color: '#cfd5df' }).setOrigin(0.5);
  }
}

export class Result extends Phaser.Scene {
  constructor() { super('result'); }
  create(d: { score: number; reason: 'arrived' | 'squeezed'; station: string; stats: { hits: number; misses: number; maxCombo: number; bestMulti: number } }) {
    baseCam(this);
    this.add.image(0, 0, 'bg').setOrigin(0);
    this.add.rectangle(W / 2, H / 2, W, H, 0x101425, 0.82);
    const win = d.reason === 'arrived';
    this.add.text(W / 2, 170, win ? '강남역 하차 성공' : `${d.station}역에서 끼였다`, { fontFamily: DISPLAY, fontSize: '64px', color: win ? '#ffd23a' : '#ff6b6b' }).setOrigin(0.5);
    const sc = this.add.text(W / 2, 330, '0', { fontFamily: DISPLAY, fontSize: '180px', color: '#ffffff', stroke: '#ff6b2c', strokeThickness: 10 }).setOrigin(0.5);
    this.tweens.addCounter({ from: 0, to: d.score, duration: 900, ease: 'Cubic.out', onUpdate: (t) => sc.setText(String(Math.round(t.getValue() ?? 0))) });
    const total = d.stats.hits + d.stats.misses;
    const rows: [string, string][] = [
      ['날려버린 사람', `${d.stats.hits}명`],
      ['최대 콤보', `${d.stats.maxCombo}`],
      ['한 방 최다', `${d.stats.bestMulti}명`],
      ['정확도', `${total ? Math.round((d.stats.hits / total) * 100) : 0}%`],
    ];
    rows.forEach(([k, v], i) => {
      const y = 520 + i * 92;
      this.add.rectangle(W / 2, y, 560, 76, 0xffffff, 0.07);
      this.add.text(W / 2 - 250, y, k, { fontFamily: BODY, fontSize: '30px', fontStyle: '700', color: '#cfd5df' }).setOrigin(0, 0.5);
      this.add.text(W / 2 + 250, y, v, { fontFamily: DISPLAY, fontSize: '44px', color: '#ffffff' }).setOrigin(1, 0.5);
    });
    this.add.image(W / 2, H - 220, win ? 'h_finish' : 'h_charge').setScale(0.55).setAlpha(0.95);
    button(this, W / 2, H - 110, '다시 출근하기', () => this.scene.start('game'));
  }
}
