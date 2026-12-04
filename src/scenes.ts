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
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.86);
    const win = d.reason === 'arrived';
    const top = Math.max(110, (H - 1180) / 2 + 110);
    // 결과 타이틀 띠
    const band = this.add.container(W / 2, top);
    band.add(this.add.rectangle(0, 0, W + 40, 104, win ? 0x2fb24a : 0xc21f26).setAngle(-3));
    band.add(this.add.text(0, 0, win ? '강남역 하차 성공!' : `${d.station}역에서 끼였다`, { fontFamily: DISPLAY, fontSize: '60px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5).setAngle(-3));
    band.setScale(1.6, 0); this.tweens.add({ targets: band, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.out' });

    // 카드
    const cy = top + 120, ch = 640;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(W / 2 - 300 + 8, cy + 12, 600, ch, 28);
    g.fillStyle(0xfaf7ef, 1).fillRoundedRect(W / 2 - 300, cy, 600, ch, 28);
    g.lineStyle(6, 0x1d1a24, 1).strokeRoundedRect(W / 2 - 300, cy, 600, ch, 28);
    this.add.text(W / 2 - 260, cy + 40, '오늘의 출근 점수', { fontFamily: BODY, fontSize: '26px', fontStyle: '900', color: '#6b6f7a' });
    const sc = this.add.text(W / 2 - 262, cy + 74, '0', { fontFamily: DISPLAY, fontSize: '130px', color: '#1d1a24' });
    this.tweens.addCounter({ from: 0, to: d.score, duration: 1000, ease: 'Cubic.out', onUpdate: (t) => sc.setText(String(Math.round(t.getValue() ?? 0))) });

    // 등급 도장
    const total = d.stats.hits + d.stats.misses;
    const acc = total ? d.stats.hits / total : 0;
    const pts = d.score * (win ? 1 : 0.6);
    const [grade, gcol, title] = pts > 6000 ? ['S', 0xff3b2f, '출근길 지배자'] : pts > 3000 ? ['A', 0xff7a2c, '프로 출근러'] : pts > 1200 ? ['B', 0x2f6fd6, '평범한 직장인'] : ['C', 0x6b6f7a, '오늘은 졌다'];
    const stamp = this.add.container(W / 2 + 190, cy + 150).setAngle(12);
    stamp.add(this.add.circle(0, 0, 92).setStrokeStyle(10, gcol));
    stamp.add(this.add.circle(0, 0, 76).setStrokeStyle(3, gcol));
    stamp.add(this.add.text(0, -6, grade, { fontFamily: DISPLAY, fontSize: '110px', color: '#' + gcol.toString(16).padStart(6, '0') }).setOrigin(0.5));
    stamp.setScale(3).setAlpha(0);
    this.tweens.add({ targets: stamp, scale: 1, alpha: 1, delay: 1050, duration: 180, ease: 'Quad.in', onComplete: () => { this.cameras.main.shake(140, 0.01); sfx.boom(); } });
    this.add.text(W / 2 - 260, cy + 236, title, { fontFamily: DISPLAY, fontSize: '40px', color: '#' + gcol.toString(16).padStart(6, '0') });

    // 스탯 2x2 타일
    const rows: [string, string][] = [
      ['날려버린 사람', `${d.stats.hits}명`],
      ['최대 콤보', `${d.stats.maxCombo}`],
      ['한 방 최다', `${d.stats.bestMulti}명`],
      ['정확도', `${Math.round(acc * 100)}%`],
    ];
    rows.forEach(([k, v], i) => {
      const x = W / 2 - 270 + (i % 2) * 280, y = cy + 320 + Math.floor(i / 2) * 150;
      g.fillStyle(0xece6d6, 1).fillRoundedRect(x, y, 260, 130, 18);
      const lab = this.add.text(x + 22, y + 20, k, { fontFamily: BODY, fontSize: '22px', fontStyle: '700', color: '#6b6f7a' });
      const val = this.add.text(x + 22, y + 52, v, { fontFamily: DISPLAY, fontSize: '56px', color: '#1d1a24' });
      [lab, val].forEach((t) => { t.setAlpha(0); this.tweens.add({ targets: t, alpha: 1, delay: 300 + i * 120, duration: 200 }); });
    });
    const hero = this.add.image(W / 2, H - 196, win ? 'h_finish' : 'h_charge').setOrigin(0.5, 0.92).setScale(0.55);
    if (!win) hero.setTint(0xffb0b0);
    this.tweens.add({ targets: hero, y: H - 204, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
    button(this, W / 2, H - 130, '다시 출근하기', () => this.scene.start('game'));
  }
}
