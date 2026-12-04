import Phaser from 'phaser';
import { RES, baseCam } from './res';
import { W, H, addBg } from './bg';
import { DISPLAY } from './game';
import { unlockAudio, sfx } from './sfx';
import { UPS, UP_KEYS, cost, buy, save, bestPassed, hk, CHARS, buyChar, selectChar, type UpKey } from './meta';

const BODY = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';

function button(scene: Phaser.Scene, x: number, y: number, label: string, onTap: () => void, w = 440, color = 0xff6b2c, bob = true) {
  const c = scene.add.container(x, y);
  const shadow = scene.add.rectangle(8, 10, w, 120, 0x1d1a24);
  const b = scene.add.rectangle(0, 0, w, 120, color).setStrokeStyle(6, 0x1d1a24).setInteractive({ useHandCursor: true });
  const t = scene.add.text(0, 0, label, { fontFamily: DISPLAY, fontSize: '54px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5);
  c.add([shadow, b, t]);
  b.on('pointerdown', () => { c.setScale(0.94); });
  b.on('pointerup', () => { c.setScale(1); unlockAudio(); sfx.punch(0.8); onTap(); });
  if (bob) scene.tweens.add({ targets: c, y: y - 8, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
  return c;
}

export class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x101425, 0.55);
    // 포스터 구도: 주인공 크게, 날아가는 승객
    const hero = this.add.image(W / 2 + 40, H - 420, hk('punch')).setScale(0.72);
    this.tweens.add({ targets: hero, y: H - 430, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
    const flyers = [[150, 640, 3, -30], [600, 560, 0, 40], [120, 900, 2, -70], [620, 860, 4, 60]] as const;
    flyers.forEach(([x, y0, look, a], i) => {
      const y = y0 + (H - 1280) * 0.6;
      const p = this.add.image(x, y, `p${look}_fly`).setScale(0.48 * (i % 2 ? 1 : -1), 0.48).setAngle(a);
      this.tweens.add({ targets: p, angle: a + (i % 2 ? 20 : -20), y: y - 14, yoyo: true, repeat: -1, duration: 600 + i * 120, ease: 'Sine.inOut' });
    });
    this.add.image(W / 2 + 150, H - 580, 'spark').setScale(0.9).setAlpha(0.95);
    // 타이틀: 2호선 역 표지판 느낌의 작은 띠 + 두 줄 큰 제목
    const tag = this.add.container(W / 2, 120).setAngle(-4);
    tag.add(this.add.rectangle(0, 0, 300, 64, 0x2fb24a).setStrokeStyle(5, 0x1d1a24));
    tag.add(this.add.circle(-112, 0, 22, 0xffffff).setStrokeStyle(4, 0x1d1a24));
    tag.add(this.add.text(-112, 1, '2', { fontFamily: DISPLAY, fontSize: '30px', color: '#2fb24a' }).setOrigin(0.5));
    tag.add(this.add.text(18, 1, '지하철', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffffff' }).setOrigin(0.5));
    const t1 = this.add.text(W / 2, 222, '오늘도 무사히', { fontFamily: DISPLAY, fontSize: '96px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 16 }).setOrigin(0.5).setAngle(-4);
    const t2 = this.add.text(W / 2 + 10, 338, '내릴 수 있을까', { fontFamily: DISPLAY, fontSize: '96px', color: '#ff6b2c', stroke: '#1d1a24', strokeThickness: 16 }).setOrigin(0.5).setAngle(-4);
    [tag, t1, t2].forEach((o, i) => { o.setScale(0); this.tweens.add({ targets: o, scale: 1, delay: 120 + i * 140, duration: 260, ease: 'Back.out' }); });
    if (save.records.length) this.add.text(W / 2, 506, `최고 기록  ${save.records[0].score}점 · ${bestPassed()}역`, { fontFamily: DISPLAY, fontSize: '30px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    this.add.text(W / 2, 440, '2호선 순환, 몇 역까지 버틸 수 있을까', { fontFamily: BODY, fontSize: '28px', fontStyle: '900', color: '#ffffff', backgroundColor: '#101425d9', padding: { x: 22, y: 10 } }).setOrigin(0.5);
    button(this, W / 2, H - 210, '탭해서 탑승', () => this.scene.start('game'));
    button(this, W / 2 - 160, H - 82, '캐릭터', () => this.scene.start('chars'), 280, 0x7a4fd6, false).setScale(0.75);
    button(this, W / 2 + 160, H - 82, '업그레이드', () => this.scene.start('shop'), 280, 0x2f6fd6, false).setScale(0.75);
    const gt = this.add.text(W - 24, 24, `G ${save.gold}`, { fontFamily: DISPLAY, fontSize: '36px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(1, 0);
    gt.setDepth(10);
  }
}

export class Result extends Phaser.Scene {
  constructor() { super('result'); }
  create(d: { score: number; reason: 'arrived' | 'squeezed'; station: string; stats: { hits: number; misses: number; maxCombo: number; bestMulti: number }; gold?: number; passed?: number; rec?: { newBest: boolean; rank: number } }) {
    baseCam(this);
    addBg(this);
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
    if (d.rec?.newBest) {
      const nb = this.add.text(W / 2 - 30, cy + 30, '신기록!', { fontFamily: DISPLAY, fontSize: '30px', color: '#ffffff', backgroundColor: '#ff3b2f', padding: { x: 12, y: 4 } }).setAngle(-6).setScale(0);
      this.tweens.add({ targets: nb, scale: 1, delay: 1100, duration: 220, ease: 'Back.out' });
    } else if (d.rec) this.add.text(W / 2 + 92, cy + 40, `내 기록 ${d.rec.rank}위`, { fontFamily: BODY, fontSize: '22px', fontStyle: '900', color: '#6b6f7a' });
    this.add.text(W / 2 - 260, cy + 236, title, { fontFamily: DISPLAY, fontSize: '40px', color: '#' + gcol.toString(16).padStart(6, '0') });

    // 스탯 2x2 타일
    const rows: [string, string][] = [
      ['때린 횟수', `${d.stats.hits}`],
      ['최대 콤보', `${d.stats.maxCombo}`],
      ['통과한 역', `${d.passed ?? 0}역`],
      ['정확도', `${Math.round(acc * 100)}%`],
    ];
    rows.forEach(([k, v], i) => {
      const x = W / 2 - 270 + (i % 2) * 280, y = cy + 320 + Math.floor(i / 2) * 150;
      g.fillStyle(0xece6d6, 1).fillRoundedRect(x, y, 260, 130, 18);
      const lab = this.add.text(x + 22, y + 20, k, { fontFamily: BODY, fontSize: '22px', fontStyle: '700', color: '#6b6f7a' });
      const val = this.add.text(x + 22, y + 52, v, { fontFamily: DISPLAY, fontSize: '56px', color: '#1d1a24' });
      [lab, val].forEach((t) => { t.setAlpha(0); this.tweens.add({ targets: t, alpha: 1, delay: 300 + i * 120, duration: 200 }); });
    });
    const hero = this.add.image(W / 2, H - 250, hk(win ? 'finish' : 'charge')).setScale(0.34);
    if (!win) hero.setTint(0xffb0b0);
    this.tweens.add({ targets: hero, y: H - 258, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
    // 골드: 죽어도 남는다
    const gl = this.add.text(W / 2, cy + ch + 46, `+${d.gold ?? 0} 골드  ·  보유 ${save.gold}`, { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: gl, alpha: 1, delay: 800, duration: 200 });
    button(this, W / 2 - 175, H - 130, '업그레이드', () => this.scene.start('shop'), 290, 0x2f6fd6, false);
    button(this, W / 2 + 165, H - 130, '다시 출근', () => this.scene.start('game'), 330);
  }
}

// 상점: 판이 끝나도 남는 골드로 능력치를 올리고 다시 탄다
export class Shop extends Phaser.Scene {
  constructor() { super('shop'); }
  create() {
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.88);
    const top = Math.max(90, (H - 1280) / 2 + 90);
    this.add.text(W / 2, top, '출근 전 준비', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5);
    const goldT = this.add.text(W / 2, top + 76, '', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    const rows: (() => void)[] = [];
    const refresh = () => { goldT.setText(`보유 골드  G ${save.gold}`); rows.forEach((r) => r()); };
    UP_KEYS.forEach((k: UpKey, i) => {
      const U = UPS[k];
      const y = top + 190 + i * 140;
      const c = this.add.container(W / 2, y);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.35).fillRoundedRect(-320 + 6, -64 + 7, 640, 128, 20);
      g.fillStyle(0x1c2030, 1).fillRoundedRect(-320, -64, 640, 128, 20);
      g.lineStyle(4, U.color, 1).strokeRoundedRect(-320, -64, 640, 128, 20);
      c.add(g);
      c.add(this.add.circle(-250, 0, 46, 0x0b0d1a).setStrokeStyle(3, U.color));
      const ic = this.add.image(-250, 0, 'fx_' + U.icon).setTint(U.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.42);
      c.add(ic);
      this.tweens.add({ targets: ic, angle: 360, duration: 7000, repeat: -1 });
      const name = this.add.text(-180, -50, U.name, { fontFamily: DISPLAY, fontSize: '34px', color: '#ffffff' });
      const lv = this.add.text(-180 + name.width + 12, -44, '', { fontFamily: DISPLAY, fontSize: '26px', color: '#' + U.color.toString(16).padStart(6, '0') });
      const desc = this.add.text(-180, -2, '', { fontFamily: BODY, fontSize: '21px', fontStyle: '700', color: '#cfd5df', wordWrap: { width: 340, useAdvancedWrap: true } });
      // 레벨 칸 10개: 몇 번까지 올릴 수 있는지 한눈에
      const pips = Array.from({ length: Math.min(10, U.max) }, (_, j) => this.add.rectangle(-180 + j * 31 + 13, 42, 26, 10, 0x3a3f50).setStrokeStyle(2, 0x0b0d1a));
      c.add(pips);
      const bb = this.add.rectangle(230, 0, 150, 86, 0xf5c542).setStrokeStyle(4, 0x1d1a24).setInteractive({ useHandCursor: true });
      const bt = this.add.text(230, 0, '', { fontFamily: DISPLAY, fontSize: '32px', color: '#1d1a24', align: 'center' }).setOrigin(0.5);
      c.add([name, lv, desc, bb, bt]);
      rows.push(() => {
        const l = save.up[k], max = l >= U.max, price = cost(k, l), ok = !max && save.gold >= price;
        lv.setText(max ? 'MAX' : `Lv ${l}/${U.max}`);
        desc.setText(l === 0 ? `다음: ${U.desc(1)}` : `현재: ${U.desc(l)}`);
        pips.forEach((pp, j) => pp.setFillStyle(j < Math.floor((l * pips.length) / U.max) ? U.color : 0x3a3f50));
        bt.setText(max ? 'MAX' : `G ${price}`);
        bb.setFillStyle(max ? 0x3a3f50 : ok ? 0xf5c542 : 0x5a5f6e);
        bt.setColor(max || !ok ? '#aab2bf' : '#1d1a24');
      });
      bb.on('pointerdown', () => bb.setScale(0.94));
      bb.on('pointerout', () => bb.setScale(1));
      bb.on('pointerup', () => {
        bb.setScale(1);
        unlockAudio();
        if (buy(k)) {
          sfx.punch(1);
          const f = this.add.image(W / 2 - 250, y, 'fx_flare_01').setTint(U.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2);
          this.tweens.add({ targets: f, scale: 1.6, alpha: 0, duration: 380, onComplete: () => f.destroy() });
          c.setScale(1.04); this.tweens.add({ targets: c, scale: 1, duration: 160 });
          refresh();
        } else {
          sfx.bonk();
          this.tweens.add({ targets: c, x: W / 2 + 10, yoyo: true, repeat: 2, duration: 40, onComplete: () => c.setX(W / 2) });
        }
      });
      c.setAlpha(0).setX(W / 2 + 60);
      this.tweens.add({ targets: c, alpha: 1, x: W / 2, delay: 60 * i, duration: 240, ease: 'Cubic.out' });
    });
    refresh();
    button(this, W / 2, H - 150, '출발하기', () => this.scene.start('game'));
    const back = this.add.text(W / 2, H - 50, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
}

// 캐릭터 고르기 / 해금
export class Chars extends Phaser.Scene {
  constructor() { super('chars'); }
  create() {
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.88);
    const top = Math.max(90, (H - 1280) / 2 + 90);
    this.add.text(W / 2, top, '캐릭터', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5);
    const goldT = this.add.text(W / 2, top + 76, '', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    const cards: (() => void)[] = [];
    const refresh = () => { goldT.setText(`보유 골드  G ${save.gold}`); cards.forEach((f) => f()); };
    CHARS.forEach((ch, i) => {
      const cx = W / 2 + (i % 2 ? 160 : -160), cy = top + 140 + 230 + Math.floor(i / 2) * 470;
      const c = this.add.container(cx, cy);
      const g = this.add.graphics();
      c.add(g);
      const img = this.add.image(0, 70, `${ch.id}_idle`).setOrigin(0.5, 1).setScale(0.46);
      const name = this.add.text(0, 78, ch.name, { fontFamily: DISPLAY, fontSize: '34px', color: '#ffffff' }).setOrigin(0.5, 0);
      const perk = this.add.text(0, 120, ch.perkText, { fontFamily: BODY, fontSize: '20px', fontStyle: '700', color: '#cfd5df', align: 'center', wordWrap: { width: 280 } }).setOrigin(0.5, 0);
      const bb = this.add.rectangle(0, 185, 220, 60, 0xf5c542).setStrokeStyle(4, 0x1d1a24);
      const bt = this.add.text(0, 185, '', { fontFamily: DISPLAY, fontSize: '28px', color: '#1d1a24' }).setOrigin(0.5);
      c.add([img, name, perk, bb, bt]);
      c.setSize(300, 450).setInteractive({ useHandCursor: true });
      cards.push(() => {
        const own = save.chars.includes(ch.id), sel = save.sel === ch.id;
        g.clear();
        g.fillStyle(sel ? 0x24304a : 0x1c2030, 1).fillRoundedRect(-150, -225, 300, 450, 24);
        g.lineStyle(sel ? 8 : 4, sel ? 0xffd23a : own ? 0x4a5168 : 0x3a3f50, 1).strokeRoundedRect(-150, -225, 300, 450, 24);
        img.clearTint(); if (!own) img.setTint(0x30344a);
        bt.setText(sel ? '출근 중' : own ? '선택' : `G ${ch.cost}`);
        bb.setFillStyle(sel ? 0xffd23a : own ? 0x2fb24a : save.gold >= ch.cost ? 0xf5c542 : 0x5a5f6e);
      });
      c.on('pointerup', () => {
        if (save.chars.includes(ch.id)) { selectChar(ch.id); sfx.punch(0.8); }
        else if (buyChar(ch.id)) { sfx.boom(); this.cameras.main.flash(150, 255, 240, 200); }
        else { sfx.bonk(); this.tweens.add({ targets: c, x: cx + 10, yoyo: true, repeat: 2, duration: 40, onComplete: () => c.setX(cx) }); }
        c.setScale(1.04); this.tweens.add({ targets: c, scale: 1, duration: 160 });
        refresh();
      });
    });
    refresh();
    button(this, W / 2, H - 150, '출발하기', () => this.scene.start('game'));
    const back = this.add.text(W / 2, H - 50, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
}
