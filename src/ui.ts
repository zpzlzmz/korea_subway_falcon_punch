import { LINE, LOOP_LEN } from './config';
import Phaser from 'phaser';
import { RES, baseCam } from './res';
import { stationAt } from './config';
import { W, H, FLOOR } from './bg';
import { DISPLAY, Game } from './game';
import { FAMS, type Fam, type Levels } from './augment';
import { hk, xpState, xpNeed, save, kfmt, bestPassed } from './meta';

const BODY = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';

export class UI extends Phaser.Scene {
  score!: Phaser.GameObjects.Text;
  combo!: Phaser.GameObjects.Text;
  comboN = 0;
  lastMs = 0;
  spReady!: Phaser.GameObjects.Text;
  dots: Phaser.GameObjects.Arc[] = [];
  names: Phaser.GameObjects.Text[] = [];
  gSqueeze!: { g: Phaser.GameObjects.Graphics; y: number; color: number; hi: number };
  gSpecial!: { g: Phaser.GameObjects.Graphics; y: number; color: number; hi: number };
  btn!: Phaser.GameObjects.Container;
  shownScore = 0;
  targetScore = 0;
  danger!: Phaser.GameObjects.Rectangle;

  augRow!: Phaser.GameObjects.Container;
  goldT!: Phaser.GameObjects.Text;
  goldN = 0;
  modeOn = false;
  lvT!: Phaser.GameObjects.Text;
  xpBar!: Phaser.GameObjects.Graphics;
  comboDmg!: Phaser.GameObjects.Text;
  winStart = -1;
  lapT!: Phaser.GameObjects.Text;

  constructor() { super('ui'); }

  // 가진 증강: HUD 아래 작은 칩 (아이콘 + 레벨 칸)
  drawAugs(lv: Levels) {
    this.augRow.removeAll(true);
    (Object.keys(FAMS) as Fam[]).filter((f) => lv[f] > 0).reverse().forEach((f, i) => {
      const F = FAMS[f], evo = lv[f] >= 3;
      const cx = W - 58 - (i % 6) * 74, cy = 284 + Math.floor(i / 6) * 92;
      this.augRow.add(this.add.circle(cx, cy, 30, 0x101425, 0.9).setStrokeStyle(evo ? 5 : 3, evo ? 0xffd23a : F.color));
      this.augRow.add(this.add.image(cx, cy, 'fx_' + F.icon).setTint(F.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.26));
      for (let k = 0; k < 3; k++) this.augRow.add(this.add.rectangle(cx - 18 + k * 18, cy + 40, 14, 7, k < lv[f] ? (evo ? 0xffd23a : F.color) : 0x3a3f50).setStrokeStyle(1, 0x0b0d1a));
    });
  }

  create() {
    baseCam(this);
    this.dots = []; this.names = []; this.bigQ = []; this.bigBusy = false; this.comboN = 0; this.lastMs = 0; this.goldN = 0; this.modeOn = false; this.shownScore = 0; this.targetScore = 0;
    // HUD 띠: 카메라가 줌/이동해도 게임 화면이 비치지 않게
    this.add.rectangle(0, 0, W, 244, 0x161922).setOrigin(0);
    this.add.rectangle(0, 240, W, 4, LINE.color).setOrigin(0);
    this.score = this.add.text(32, 22, '0', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff' });
    this.comboDmg = this.add.text(W - 32, 80, '', { fontFamily: DISPLAY, fontSize: '22px', color: '#ff9a3c' }).setOrigin(1, 0);
    this.combo = this.add.text(W - 32, 34, '', { fontFamily: DISPLAY, fontSize: '44px', color: '#ffb02e', stroke: '#1d1a24', strokeThickness: 6 }).setOrigin(1, 0);
    // 노선도
    const y = 128, x0 = 56, x1 = W - 56;
    this.add.rectangle((x0 + x1) / 2, y, x1 - x0, 6, LINE.color);
    // 순환선이라 끝이 없다: 지금 역 앞뒤 8칸만 보여준다
    this.winStart = -1;
    for (let i = 0; i < 8; i++) {
      const x = x0 + ((x1 - x0) * i) / 7;
      this.dots.push(this.add.circle(x, y, 8, 0xffffff));
      this.names.push(this.add.text(x, y + 10, '', { fontFamily: BODY, fontSize: '18px', fontStyle: '900', color: '#aab2bf' }).setOrigin(0.5, 0));
    }
    this.lapT = this.add.text(W / 2, 106, '', { fontFamily: DISPLAY, fontSize: '26px', color: '#4fd36a' }).setOrigin(0.5, 1);
    // 게이지: 둥근 캡슐 + 아이콘 라벨
    const gauge = (yy: number, label: string, color: number, hi: number) => {
      this.add.text(30, yy, label, { fontFamily: DISPLAY, fontSize: '28px', color: '#' + color.toString(16).padStart(6, '0') }).setOrigin(0, 0.5);
      const bg = this.add.graphics();
      bg.fillStyle(0x0b0d14, 1).fillRoundedRect(108, yy - 15, W - 140, 30, 15);
      bg.lineStyle(3, 0x3a3f4d, 1).strokeRoundedRect(108, yy - 15, W - 140, 30, 15);
      return { g: this.add.graphics(), y: yy, color, hi };
    };
    this.gSqueeze = gauge(182, '압박', 0xff4d4d, 0xff9a8a);
    this.gSpecial = gauge(220, '필살', 0xffb02e, 0xffe08a);
    this.spReady = this.add.text(W - 44, 220, '준비 완료!', { fontFamily: DISPLAY, fontSize: '22px', color: '#1d1a24' }).setOrigin(1, 0.5).setDepth(2).setVisible(false);
    // 압박 위험 테두리
    this.danger = this.add.rectangle(W / 2, H / 2, W - 12, H - 12).setStrokeStyle(24, 0xff2d2d).setAlpha(0);
    // 회오리 버튼
    this.btn = this.add.container(W / 2, H - 110).setVisible(false);
    const b = this.add.rectangle(0, 0, 400, 110, 0xffd23a).setStrokeStyle(6, 0x1d1a24);
    b.setInteractive({ useHandCursor: true });
    b.on('pointerdown', (p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      (this.scene.get('game') as Game).startWhirl();
    });
    this.btn.add([this.add.rectangle(8, 10, 400, 110, 0x1d1a24), b, this.add.text(0, 0, '회오리 펀치', { fontFamily: DISPLAY, fontSize: '50px', color: '#1d1a24' }).setOrigin(0.5)]);
    this.tweens.add({ targets: this.btn, scale: 1.06, yoyo: true, repeat: -1, duration: 380, ease: 'Sine.inOut' });

    // 시작 안내
    const sv = save as any; sv.plays = (sv.plays ?? 0) + 1;
    const tip = this.add.text(W / 2, H - 300, '승객 탭 = 돌진 펀치 · 바닥 탭 = 이동\n꾹 눌렀다 떼면 = 주변 싹', { fontFamily: BODY, fontSize: '30px', fontStyle: '900', color: '#ffffff', align: 'center', backgroundColor: '#1d1a24cc', padding: { x: 28, y: 16 } }).setOrigin(0.5);
    if (sv.plays > 3) tip.destroy();
    else this.time.delayedCall(5000, () => tip.active && this.tweens.add({ targets: tip, alpha: 0, duration: 400, onComplete: () => tip.destroy() }));

    const ev = this.game.events;
    const on = (n: string, f: (...a: any[]) => void) => { ev.on(n, f, this); this.events.once('shutdown', () => ev.off(n, f, this)); };
    on('hud', this.onHud);
    on('station', this.onStation);
    on('bigtext', this.bigText);
    on('toast', (t: string, col: string) => {
      const x = this.add.text(W / 2, 410, t, { fontFamily: DISPLAY, fontSize: '30px', color: col, backgroundColor: '#161922e6', padding: { x: 18, y: 8 } }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: x, alpha: 1, y: 400, duration: 160 });
      this.tweens.add({ targets: x, alpha: 0, delay: 1600, duration: 260, onComplete: () => x.destroy() });
    });
    const EV: Record<string, [string, string]> = { brake: ['급정거', '#ff7a2c'], blackout: ['정전 · 골드 1.5배', '#9fb4ff'], rush: ['출근 러시 · 골드 2배', '#ff5a4a'], fever: ['럭키 칸 · 골드·필살 2배', '#ffd23a'], heat: ['냉방 고장 · 공격 +25%', '#ff7a5a'] };
    const badge = this.add.text(W / 2, 352, '', { fontFamily: DISPLAY, fontSize: '28px', color: '#ffffff', backgroundColor: '#161922', padding: { x: 16, y: 8 } }).setOrigin(0.5).setVisible(false);
    on('event', (e: string) => {
      const d = EV[e];
      badge.setVisible(!!d && e !== 'brake');
      if (d) { badge.setText('돌발 · ' + d[0]).setColor(d[1]); this.tweens.add({ targets: badge, scale: { from: 1.4, to: 1 }, duration: 260, ease: 'Back.out' }); }
    });
    on('aug', this.drawAugs);
    on('modeinfo', (t: string) => { this.modeOn = true; this.lapT.setText(t); });
    // 레벨 + 경험치 바 (골드 옆)
    this.lvT = this.add.text(206, 284, '', { fontFamily: DISPLAY, fontSize: '26px', color: '#7be36a', stroke: '#1d1a24', strokeThickness: 6 }).setOrigin(0, 0.5);
    this.xpBar = this.add.graphics();
    const drawXp = (lv: number, r: number) => {
      this.lvT.setText(`Lv ${lv}`);
      this.xpBar.clear().fillStyle(0x0b0d14, 0.85).fillRoundedRect(290, 278, 150, 12, 6).fillStyle(0x7be36a, 1).fillRoundedRect(290, 278, Math.max(4, 150 * r), 12, 6);
    };
    drawXp(xpState().lv, xpState().xp / xpNeed(xpState().lv));
    on('xp', drawXp);
    this.augRow = this.add.container(0, 0);
    // 이번 판 골드
    this.add.circle(52, 284, 22, 0xf5c542).setStrokeStyle(4, 0x1d1a24);
    this.add.text(52, 285, 'G', { fontFamily: DISPLAY, fontSize: '26px', color: '#8a5a00' }).setOrigin(0.5);
    this.goldT = this.add.text(84, 284, '0', { fontFamily: DISPLAY, fontSize: '36px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0, 0.5);
    on('cutin', this.cutin);
    on('chief', this.chiefBanner);
    on('finish', this.onFinish);
  }

  onHud(h: { score: number; gold: number; combo: number; squeeze: number; special: number; station: number; riding: boolean; whirl: boolean }) {
    this.targetScore = h.score;
    if (h.gold !== this.goldN) { this.goldN = h.gold; this.goldT.setText(kfmt(h.gold)).setScale(1.25); this.tweens.add({ targets: this.goldT, scale: 1, duration: 120 }); }
    if (h.combo !== this.comboN) {
      this.comboN = h.combo;
      this.combo.setText(h.combo > 1 ? `${h.combo} 콤보` : '');
      this.comboDmg.setText(h.combo > 1 ? `딜 +${Math.round(((h as any).comboMul - 1) * 100)}%` : '');
      if (h.combo > 1) { this.combo.setScale(1.35); this.tweens.add({ targets: this.combo, scale: 1, duration: 160, ease: 'Back.out' }); }
      this.combo.setColor(h.combo >= 30 ? '#ff3b2f' : h.combo >= 10 ? '#ff7a2c' : '#ffb02e');
      // 콤보 고비마다 화면 가운데 큰 글씨 (소리 없이 봐도 신나게)
      const MS: [number, string, string][] = [[10, '좋아!', '#ffb02e'], [25, '미쳤다!', '#ff7a2c'], [50, '출근길 무쌍', '#ff3b2f'], [100, '전설의 직장인', '#ff6ad5'], [200, '인간 태풍', '#5fd0ff']];
      const m = MS.find(([n]) => h.combo >= n && this.lastMs < n);
      if (m) { this.lastMs = m[0]; this.bigText(`${m[0]} 콤보!`, m[1], m[2]); }
      if (h.combo < this.lastMs) this.lastMs = h.combo < 10 ? 0 : this.lastMs;
    }
    const draw = (b: { g: Phaser.GameObjects.Graphics; y: number; color: number; hi: number }, v: number, pulse: boolean) => {
      const full = W - 146, w = Math.max(0, (full * v) / 100);
      b.g.clear();
      if (w < 6) return;
      const c = pulse && Math.sin(this.time.now / 80) > 0 ? 0xffffff : b.color;
      b.g.fillStyle(c, 1).fillRoundedRect(111, b.y - 12, w, 24, 12);
      b.g.fillStyle(b.hi, 0.9).fillRoundedRect(117, b.y - 9, Math.max(0, w - 12), 6, 3);
    };
    draw(this.gSqueeze, h.squeeze, h.squeeze > 80);
    draw(this.gSpecial, h.special, h.special >= 100);
    this.spReady.setVisible(h.special >= 100 && !h.whirl);
    this.danger.setAlpha(h.squeeze > 65 ? ((h.squeeze - 65) / 35) * (0.5 + 0.5 * Math.sin(this.time.now / 70)) : 0);
    this.btn.setVisible(h.special >= 100 && !h.whirl);
    const ws = Math.max(0, h.station - 2);
    if (ws !== this.winStart) {
      this.winStart = ws;
      const st = stationAt(h.station);
      if (!this.modeOn) { const bp = bestPassed(); this.lapT.setText(h.station === 0 ? `출발! 첫 역까지 버티기${bp ? ` · 최고 ${bp}역` : ''}` : `${st.lap ? `${st.lap + 1}바퀴 · ` : ''}${h.station}역 통과${bp ? ` · 최고 ${bp}역` : ''}`); }
    }
    this.dots.forEach((d, j) => {
      const i = ws + j, s = stationAt(i);
      if (this.names[j].getData('n') !== i) {
        this.names[j].setData('n', i).setText(s.name.length > 4 ? s.name.slice(0, 3) + '..' : s.name);
        d.setRadius(s.boss ? 11 : 8).setStrokeStyle(4, s.boss ? 0xff4d4d : s.crowd >= 120 ? 0xff9a2c : LINE.color);
      }
      const past = LINE.id !== 'l2' && i >= LOOP_LEN; // 종점 너머는 감춤
      d.setVisible(!past); this.names[j].setVisible(!past);
      const done = i < h.station, cur = i === h.station;
      d.setFillStyle(done ? LINE.color : cur ? (s.boss ? 0xff4d4d : LINE.color) : 0xffffff);
      d.setScale(cur ? (h.riding ? 1.25 + 0.15 * Math.sin(this.time.now / 120) : 1.6) : 1);
      this.names[j].setColor(cur ? '#ffffff' : s.boss ? '#ff8a8a' : done ? '#6f7887' : s.crowd >= 120 ? '#ffb15a' : '#aab2bf').setFontSize(cur ? '20px' : '18px');
    });
  }

  update() {
    // 점수는 굴러가듯 올라간다
    if (this.shownScore !== this.targetScore) {
      this.shownScore += Math.ceil((this.targetScore - this.shownScore) * 0.25);
      this.score.setText(kfmt(this.shownScore));
    }
  }

  onStation(s: { name: string; boss: boolean; open: boolean; final: boolean; crowd?: number }) {
    if (s.boss && s.open) return this.bossBanner(s.name);
    const c = this.add.container(W / 2, 380);
    const text = s.open ? `${s.name}역` : `이번 역은 ${s.name}`;
    const hell = (s.crowd ?? 0) >= 120;
    const sub = !s.open && hell ? `출근길 혼잡도 ${s.crowd}% · 승객이 쏟아집니다` : s.open ? '문이 열립니다' : s.boss ? '많은 승객이 탑승합니다' : s.final ? '내리실 역입니다' : '';
    c.add(this.add.rectangle(0, 0, 560, sub ? 132 : 96, 0xffffff, 0.96).setStrokeStyle(5, s.boss ? 0xff4d4d : LINE.color));
    c.add(this.add.text(0, sub ? -20 : 0, text, { fontFamily: DISPLAY, fontSize: '50px', color: '#1d1a24' }).setOrigin(0.5));
    if (sub) c.add(this.add.text(0, 34, sub, { fontFamily: BODY, fontSize: '24px', fontStyle: '700', color: s.boss || hell ? '#d6332c' : '#5b6470' }).setOrigin(0.5));
    c.setAlpha(0).setY(340);
    this.tweens.add({ targets: c, alpha: 1, y: 380, duration: 200, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, y: 360, delay: s.open ? 900 : 1500, duration: 220, onComplete: () => c.destroy() });
  }

  bossBanner(name: string) {
    // 경고 띠 + 큰 역 이름
    const c = this.add.container(W / 2, 470);
    const band = this.add.rectangle(0, 0, W + 40, 220, 0xc21f26);
    const stripes = this.add.graphics();
    stripes.fillStyle(0xffd23a, 1);
    for (let i = -10; i < 12; i++) { stripes.fillTriangle(i * 70 - 20, -110, i * 70 + 15, -110, i * 70 - 20, -80); }
    for (let i = -10; i < 12; i++) { stripes.fillTriangle(i * 70 + 20, 110, i * 70 - 15, 110, i * 70 + 20, 80); }
    stripes.fillRect(-W, -110, W * 2, 8); stripes.fillRect(-W, 102, W * 2, 8);
    c.add([band, stripes,
      this.add.text(0, -26, `${name}역`, { fontFamily: DISPLAY, fontSize: '96px', color: '#ffffff', stroke: '#5a0a0e', strokeThickness: 10 }).setOrigin(0.5),
      this.add.text(0, 54, '승객이 몰려옵니다', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffd23a' }).setOrigin(0.5)]);
    c.setScale(1.8, 0).setAlpha(1);
    this.tweens.add({ targets: c, scaleY: 1, scaleX: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, scaleY: 0, delay: 1300, duration: 200, onComplete: () => c.destroy() });
  }

  chiefBanner(name: string, n: number) {
    const c = this.add.container(W / 2, 560);
    const band = this.add.rectangle(0, 0, W + 60, 150, 0x1d1a24, 0.92).setAngle(-3);
    const edge = this.add.rectangle(0, 72, W + 60, 8, n === 2 ? 0x9fe8ff : 0xff3b2f).setAngle(-3);
    const t1 = this.add.text(0, -30, n === 2 ? '부보스 등장' : 'BOSS', { fontFamily: DISPLAY, fontSize: '34px', color: n === 2 ? '#9fe8ff' : '#ff3b2f' }).setOrigin(0.5).setAngle(-3);
    const t2 = this.add.text(0, 22, name, { fontFamily: DISPLAY, fontSize: '62px', color: '#ffffff', stroke: '#000000', strokeThickness: 8 }).setOrigin(0.5).setAngle(-3);
    c.add([band, edge, t1, t2]);
    c.x = W * 1.6;
    this.tweens.add({ targets: c, x: W / 2, duration: 180, ease: 'Cubic.out' });
    this.tweens.add({ targets: c, x: -W, delay: 1400, duration: 180, ease: 'Cubic.in', onComplete: () => c.destroy() });
  }

  // 큰 글자는 한 번에 하나만: 앞 글자가 끝나면 다음 것을 띄운다 (겹침 방지)
  bigQ: [string, string, string][] = []; bigBusy = false;
  bigText(main: string, sub: string, color: string) {
    if (this.bigBusy) { if (this.bigQ.length < 3) this.bigQ.push([main, sub, color]); return; }
    this.bigBusy = true;
    this.time.delayedCall(820, () => { this.bigBusy = false; const n = this.bigQ.shift(); if (n) this.bigText(...n); });
    const c = this.add.container(W / 2, FLOOR - 420);
    c.add(this.add.text(0, 0, main, { fontFamily: DISPLAY, fontSize: '104px', color, stroke: '#1d1a24', strokeThickness: 14 }).setOrigin(0.5));
    c.add(this.add.text(0, 90, sub, { fontFamily: DISPLAY, fontSize: '54px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5));
    c.setScale(2.4).setAngle(-6).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, angle: -4, duration: 160, ease: 'Back.out' });
    this.tweens.add({ targets: c, y: c.y - 60, alpha: 0, delay: 750, duration: 300, onComplete: () => c.destroy() });
  }

  cutin() {
    // 필살기 컷인: 사선 띠가 화면을 가로지른다
    const c = this.add.container(W / 2, 600).setAngle(-12);
    const band = this.add.rectangle(0, 0, W * 1.8, 200, 0x101425);
    const edge1 = this.add.rectangle(0, -100, W * 1.8, 10, 0x9fe8ff);
    const edge2 = this.add.rectangle(0, 100, W * 1.8, 10, 0x9fe8ff);
    const hero = this.add.image(-210, 30, hk('charge')).setScale(0.45).setTintFill(0x9fe8ff).setAlpha(0.35);
    const t = this.add.text(60, 0, '회오리 펀치', { fontFamily: DISPLAY, fontSize: '92px', color: '#ffffff', stroke: '#2a7fd6', strokeThickness: 10 }).setOrigin(0.5);
    c.add([band, edge1, edge2, hero, t]);
    c.x = W * 1.6;
    this.tweens.add({ targets: c, x: W / 2, duration: 140, ease: 'Cubic.out' });
    this.tweens.add({ targets: t, x: 90, duration: 400 });
    this.tweens.add({ targets: c, x: -W, delay: 420, duration: 140, ease: 'Cubic.in', onComplete: () => c.destroy() });
  }

  onFinish(reason: string) {
    this.btn.setVisible(false);
    const text = reason === 'arrived' ? '강남 하차 성공!' : '끼였다...';
    const t = this.add.text(W / 2, 560, text, { fontFamily: DISPLAY, fontSize: '100px', color: reason === 'arrived' ? '#ffd23a' : '#ff4d4d', stroke: '#1d1a24', strokeThickness: 14 }).setOrigin(0.5).setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.out' });
  }
}
