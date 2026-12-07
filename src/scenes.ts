import Phaser from 'phaser';
import { RES, baseCam } from './res';
import { W, H, addBg } from './bg';
import { DISPLAY } from './game';
import { unlockAudio, sfx, calm, toggleCalm } from './sfx';
import { music } from './music';
import { ACHS, achMul, achDone, achClaimed, achReady, claimAch, life, MOB_INFO, BOSS_INFO, codexSeen } from './achieve';
import { C, LINES, LINE, setLine } from './config';
import { RAR, SLOT_NAME, MAX_LV, BOX_COST, items, equipped, isEquipped, openBox, openBoxes, equip, sell, sellPrice, enhance, enhanceCost, enhanceRate, statText, itemName, rarName, rarColor, tier, mates, merge, mergeAll, type Item, type Slot } from './gear';
import { UPS, UP_KEYS, cost, buy, save, bestPassed, hk, xpState, CHARS, buyChar, selectChar, PETS, ownsPet, curPet, petTap, dunLeft, useDun, DUN_PER_DAY, COSTUMES, ownsCostume, wearing, costumeTap, CHARS as CH2, kfmt, persist, daily, MISSIONS, ATTEND, attend, canAttend, missionGold, missionsReady, modeBest, HARD_UNLOCK, offlinePending, claimOffline, touchSeen, OFFLINE_CAP_MIN, type UpKey } from './meta';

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


// 캐릭터 · 장비 · 업그레이드 사이를 오가는 위쪽 탭
function tabs(scene: Phaser.Scene, cur: string) {
  const list: [string, string][] = [['chars', '캐릭터'], ['cos', '코스튬'], ['pets', '펫'], ['gear', '장비'], ['shop', '강화']];
  list.forEach(([k, label], i) => {
    const x = W / 2 + (i - 2) * 138, on = k === cur;
    const r = scene.add.rectangle(x, 30, 128, 48, on ? 0xffd23a : 0x232838).setStrokeStyle(3, 0x0b0d1a).setDepth(20);
    scene.add.text(x, 30, label, { fontFamily: DISPLAY, fontSize: '24px', color: on ? '#1d1a24' : '#cfd5df' }).setOrigin(0.5).setDepth(21);
    if (!on) r.setInteractive({ useHandCursor: true }).on('pointerup', () => scene.scene.start(k));
  });
}

export class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x101425, 0.55);
    // 설정 알약 버튼 2개: 소리, 흔들림·진동
    const pill = (x: number, label: () => string, tap: () => void) => {
      const t = this.add.text(x, 34, label(), { fontFamily: BODY, fontSize: '22px', fontStyle: '900', color: '#ffffff', backgroundColor: '#1d1a24cc', padding: { x: 14, y: 8 } }).setDepth(50).setInteractive({ useHandCursor: true });
      t.on('pointerup', () => { unlockAudio(); tap(); t.setText(label()); });
      return t;
    };
    const p1 = pill(24, () => `소리 ${music.muted ? '끔' : '켬'}`, () => music.toggleMute());
    pill(p1.x + p1.width + 10, () => `흔들림 ${calm ? '약하게' : '켬'}`, () => toggleCalm());
    // 포스터 구도: 주인공 크게, 날아가는 승객
    // 뒤에서 천천히 도는 집중선 (정지 화면이어도 움직이게)
    const rays = this.add.graphics().setPosition(W / 2 + 40, H - 640).setAlpha(0);
    for (let k = 0; k < 18; k++) {
      const a0 = (k / 18) * Math.PI * 2, a1 = a0 + Math.PI / 30;
      rays.fillStyle(k % 2 ? 0xffd23a : 0xff6b2c, 0.16).fillTriangle(0, 0, Math.cos(a0) * 1100, Math.sin(a0) * 1100, Math.cos(a1) * 1100, Math.sin(a1) * 1100);
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 24000, repeat: -1 });
    this.tweens.add({ targets: rays, alpha: 1, delay: 700, duration: 500 });
    // 주인공: 아래에서 쾅 착지 → 좌우 번갈아 펀치
    const hero = this.add.image(W / 2 + 40, H + 400, hk('punch')).setScale(0.72);
    this.tweens.add({ targets: hero, y: H - 420, delay: 550, duration: 260, ease: 'Quad.in', onComplete: () => {
      this.cameras.main.shake(160, 0.012); sfx.punch(1.1);
      for (let k = 0; k < 10; k++) {
        const d = this.add.circle(W / 2 + 40 + Phaser.Math.Between(-140, 140), H - 230, Phaser.Math.Between(10, 22), 0xd8d2c4, 0.8);
        this.tweens.add({ targets: d, x: d.x + Phaser.Math.Between(-120, 120), y: d.y - Phaser.Math.Between(20, 80), alpha: 0, scale: 2, duration: 500, onComplete: () => d.destroy() });
      }
      this.tweens.add({ targets: hero, y: H - 430, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
      let alt = false;
      this.time.addEvent({ delay: 1400, loop: true, callback: () => {
        alt = !alt; hero.setTexture(hk(alt ? 'punch2' : 'punch'));
        hero.setScale(0.8, 0.66); this.tweens.add({ targets: hero, scaleX: 0.72, scaleY: 0.72, duration: 180, ease: 'Back.out' });
        const sp = this.add.image(W / 2 + 190, H - 600, 'spark').setScale(0.3);
        this.tweens.add({ targets: sp, scale: 1.1, alpha: 0, duration: 260, onComplete: () => sp.destroy() });
      } });
    } });
    const flyers = [[150, 640, 3, -30], [600, 560, 0, 40], [120, 900, 2, -70], [620, 860, 4, 60]] as const;
    flyers.forEach(([x, y0, look, a], i) => {
      const y = y0 + (H - 1280) * 0.6;
      const p = this.add.image(x < W / 2 ? -200 : W + 200, y + 200, `p${look}_fly`).setScale(0.48 * (i % 2 ? 1 : -1), 0.48).setAngle(a * 4);
      // 승객들이 화면 밖에서 날아 들어온다
      this.tweens.add({ targets: p, x, y, angle: a, delay: 820 + i * 90, duration: 380, ease: 'Back.out', onComplete: () =>
        this.tweens.add({ targets: p, angle: a + (i % 2 ? 20 : -20), y: y - 14, yoyo: true, repeat: -1, duration: 600 + i * 120, ease: 'Sine.inOut' }) });
    });

    // 타이틀: 2호선 역 표지판 느낌의 작은 띠 + 두 줄 큰 제목
    setLine((save as any).line ?? 'l2');
    const tag = this.add.container(W / 2, 120).setAngle(-4);
    tag.add(this.add.rectangle(0, 0, 300, 64, LINE.color).setStrokeStyle(5, 0x1d1a24));
    tag.add(this.add.circle(-112, 0, 22, 0xffffff).setStrokeStyle(4, 0x1d1a24));
    tag.add(this.add.text(-112, 1, LINE.short, { fontFamily: DISPLAY, fontSize: '30px', color: LINE.css }).setOrigin(0.5));
    tag.add(this.add.text(18, 1, '지하철', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffffff' }).setOrigin(0.5));
    const t1 = this.add.text(W / 2, 222, '오늘도 무사히', { fontFamily: DISPLAY, fontSize: '96px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 16 }).setOrigin(0.5).setAngle(-4);
    const t2 = this.add.text(W / 2 + 10, 338, '내릴 수 있을까', { fontFamily: DISPLAY, fontSize: '96px', color: '#ff6b2c', stroke: '#1d1a24', strokeThickness: 16 }).setOrigin(0.5).setAngle(-4);
    // 제목은 크게 떨어지듯 쾅쾅 찍힌다
    [tag, t1, t2].forEach((o, i) => { o.setScale(3).setAlpha(0); this.tweens.add({ targets: o, scale: 1, alpha: 1, delay: 80 + i * 150, duration: 200, ease: 'Quad.in', onComplete: () => { this.cameras.main.shake(90, 0.006 + i * 0.002); sfx.bonk(); } }); });
    if (save.records.length) this.add.text(W / 2, 506, `최고 기록  ${kfmt(save.records[0].score)}점 · ${bestPassed()}역`, { fontFamily: DISPLAY, fontSize: '30px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    const lineNew = LINES.some((l) => l.id !== 'l2' && bestPassed() >= l.unlock && !((save as any).seenLines ?? []).includes(l.id));
    const lp = this.add.text(W / 2, 440, `${LINE.name} · 노선 바꾸기 ▸`, { fontFamily: BODY, fontSize: '28px', fontStyle: '900', color: '#ffffff', backgroundColor: '#101425d9', padding: { x: 22, y: 10 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    lp.on('pointerup', () => { sfx.open(); this.linePopup(); });
    if (lineNew) { const dot = this.add.circle(lp.x + lp.width / 2 - 6, lp.y - lp.height / 2 + 4, 12, 0xff3b2f).setStrokeStyle(3, 0xffffff); this.tweens.add({ targets: dot, scale: 1.3, yoyo: true, repeat: -1, duration: 400 }); }
    button(this, W / 2, H - 210, '탭해서 탑승', () => this.scene.start('game', { mode: 'normal' }));
    // 아래 메뉴 4칸
    ([['캐릭터', 'chars', 0x7a4fd6], ['장비', 'gear', 0xc2453c], ['강화', 'shop', 0x2f6fd6], ['모드', 'dungeon', 0x1d8f6a], ['미션', 'missions', 0xd68a1d], ['업적', 'codex', 0x8a5a2b]] as const).forEach(([label, key, col], i) => {
      const bt = button(this, W / 2 + (i - 2.5) * 116, H - 82, label, () => this.scene.start(key), 200, col, false).setScale(0.55);
      if ((key === 'missions' && missionsReady()) || (key === 'codex' && achReady())) {
        const dot = this.add.circle(bt.x + 54, bt.y - 30, 13, 0xff3b2f).setStrokeStyle(3, 0xffffff).setDepth(20);
        this.tweens.add({ targets: dot, scale: 1.3, yoyo: true, repeat: -1, duration: 400 });
      }
    });
    // 방치 보상: 5분 넘게 쉬었으면 모인 골드를 보여준다
    const off = offlinePending();
    if (off.min >= 5 && off.gold > 0) this.time.delayedCall(1300, () => this.offlinePopup(off.min, off.gold));
    else touchSeen();
    const gt = this.add.text(W - 24, 24, `Lv ${xpState().lv}   G ${kfmt(save.gold)}`, { fontFamily: DISPLAY, fontSize: '36px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(1, 0);
    gt.setDepth(10);
  }

  linePopup() {
    const s = save as any;
    s.seenLines = LINES.filter((l) => bestPassed() >= l.unlock).map((l) => l.id); persist();
    const objs: Phaser.GameObjects.GameObject[] = [];
    const close = () => objs.forEach((o) => o.destroy());
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7).setDepth(100).setInteractive();
    dim.on('pointerup', close); objs.push(dim);
    const ch = 100, gap = 8, total = LINES.length * (ch + gap) + 90, top = Math.max(10, H / 2 - total / 2);
    objs.push(this.add.text(W / 2, top + 34, '노선 선택', { fontFamily: DISPLAY, fontSize: '48px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 9 }).setOrigin(0.5).setDepth(101));
    LINES.forEach((l, i) => {
      const y = top + 84 + i * (ch + gap) + ch / 2, open = bestPassed() >= l.unlock, on = l.id === LINE.id;
      const g = this.add.graphics().setDepth(101);
      g.fillStyle(on ? 0x262b3e : 0x1c2030, 1).fillRoundedRect(30, y - ch / 2, W - 60, ch, 16);
      g.lineStyle(on ? 5 : 3, open ? l.color : 0x3a3f50, 1).strokeRoundedRect(30, y - ch / 2, W - 60, ch, 16);
      g.fillStyle(open ? l.color : 0x3a3f50, 1).fillCircle(84, y, 32);
      objs.push(g);
      objs.push(this.add.text(84, y, l.short, { fontFamily: DISPLAY, fontSize: '32px', color: '#ffffff' }).setOrigin(0.5).setDepth(102));
      objs.push(this.add.text(134, y - 42, l.name + (l.id === 'l2' ? '  ∞ 무한 순환' : (s.cleared ?? {})[l.id] ? '  ✔ 완주' : '') + (on ? '  (선택됨)' : ''), { fontFamily: DISPLAY, fontSize: '27px', color: open ? '#ffffff' : '#7d8596' }).setDepth(102));
      objs.push(this.add.text(134, y - 6, open ? l.rule : `최고 기록 ${l.unlock}역을 넘기면 열립니다`, { fontFamily: BODY, fontSize: '18px', fontStyle: '700', color: '#cfd5df' }).setDepth(102));
      objs.push(this.add.text(134, y + 22, `${l.stops[0][0]} → ${l.stops[l.stops.length - 1][0]} · ${l.id === 'l2' ? '끝없이 돎' : `종점까지 ${l.stops.length}개 역`} · 보스 ${l.stops.filter((x) => x[1] === 'b').length}`, { fontFamily: BODY, fontSize: '15px', fontStyle: '700', color: '#8a93a3' }).setDepth(102));
      const z = this.add.zone(W / 2, y, W - 60, ch).setDepth(103).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => {
        if (!open) { sfx.error(); return; }
        s.line = l.id; persist(); sfx.select();
        this.scene.restart();
      });
      objs.push(z);
    });
  }

  offlinePopup(min: number, gold: number) {
    const c = this.add.container(W / 2, H / 2).setDepth(100);
    const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(0xfaf7ef, 1).fillRoundedRect(-280, -230, 560, 460, 28);
    g.lineStyle(6, 0x1d1a24, 1).strokeRoundedRect(-280, -230, 560, 460, 28);
    const h = Math.floor(min / 60), m = min % 60;
    c.add([dim, g,
      this.add.text(0, -170, '퇴근한 동안', { fontFamily: DISPLAY, fontSize: '44px', color: '#1d1a24' }).setOrigin(0.5),
      this.add.text(0, -110, `${h ? `${h}시간 ` : ''}${m}분 동안 골드가 쌓였어요${min >= OFFLINE_CAP_MIN ? ' (최대)' : ''}`, { fontFamily: BODY, fontSize: '24px', fontStyle: '900', color: '#6b6f7a' }).setOrigin(0.5),
      this.add.circle(-150, -10, 40, 0xf5c542).setStrokeStyle(5, 0x1d1a24),
      this.add.text(-150, -8, 'G', { fontFamily: DISPLAY, fontSize: '46px', color: '#8a5a00' }).setOrigin(0.5),
      this.add.text(-90, -10, kfmt(gold), { fontFamily: DISPLAY, fontSize: '80px', color: '#1d1a24' }).setOrigin(0, 0.5),
      this.add.text(0, 70, `최고 기록이 높을수록 많이 쌓여요 · 최대 ${OFFLINE_CAP_MIN / 60}시간`, { fontFamily: BODY, fontSize: '20px', fontStyle: '700', color: '#8a8f9a' }).setOrigin(0.5)]);
    const bt = this.add.rectangle(0, 160, 320, 90, 0xff6b2c).setStrokeStyle(5, 0x1d1a24).setInteractive({ useHandCursor: true });
    c.add([bt, this.add.text(0, 160, '받기', { fontFamily: DISPLAY, fontSize: '46px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 6 }).setOrigin(0.5)]);
    c.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
    bt.on('pointerup', () => {
      unlockAudio(); claimOffline(); sfx.coin();
      for (let k = 0; k < 14; k++) {
        const coin = this.add.circle(W / 2 + Phaser.Math.Between(-120, 120), H / 2, 16, 0xf5c542).setStrokeStyle(3, 0x1d1a24).setDepth(101);
        this.tweens.add({ targets: coin, x: W - 120, y: 44, delay: k * 30, duration: 500, ease: 'Cubic.in', onComplete: () => coin.destroy() });
      }
      this.tweens.add({ targets: c, alpha: 0, scale: 0.8, duration: 200, onComplete: () => { c.destroy(); this.scene.restart(); } });
    });
  }
}

export class Result extends Phaser.Scene {
  constructor() { super('result'); }
  create(d: { score: number; reason: 'arrived' | 'squeezed'; station: string; stats: { hits: number; misses: number; maxCombo: number; bestMulti: number }; gold?: number; passed?: number; rec?: { newBest: boolean; rank: number }; mode?: string; rush?: number; kills?: number; mb?: { best: number; isNew: boolean }; line?: string }) {
    music.play('end');
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.86);
    const win = d.reason === 'arrived';
    const top = Math.max(110, (H - 1180) / 2 + 110);
    // 결과 타이틀 띠
    const band = this.add.container(W / 2, top);
    band.add(this.add.rectangle(0, 0, W + 40, 104, win ? 0x2fb24a : 0xc21f26).setAngle(-3));
    band.add(this.add.text(0, 0, d.mode === 'gold' ? '월급날 특급 종료!' : d.mode === 'boss' ? `보스 ${d.rush ?? 0}마리 처치` : d.mode === 'time' ? `60초 동안 ${d.kills ?? 0}명!` : d.mode === 'endless' ? `보스 ${d.rush ?? 0}마리 연속 격파` : d.mode === 'hard' ? `야근 모드 ${d.passed ?? 0}역` : d.line ? `${d.line} 완주!` : win ? `${d.station}역 하차 성공!` : `${d.station}역에서 끼였다`, { fontFamily: DISPLAY, fontSize: '60px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5).setAngle(-3));
    band.setScale(1.6, 0); this.tweens.add({ targets: band, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.out' });
    if (d.mb) {
      const mt = this.add.text(W / 2, top + 76, d.mb.isNew ? '모드 신기록!' : `모드 최고 기록 ${kfmt(d.mb.best)}`, { fontFamily: DISPLAY, fontSize: '30px', color: d.mb.isNew ? '#ffd23a' : '#cfd5df', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5).setDepth(5);
      if (d.mb.isNew) { this.tweens.add({ targets: mt, scale: 1.12, yoyo: true, repeat: -1, duration: 420 }); this.time.delayedCall(900, () => sfx.fanfare()); }
    }

    // 카드
    const cy = top + 120, ch = 640;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(W / 2 - 300 + 8, cy + 12, 600, ch, 28);
    g.fillStyle(0xfaf7ef, 1).fillRoundedRect(W / 2 - 300, cy, 600, ch, 28);
    g.lineStyle(6, 0x1d1a24, 1).strokeRoundedRect(W / 2 - 300, cy, 600, ch, 28);
    this.add.text(W / 2 - 260, cy + 40, '오늘의 출근 점수', { fontFamily: BODY, fontSize: '26px', fontStyle: '900', color: '#6b6f7a' });
    const sc = this.add.text(W / 2 - 262, cy + 74, '0', { fontFamily: DISPLAY, fontSize: '130px', color: '#1d1a24' });
    let lastTick = 0;
    this.tweens.addCounter({ from: 0, to: d.score, duration: 1000, ease: 'Cubic.out', onUpdate: (t) => {
      sc.setText(kfmt(t.getValue() ?? 0));
      // 숫자가 올라가는 동안 틱 소리 + 살짝 튀기
      const now = this.time.now; if (now - lastTick > 70) { lastTick = now; sfx.click(); sc.setScale(1.06); this.tweens.add({ targets: sc, scale: 1, duration: 60 }); }
    } });
    sc.setFontSize(d.score >= 1e6 ? '96px' : '130px');

    // 등급 도장
    const total = d.stats.hits + d.stats.misses;
    const acc = total ? d.stats.hits / total : 0;
    const pp = d.passed ?? 0;
    // 등급은 내 기록 대비: 신기록이면 S/A, 기록 근처면 B, 보스 1마리라도 잡았거나 첫 역을 넘겼으면 C가 아니다
    const bestP = Math.max(1, bestPassed()), ratio = pp / bestP, nb = !!d.rec?.newBest && pp >= 3;
    const [grade, gcol, title] = nb && pp >= 10 ? ['S', 0xff3b2f, '출근길 지배자'] : nb ? ['A', 0xff7a2c, '신기록 출근러'] : ratio >= 0.8 ? ['A', 0xff7a2c, '프로 출근러'] : ratio >= 0.5 || pp >= 4 ? ['B', 0x2f6fd6, '오늘도 무사히'] : ['C', 0x6b6f7a, '오늘은 졌다'];
    const stamp = this.add.container(W / 2 + 262, cy + 20).setAngle(12).setDepth(6); // 카드 모서리에 쾅 찍힌 도장
    stamp.add(this.add.circle(0, 0, 80, 0xfaf7ef).setStrokeStyle(10, gcol));
    stamp.add(this.add.circle(0, 0, 64).setStrokeStyle(3, gcol));
    stamp.add(this.add.text(0, -6, grade, { fontFamily: DISPLAY, fontSize: '96px', color: '#' + gcol.toString(16).padStart(6, '0') }).setOrigin(0.5));
    stamp.setScale(3).setAlpha(0);
    this.tweens.add({ targets: stamp, scale: 1, alpha: 1, delay: 1050, duration: 180, ease: 'Quad.in', onComplete: () => { this.cameras.main.shake(140, 0.01); sfx.boom(); } });
    if (d.rec?.newBest) {
      const nb = this.add.text(W / 2 - 30, cy + 30, '신기록!', { fontFamily: DISPLAY, fontSize: '30px', color: '#ffffff', backgroundColor: '#ff3b2f', padding: { x: 12, y: 4 } }).setAngle(-6).setScale(0);
      this.tweens.add({ targets: nb, scale: 1, delay: 1100, duration: 220, ease: 'Back.out' });
    } else if (d.rec) this.add.text(W / 2 - 30, cy + 40, `내 기록 ${d.rec.rank}위`, { fontFamily: BODY, fontSize: '22px', fontStyle: '900', color: '#6b6f7a' });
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
      const num = parseInt(v, 10), suf = v.replace(/^\d+/, '');
      [lab, val].forEach((t) => { t.setAlpha(0); t.y += 24; this.tweens.add({ targets: t, alpha: 1, y: t.y - 24, delay: 300 + i * 120, duration: 260, ease: 'Back.out' }); });
      if (num > 0) this.tweens.addCounter({ from: 0, to: num, delay: 300 + i * 120, duration: 600, ease: 'Cubic.out', onUpdate: (t) => val.setText(Math.round(t.getValue() ?? 0) + suf) });
    });
    const hs = Phaser.Math.Clamp((H - 180 - (cy + ch - 60)) / 612, 0.26, 0.5);
    const hero = this.add.image(W / 2 - 230, H - 180, hk(win ? 'finish' : 'hurt')).setOrigin(0.5, 1).setDepth(5);
    hero.setScale(0); this.tweens.add({ targets: hero, scale: hs, delay: 500, duration: 300, ease: 'Back.out' });
    if (win) this.tweens.add({ targets: hero, y: hero.y - 10, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.inOut', delay: 800 });
    else this.tweens.add({ targets: hero, angle: { from: -3, to: 3 }, yoyo: true, repeat: -1, duration: 90, delay: 800 }); // 억울해서 부들부들
    // 다음 목표: 최고 기록까지 몇 역 남았는지 → 한 판 더 하게
    const best = bestPassed();
    const goal = d.rec?.newBest ? '최고 기록 갱신! 다음엔 더 멀리' : best > pp ? `최고 기록까지 ${best - pp}역 남았다` : '';
    if (goal && (d.mode ?? 'normal') === 'normal') {
      const gt = this.add.text(W / 2 - 150, cy + ch - 34, goal, { fontFamily: BODY, fontSize: '22px', fontStyle: '900', color: '#ff5a3c' }).setAlpha(0);
      this.tweens.add({ targets: gt, alpha: 1, delay: 1300, duration: 250 });
    }
    if (d.rec?.newBest) this.time.delayedCall(1150, () => {
      sfx.fanfare(); // 신기록 축하: 색종이
      for (let k = 0; k < 40; k++) {
        const c = this.add.rectangle(W / 2 + Phaser.Math.Between(-300, 300), -20, 14, 22, Phaser.Utils.Array.GetRandom([0xff3b2f, 0xffd23a, 0x2fb24a, 0x2f6fd6, 0xff6ad5])).setDepth(20).setAngle(Phaser.Math.Between(0, 360));
        this.tweens.add({ targets: c, y: H + 40, x: c.x + Phaser.Math.Between(-120, 120), angle: c.angle + Phaser.Math.Between(-540, 540), duration: Phaser.Math.Between(1400, 2600), ease: 'Sine.in', onComplete: () => c.destroy() });
      }
    });
    // 골드: 죽어도 남는다
    const gl = this.add.text(W / 2 + 70, cy + ch + 46, `+${kfmt(d.gold ?? 0)} 골드  ·  보유 ${kfmt(save.gold)}`, { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: gl, alpha: 1, delay: 800, duration: 200 });
    button(this, W / 2 - 175, H - 130, '업그레이드', () => this.scene.start('shop'), 290, 0x2f6fd6, false);
    button(this, W / 2 + 165, H - 130, d.mode === 'time' || d.mode === 'hard' ? '다시 도전' : '다시 출근', () => this.scene.start('game', { mode: d.mode === 'time' || d.mode === 'hard' ? d.mode : 'normal' }), 330);
  }
}

// 상점: 판이 끝나도 남는 골드로 능력치를 올리고 다시 탄다
export class Shop extends Phaser.Scene {
  constructor() { super('shop'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    tabs(this, 'shop');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.88);
    const top = Math.max(90, (H - 1280) / 2 + 90);
    this.add.text(W / 2, top, '출근 전 준비', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5);
    const goldT = this.add.text(W / 2, top + 76, '', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    const rows: (() => void)[] = [];
    const refresh = () => { goldT.setText(`보유 골드  G ${kfmt(save.gold)}`); rows.forEach((r) => r()); };
    UP_KEYS.forEach((k: UpKey, i) => {
      const U = UPS[k];
      // 화면이 짧으면 줄 간격과 크기를 줄여 출발 버튼과 겹치지 않게
      const step = Math.min(140, (H - 230 - (top + 120)) / UP_KEYS.length);
      const y = top + 120 + step * (i + 0.5);
      const c = this.add.container(W / 2, y).setScale(Math.min(1, step / 140));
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
        lv.setText(max ? 'MAX' : U.max === Infinity ? `Lv ${l} · 무한` : `Lv ${l}/${U.max}`);
        desc.setText(l === 0 ? `다음: ${U.desc(1)}` : `현재: ${U.desc(l)}`);
        pips.forEach((pp, j) => pp.setFillStyle(j < (U.max === Infinity ? l % 10 : Math.floor((l * pips.length) / U.max)) ? U.color : 0x3a3f50));
        bt.setText(max ? 'MAX' : `G ${kfmt(price)}`);
        bb.setFillStyle(max ? 0x3a3f50 : ok ? 0xf5c542 : 0x5a5f6e);
        bt.setColor(max || !ok ? '#aab2bf' : '#1d1a24');
      });
      bb.on('pointerdown', () => bb.setScale(0.94));
      bb.on('pointerout', () => bb.setScale(1));
      bb.on('pointerup', () => {
        bb.setScale(1);
        unlockAudio();
        if (buy(k)) {
          sfx.reward(); sfx.punch(0.7);
          const f = this.add.image(W / 2 - 250, y, 'fx_flare_01').setTint(U.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2);
          this.tweens.add({ targets: f, scale: 1.6, alpha: 0, duration: 380, onComplete: () => f.destroy() });
          { const bs = Math.min(1, (Math.min(140, (H - 230 - (top + 120)) / UP_KEYS.length)) / 140); c.setScale(bs * 1.04); this.tweens.add({ targets: c, scale: bs, duration: 160 }); }
          refresh();
        } else {
          sfx.error();
          this.tweens.add({ targets: c, x: W / 2 + 10, yoyo: true, repeat: 2, duration: 40, onComplete: () => c.setX(W / 2) });
        }
      });
      c.setAlpha(0).setX(W / 2 + 60);
      this.tweens.add({ targets: c, alpha: 1, x: W / 2, delay: 60 * i, duration: 240, ease: 'Cubic.out' });
    });
    refresh();
    button(this, W / 2, H - 150, '출발하기', () => this.scene.start('game', { mode: 'normal' }));
    const back = this.add.text(W / 2, H - 50, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
}

// 캐릭터 고르기 / 해금
export class Chars extends Phaser.Scene {
  constructor() { super('chars'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    tabs(this, 'chars');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.88);
    const top = Math.max(90, (H - 1280) / 2 + 90);
    this.add.text(W / 2, top, '캐릭터', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5);
    const goldT = this.add.text(W / 2, top + 76, '', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    const cards: (() => void)[] = [];
    const refresh = () => { goldT.setText(`보유 골드  G ${kfmt(save.gold)}`); cards.forEach((f) => f()); };
    CHARS.forEach((ch, i) => {
      const k = Math.min(1, (H - 230 - (top + 130)) / 940);
      const cx = W / 2 + (i % 2 ? 160 : -160), cy = top + 130 + k * (235 + Math.floor(i / 2) * 470);
      const c = this.add.container(cx, cy).setScale(k);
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
        if (save.chars.includes(ch.id)) { selectChar(ch.id); sfx.select(); }
        else if (buyChar(ch.id)) { sfx.fanfare(); this.cameras.main.flash(150, 255, 240, 200); }
        else { sfx.error(); this.tweens.add({ targets: c, x: cx + 10, yoyo: true, repeat: 2, duration: 40, onComplete: () => c.setX(cx) }); }
        c.setScale(k * 1.04); this.tweens.add({ targets: c, scale: k, duration: 160 });
        refresh();
      });
    });
    refresh();
    button(this, W / 2, H - 150, '출발하기', () => this.scene.start('game', { mode: 'normal' }));
    const back = this.add.text(W / 2, H - 50, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
}

// 장비: 상자 열기, 장착, 강화, 판매
export class Gear extends Phaser.Scene {
  sel?: Item;
  dyn!: Phaser.GameObjects.Container;
  constructor() { super('gear'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    tabs(this, 'gear');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.9);
    this.sel = equipped('w') ?? equipped('a') ?? equipped('c');
    this.dyn = this.add.container(0, 0);
    this.draw();
    button(this, W / 2, H - 112, '출발하기', () => this.scene.start('game', { mode: 'normal' })).setScale(0.8);
    const back = this.add.text(W / 2, H - 34, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }

  tile(x: number, y: number, size: number, it: Item | undefined, label: string, onTap: () => void) {
    const c = this.add.container(x, y);
    const col = it ? rarColor(it) : 0x3a3f50;
    const sel = it && this.sel?.id === it.id;
    const g = this.add.graphics();
    g.fillStyle(0x161a26, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 16);
    g.fillStyle(col, 0.18).fillRoundedRect(-size / 2, -size / 2, size, size, 16);
    g.lineStyle(sel ? 7 : 4, sel ? 0xffffff : col, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, 16);
    c.add(g);
    if (it) {
      const img = this.add.image(0, -4, `i_${it.slot}${it.kind}`).setOrigin(0.5);
      img.setScale((size * 0.72) / Math.max(img.width, img.height));
      c.add(img);
      if (it.lv) c.add(this.add.text(size / 2 - 8, -size / 2 + 6, `+${it.lv}`, { fontFamily: DISPLAY, fontSize: `${Math.round(size * 0.2)}px`, color: '#ffffff', stroke: '#1d1a24', strokeThickness: 5 }).setOrigin(1, 0));
      // 직급 띠 (아래)
      c.add(this.add.text(0, size / 2 - 4, rarName(it), { fontFamily: DISPLAY, fontSize: `${Math.round(size * 0.17)}px`, color: '#' + col.toString(16).padStart(6, '0'), stroke: '#1d1a24', strokeThickness: 5 }).setOrigin(0.5, 1));
      if (it.rar >= 5) { const sh = this.add.image(-size / 2 + 14, size / 2 - 14, 'fx_star_06').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setScale(size / 900); c.add(sh); this.tweens.add({ targets: sh, angle: 360, duration: 3000, repeat: -1 }); }
      if (isEquipped(it) && size < 150) c.add(this.add.text(-size / 2 + 8, -size / 2 + 6, 'E', { fontFamily: DISPLAY, fontSize: `${Math.round(size * 0.2)}px`, color: '#ffd23a', stroke: '#1d1a24', strokeThickness: 5 }));
    } else c.add(this.add.text(0, 0, '비어 있음', { fontFamily: BODY, fontSize: '22px', fontStyle: '700', color: '#6b7183' }).setOrigin(0.5));
    if (label) c.add(this.add.text(0, size / 2 + 6, label, { fontFamily: DISPLAY, fontSize: '24px', color: '#cfd5df' }).setOrigin(0.5, 0));
    c.setSize(size, size).setInteractive({ useHandCursor: true });
    c.on('pointerup', onTap);
    return c;
  }

  draw() {
    this.dyn.removeAll(true);
    const d = this.dyn, top = Math.max(104, (H - 1280) / 2 + 90);
    d.add(this.add.text(W / 2, top, '장비', { fontFamily: DISPLAY, fontSize: '64px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5));
    d.add(this.add.text(W / 2, top + 64, `보유 골드  G ${kfmt(save.gold)}`, { fontFamily: DISPLAY, fontSize: '36px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5));
    // 장착 칸 3개
    (['w', 'a', 'c'] as Slot[]).forEach((s, i) => {
      const it = equipped(s);
      d.add(this.tile(W / 2 + (i - 1) * 220, top + 210, 180, it, SLOT_NAME[s], () => { if (it) { this.sel = it; this.draw(); } }));
    });
    // 선택한 장비: 강화 / 장착 / 판매
    const py = top + 420;
    const g = this.add.graphics();
    g.fillStyle(0x1c2030, 1).fillRoundedRect(W / 2 - 320, py - 70, 640, 140, 20);
    d.add(g);
    const it = this.sel && items().find((x) => x.id === this.sel!.id);
    if (it) {
      g.lineStyle(4, rarColor(it), 1).strokeRoundedRect(W / 2 - 320, py - 70, 640, 140, 20);
      d.add(this.add.text(W / 2 - 296, py - 54, `${rarName(it)}급 · ${itemName(it)}`, { fontFamily: DISPLAY, fontSize: '30px', color: '#' + rarColor(it).toString(16).padStart(6, '0') }));
      d.add(this.add.text(W / 2 - 296, py - 12, statText(it), { fontFamily: BODY, fontSize: '22px', fontStyle: '700', color: '#dfe3ea' }));
      const max = it.lv >= MAX_LV;
      d.add(this.add.text(W / 2 - 296, py + 22, max ? '최대 강화' : `강화 성공 ${Math.round(enhanceRate(it.lv) * 100)}% · 실패해도 단계 유지`, { fontFamily: BODY, fontSize: '19px', fontStyle: '700', color: '#9aa3b2' }));
      const eb = this.add.rectangle(W / 2 + 140, py - 30, 140, 64, max ? 0x3a3f50 : save.gold >= enhanceCost(it) ? 0xf5c542 : 0x5a5f6e).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      d.add(eb);
      d.add(this.add.text(W / 2 + 140, py - 30, max ? 'MAX' : `강화\nG ${kfmt(enhanceCost(it))}`, { fontFamily: DISPLAY, fontSize: '20px', color: '#1d1a24', align: 'center' }).setOrigin(0.5));
      eb.on('pointerup', () => {
        const r = enhance(it);
        if (r === 'ok') { sfx.reward(); sfx.boom(); this.cameras.main.flash(120, 255, 230, 160); this.toast('강화 성공!', '#ffd23a'); }
        else if (r === 'fail') { sfx.error(); this.cameras.main.shake(160, 0.01); this.toast('강화 실패...', '#ff6b6b'); }
        else sfx.error();
        this.draw();
      });
      const eq = isEquipped(it);
      const sb = this.add.rectangle(W / 2 + 140, py + 38, 140, 50, eq ? 0x3a3f50 : 0x2fb24a).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      d.add(sb);
      d.add(this.add.text(W / 2 + 140, py + 38, eq ? '장착 중' : '장착', { fontFamily: DISPLAY, fontSize: '22px', color: eq ? '#aab2bf' : '#ffffff' }).setOrigin(0.5));
      sb.on('pointerup', () => { if (!eq) { equip(it); sfx.select(); this.draw(); } });
      const xb = this.add.rectangle(W / 2 + 260, py + 4, 90, 118, eq ? 0x3a3f50 : 0xc2453c).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      d.add(xb);
      d.add(this.add.text(W / 2 + 260, py + 4, eq ? '판매\n불가' : `판매\nG ${kfmt(sellPrice(it))}`, { fontFamily: DISPLAY, fontSize: '20px', color: eq ? '#aab2bf' : '#ffffff', align: 'center' }).setOrigin(0.5));
      xb.on('pointerup', () => { if (sell(it)) { sfx.coin(); this.sel = equipped(it.slot); this.draw(); } });
      // 합성 (같은 부위·같은 직급 3개)
      const n = mates(it).length, ok = n >= 3;
      const mb = this.add.rectangle(W / 2 - 110, py + 108, 420, 56, ok ? 0xb86bff : 0x3a3f50).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      d.add(mb);
      const nextName = it.rar < RAR.length - 1 ? RAR[it.rar + 1].name : `회장★${(it.star ?? 0) + 1}`;
      d.add(this.add.text(W / 2 - 110, py + 108, `합성 → ${nextName}  (${Math.min(n, 3)}/3)`, { fontFamily: DISPLAY, fontSize: '24px', color: ok ? '#ffffff' : '#8a93a3' }).setOrigin(0.5));
      mb.on('pointerup', () => { const o = merge(it); if (!o) { sfx.error(); return; } this.sel = o; this.mergeFx(o); this.draw(); });
      const ab = this.add.rectangle(W / 2 + 210, py + 108, 200, 56, 0x6b4fd6).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      d.add(ab);
      d.add(this.add.text(W / 2 + 210, py + 108, '모두 합성', { fontFamily: DISPLAY, fontSize: '24px', color: '#ffffff' }).setOrigin(0.5));
      ab.on('pointerup', () => { const made = mergeAll(); if (!made.length) { sfx.error(); return; } const best = made.sort((a, b) => tier(b) - tier(a))[0]; this.sel = best; this.mergeFx(best, made.length); this.draw(); });
    } else d.add(this.add.text(W / 2, py, '장비 상자를 열어 장비를 얻으세요', { fontFamily: BODY, fontSize: '24px', fontStyle: '700', color: '#9aa3b2' }).setOrigin(0.5));
    // 상자
    const by = top + 610;
    const bx = this.add.rectangle(W / 2 - 150, by, 290, 80, save.gold >= BOX_COST ? 0xff6b2c : 0x5a5f6e).setStrokeStyle(5, 0x1d1a24).setInteractive({ useHandCursor: true });
    d.add(bx);
    d.add(this.add.text(W / 2 - 150, by, `상자 1개\nG ${BOX_COST}`, { fontFamily: DISPLAY, fontSize: '26px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 5, align: 'center' }).setOrigin(0.5));
    const b10 = this.add.rectangle(W / 2 + 150, by, 290, 80, save.gold >= BOX_COST * 10 ? 0xe0442a : 0x5a5f6e).setStrokeStyle(5, 0x1d1a24).setInteractive({ useHandCursor: true });
    d.add(b10);
    d.add(this.add.text(W / 2 + 150, by, `상자 10개\nG ${BOX_COST * 10}`, { fontFamily: DISPLAY, fontSize: '26px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 5, align: 'center' }).setOrigin(0.5));
    b10.on('pointerup', () => {
      const got = openBoxes(10);
      if (!got.length) { sfx.error(); return; }
      this.sel = got[0]; sfx.open(); sfx.reward();
      const col = rarColor(got[0]);
      this.cameras.main.flash(200, (col >> 16) & 255, (col >> 8) & 255, col & 255);
      this.toast(`최고: ${rarName(got[0])}급!`, '#' + col.toString(16).padStart(6, '0'));
      this.draw();
    });
    d.add(this.add.text(W / 2, by + 56, '사원 60% · 대리 27% · 과장 9% · 차장 3.5% · 부장 0.5%\n임원부터는 같은 직급 3개 합성으로만', { fontFamily: BODY, fontSize: '18px', fontStyle: '700', color: '#8a93a3', align: 'center' }).setOrigin(0.5, 0));
    bx.on('pointerup', () => {
      const got = openBox();
      if (!got) { sfx.error(); return; }
      this.sel = got;
      sfx.open(); sfx.reward();
      const col = rarColor(got);
      this.cameras.main.flash(got.rar >= 3 ? 300 : 120, (col >> 16) & 255, (col >> 8) & 255, col & 255);
      this.toast(`${rarName(got)}급! ${itemName(got)}`, '#' + col.toString(16).padStart(6, '0'));
      this.draw();
    });
    // 가방
    const list = [...items()].sort((a, b) => tier(b) - tier(a) || b.lv - a.lv);
    const rowsFit = Math.max(1, Math.floor((H - 190 - (top + 752)) / 112));
    list.slice(0, rowsFit * 6).forEach((x, i) => {
      d.add(this.tile(W / 2 - 275 + (i % 6) * 110, top + 782 + Math.floor(i / 6) * 112, 100, x, '', () => { this.sel = x; this.draw(); }));
    });
    if (list.length > rowsFit * 6) d.add(this.add.text(W / 2, top + 782 + rowsFit * 112 - 50, `외 ${list.length - rowsFit * 6}개 · 모두 합성으로 정리하세요`, { fontFamily: BODY, fontSize: '18px', fontStyle: '700', color: '#8a93a3' }).setOrigin(0.5));
  }

  mergeFx(o: Item, n = 1) {
    const col = rarColor(o);
    sfx.boom(); sfx.fanfare();
    this.cameras.main.flash(260, (col >> 16) & 255, (col >> 8) & 255, col & 255);
    this.cameras.main.shake(200, 0.012);
    const ring = this.add.image(W / 2, H / 2 - 40, 'fx_circle_05').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2).setDepth(49);
    this.tweens.add({ targets: ring, scale: 5, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
    this.toast(n > 1 ? `${n}번 합성! 최고 ${rarName(o)}급` : `승진! ${rarName(o)}급`, '#' + col.toString(16).padStart(6, '0'));
  }

  toast(text: string, color: string) {
    const t = this.add.text(W / 2, H / 2 - 40, text, { fontFamily: DISPLAY, fontSize: '54px', color, stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5).setDepth(50).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 60, delay: 700, duration: 300, onComplete: () => t.destroy() });
  }
}

// 펫 고르기 / 해금 (한 마리만, 다시 누르면 해제)
export class Pets extends Phaser.Scene {
  constructor() { super('pets'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    tabs(this, 'pets');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.88);
    const top = Math.max(90, (H - 1280) / 2 + 90);
    this.add.text(W / 2, top, '펫', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5);
    const goldT = this.add.text(W / 2, top + 76, '', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    const rows: (() => void)[] = [];
    const refresh = () => { goldT.setText(`보유 골드  G ${kfmt(save.gold)}`); rows.forEach((f) => f()); };
    PETS.forEach((pt, i) => {
      const y = top + 260 + i * 260;
      const c = this.add.container(W / 2, y);
      const g = this.add.graphics();
      const img = this.add.image(-210, 100, pt.id).setOrigin(0.5, 1).setScale(0.6);
      this.tweens.add({ targets: img, y: pt.fly ? 80 : 96, yoyo: true, repeat: -1, duration: pt.fly ? 300 : 600, ease: 'Sine.inOut' });
      const name = this.add.text(-80, -70, pt.name, { fontFamily: DISPLAY, fontSize: '38px', color: '#ffffff' });
      const desc = this.add.text(-80, -16, pt.text, { fontFamily: BODY, fontSize: '22px', fontStyle: '700', color: '#cfd5df', wordWrap: { width: 380 } });
      const bb = this.add.rectangle(130, 66, 220, 64, 0xf5c542).setStrokeStyle(4, 0x1d1a24);
      const bt = this.add.text(130, 66, '', { fontFamily: DISPLAY, fontSize: '28px', color: '#1d1a24' }).setOrigin(0.5);
      c.add([g, img, name, desc, bb, bt]);
      c.setSize(640, 230).setInteractive({ useHandCursor: true });
      rows.push(() => {
        const own = ownsPet(pt.id), sel = curPet()?.id === pt.id;
        g.clear().fillStyle(sel ? 0x24304a : 0x1c2030, 1).fillRoundedRect(-320, -115, 640, 230, 24)
          .lineStyle(sel ? 8 : 4, sel ? 0xffd23a : 0x3a3f50, 1).strokeRoundedRect(-320, -115, 640, 230, 24);
        img.clearTint(); if (!own) img.setTint(0x30344a);
        bt.setText(sel ? '데려가는 중' : own ? '데려가기' : `G ${pt.cost}`);
        bb.setFillStyle(sel ? 0xffd23a : own ? 0x2fb24a : save.gold >= pt.cost ? 0xf5c542 : 0x5a5f6e);
      });
      c.on('pointerup', () => {
        const r = petTap(pt.id);
        if (r === 'buy') { sfx.fanfare(); this.cameras.main.flash(150, 255, 240, 200); } else if (r === 'gold') sfx.error(); else sfx.select();
        refresh();
      });
    });
    refresh();
    button(this, W / 2, H - 150, '출발하기', () => this.scene.start('game', { mode: 'normal' }));
    const back = this.add.text(W / 2, H - 50, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
}

// 코스튬 (겉모습 + 작은 보너스, 다시 누르면 벗기)
export class Cos extends Phaser.Scene {
  constructor() { super('cos'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    tabs(this, 'cos');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.88);
    const top = Math.max(90, (H - 1280) / 2 + 90);
    this.add.text(W / 2, top, '코스튬', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5);
    const goldT = this.add.text(W / 2, top + 76, '', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5);
    const rows: (() => void)[] = [];
    const refresh = () => { goldT.setText(`보유 골드  G ${kfmt(save.gold)}`); rows.forEach((f) => f()); };
    COSTUMES.forEach((co, i) => {
      const y = top + 300 + i * 330;
      const c = this.add.container(W / 2, y);
      const g = this.add.graphics();
      const img = this.add.image(-200, 140, `${co.char}${co.id}_idle`).setOrigin(0.5, 1).setScale(0.45);
      const name = this.add.text(-60, -90, co.name, { fontFamily: DISPLAY, fontSize: '40px', color: '#ffffff' });
      const who = this.add.text(-60, -36, `${CH2.find((x) => x.id === co.char)?.name} 전용`, { fontFamily: BODY, fontSize: '20px', fontStyle: '700', color: '#9aa3b2' });
      const desc = this.add.text(-60, -4, co.text, { fontFamily: BODY, fontSize: '24px', fontStyle: '700', color: '#cfd5df' });
      const bb = this.add.rectangle(110, 86, 240, 66, 0xf5c542).setStrokeStyle(4, 0x1d1a24);
      const bt = this.add.text(110, 86, '', { fontFamily: DISPLAY, fontSize: '28px', color: '#1d1a24' }).setOrigin(0.5);
      c.add([g, img, name, who, desc, bb, bt]);
      c.setSize(640, 300).setInteractive({ useHandCursor: true });
      rows.push(() => {
        const own = ownsCostume(co.id), on = wearing(co.id);
        g.clear().fillStyle(on ? 0x24304a : 0x1c2030, 1).fillRoundedRect(-320, -150, 640, 300, 24)
          .lineStyle(on ? 8 : 4, on ? 0xffd23a : 0x3a3f50, 1).strokeRoundedRect(-320, -150, 640, 300, 24);
        img.clearTint(); if (!own) img.setTint(0x30344a);
        bt.setText(on ? '입는 중' : own ? '입기' : `G ${co.cost}`);
        bb.setFillStyle(on ? 0xffd23a : own ? 0x2fb24a : save.gold >= co.cost ? 0xf5c542 : 0x5a5f6e);
      });
      c.on('pointerup', () => {
        const r = costumeTap(co.id);
        if (r === 'buy') { sfx.fanfare(); this.cameras.main.flash(150, 255, 240, 200); } else if (r === 'gold') sfx.error(); else sfx.select();
        refresh();
      });
    });
    refresh();
    button(this, W / 2, H - 150, '출발하기', () => this.scene.start('game', { mode: 'normal' }));
    const back = this.add.text(W / 2, H - 50, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
}

// 특별 던전: 월급날 특급(골드), 퇴근길 보스 러시(장비 상자). 하루 3번씩
export class Dungeon extends Phaser.Scene {
  constructor() { super('dungeon'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.88);
    const top = Math.max(90, (H - 1280) / 2 + 90);
    this.add.text(W / 2, top, '특별 모드', { fontFamily: DISPLAY, fontSize: '68px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5);
    this.add.text(W / 2, top + 70, `특별 모드 5종 · 일부는 하루 ${DUN_PER_DAY}번`, { fontFamily: BODY, fontSize: '24px', fontStyle: '700', color: '#9aa3b2' }).setOrigin(0.5);
    type DM = 'gold' | 'boss' | 'endless' | 'time' | 'hard';
    const list: { m: DM; name: string; text: string; color: number; icon: string; daily: boolean }[] = [
      { m: 'gold', name: '월급날 특급', text: '45초 동안 승객이 쏟아진다\n골드 3배 · 끼여도 안 죽음', color: 0xf5c542, icon: 'light_02', daily: true },
      { m: 'boss', name: '퇴근길 보스 러시', text: '90초 동안 보스가 계속 나온다\n잡을 때마다 장비 상자 1개', color: 0xff5a3c, icon: 'flare_01', daily: true },
      { m: 'endless', name: '무한 보스 러시', text: '끼일 때까지 보스가 끝없이, 점점 단단해진다\n3마리마다 상자 · 최고 ' + modeBest('endless').best + '마리', color: 0xd94bff, icon: 'twirl_02', daily: true },
      { m: 'time', name: '60초 타임어택', text: '60초 동안 최대한 많이 날려라\n무제한 · 최고 ' + modeBest('time').best + '명', color: 0x3ad1ff, icon: 'star_06', daily: false },
      { m: 'hard', name: '야근 모드', text: '체력 1.8배, 압박 1.3배, 돌발 상황 자주\n골드 2.5배 · 최고 ' + modeBest('hard').best + '역', color: 0x8a93a3, icon: 'scorch_01', daily: false },
    ];
    const ch = 178, gap = 14, y0 = top + 130 + ch / 2;
    list.forEach((dn, i) => {
      const y = y0 + i * (ch + gap);
      const locked = dn.m === 'hard' && bestPassed() < HARD_UNLOCK;
      const left = dn.daily ? dunLeft(dn.m as 'gold') : 1;
      const c = this.add.container(W / 2, y);
      const g = this.add.graphics();
      g.fillStyle(0x1c2030, 1).fillRoundedRect(-325, -ch / 2, 650, ch, 22).lineStyle(4, locked ? 0x3a3f50 : dn.color, 1).strokeRoundedRect(-325, -ch / 2, 650, ch, 22);
      c.add(g);
      c.add(this.add.circle(-252, 0, 58, 0x0b0d1a).setStrokeStyle(4, dn.color));
      const ic = this.add.image(-252, 0, 'fx_' + dn.icon).setTint(locked ? 0x555a66 : dn.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6);
      c.add(ic);
      this.tweens.add({ targets: ic, angle: 360, duration: 5000, repeat: -1 });
      c.add(this.add.text(-176, -ch / 2 + 16, dn.name, { fontFamily: DISPLAY, fontSize: '34px', color: locked ? '#7d8596' : '#ffffff' }));
      c.add(this.add.text(-176, -ch / 2 + 62, locked ? `최고 기록 ${HARD_UNLOCK}역을 넘기면 열립니다` : dn.text, { fontFamily: BODY, fontSize: '19px', fontStyle: '700', color: '#cfd5df', lineSpacing: 4 }));
      const ok = left > 0 && !locked;
      const bb = this.add.rectangle(195, ch / 2 - 34, 230, 50, ok ? dn.color : 0x5a5f6e).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      c.add(bb);
      c.add(this.add.text(195, ch / 2 - 34, locked ? '잠김' : !dn.daily ? '입장' : ok ? `입장 (${left}/${DUN_PER_DAY})` : '오늘은 끝', { fontFamily: DISPLAY, fontSize: '24px', color: '#1d1a24' }).setOrigin(0.5));
      bb.on('pointerup', () => {
        if (!ok || (dn.daily && !useDun(dn.m as 'gold'))) { sfx.error(); return; }
        unlockAudio(); sfx.punch(1);
        this.scene.start('game', { mode: dn.m });
      });
    });
    const back = this.add.text(W / 2, H - 40, '타이틀로', { fontFamily: BODY, fontSize: '28px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
}

// 일일 미션 + 7일 출석
export class Missions extends Phaser.Scene {
  constructor() { super('missions'); }
  create() {
    music.play('menu');
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.9);
    this.draw();
    button(this, W / 2, H - 112, '출발하기', () => this.scene.start('game', { mode: 'normal' })).setScale(0.8);
    const back = this.add.text(W / 2, H - 34, '타이틀로', { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('title'));
  }
  dyn?: Phaser.GameObjects.Container;
  reward(gold: number, boxes: number) {
    save.gold += gold;
    const got: Item[] = [];
    for (let i = 0; i < boxes; i++) { const it = openBox(true); if (it) got.push(it); }
    persist();
    sfx.coin(); sfx.fanfare(); this.cameras.main.flash(160, 255, 220, 120);
    const best = got.sort((a, b) => tier(b) - tier(a))[0];
    const msg = [gold ? `G ${kfmt(gold)}` : '', boxes ? `상자 ${boxes}개${best ? ` (최고 ${rarName(best)}급)` : ''}` : ''].filter(Boolean).join(' + ');
    const t = this.add.text(W / 2, H / 2, `받았다!\n${msg}`, { fontFamily: DISPLAY, fontSize: '46px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 10, align: 'center' }).setOrigin(0.5).setDepth(50).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 60, delay: 1100, duration: 300, onComplete: () => t.destroy() });
    this.draw();
  }
  draw() {
    this.dyn?.destroy();
    const d = (this.dyn = this.add.container(0, 0));
    const top = Math.max(90, (H - 1280) / 2 + 80);
    d.add(this.add.text(W / 2, top, '오늘의 업무', { fontFamily: DISPLAY, fontSize: '64px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5));
    d.add(this.add.text(W / 2, top + 62, `보유 골드  G ${kfmt(save.gold)}`, { fontFamily: DISPLAY, fontSize: '32px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 7 }).setOrigin(0.5));
    // 출석 7칸
    const dy = daily(), ay = top + 150, mg = missionGold();
    d.add(this.add.text(54, ay, `출근 도장 · ${dy.attendN % 7 + (canAttend() ? 1 : 0)}일째`, { fontFamily: DISPLAY, fontSize: '30px', color: '#ffffff' }).setOrigin(0, 0.5));
    ATTEND.forEach((r, i) => {
      const x = 74 + i * 96, y = ay + 90;
      const done = i < dy.attendN % 7 || (!canAttend() && i === (dy.attendN - 1) % 7);
      const now = canAttend() && i === dy.attendN % 7;
      const g = this.add.graphics();
      g.fillStyle(done ? 0x2a3a2a : now ? 0x3a2f12 : 0x1c2030, 1).fillRoundedRect(x - 42, y - 50, 84, 100, 14);
      g.lineStyle(now ? 5 : 3, now ? 0xffd23a : done ? 0x2fb24a : 0x3a3f50, 1).strokeRoundedRect(x - 42, y - 50, 84, 100, 14);
      d.add(g);
      d.add(this.add.text(x, y - 32, `${i + 1}일`, { fontFamily: DISPLAY, fontSize: '20px', color: '#aab2bf' }).setOrigin(0.5));
      d.add(this.add.text(x, y + 6, r.box ? `상자\n×${r.box}` : `G\n${kfmt(r.gold * mg)}`, { fontFamily: DISPLAY, fontSize: '19px', color: r.box ? '#c9a3ff' : '#ffe08a', align: 'center' }).setOrigin(0.5));
      if (done) d.add(this.add.text(x, y + 6, '✔', { fontFamily: DISPLAY, fontSize: '54px', color: '#2fb24a' }).setOrigin(0.5).setAlpha(0.85));
      if (now) {
        const z = this.add.zone(x, y, 84, 100).setInteractive({ useHandCursor: true });
        z.on('pointerup', () => { const rr = attend(); if (rr) this.reward(0, rr.box); });
        d.add(z);
        const pulse = this.add.rectangle(x, y, 84, 100).setStrokeStyle(4, 0xffffff);
        d.add(pulse); this.tweens.add({ targets: pulse, alpha: 0, scale: 1.15, repeat: -1, duration: 700 });
      }
    });
    // 미션 3개
    const my = ay + 220;
    d.add(this.add.text(54, my, '오늘의 미션', { fontFamily: DISPLAY, fontSize: '30px', color: '#ffffff' }).setOrigin(0, 0.5));
    MISSIONS.forEach((m, i) => {
      const y = my + 80 + i * 120, cur = Math.min(dy[m.key], m.need), ok = cur >= m.need, claimed = dy.claimed[i];
      const g = this.add.graphics();
      g.fillStyle(0x1c2030, 1).fillRoundedRect(40, y - 50, W - 80, 100, 18);
      g.lineStyle(3, ok && !claimed ? 0xffd23a : 0x3a3f50, 1).strokeRoundedRect(40, y - 50, W - 80, 100, 18);
      g.fillStyle(0x0b0d14, 1).fillRoundedRect(66, y + 14, 380, 16, 8);
      g.fillStyle(ok ? 0x2fb24a : 0xff7a2c, 1).fillRoundedRect(66, y + 14, Math.max(8, (380 * cur) / m.need), 16, 8);
      d.add(g);
      d.add(this.add.text(66, y - 30, m.text(m.need), { fontFamily: DISPLAY, fontSize: '28px', color: '#ffffff' }));
      d.add(this.add.text(456, y + 22, `${cur}/${m.need}`, { fontFamily: DISPLAY, fontSize: '20px', color: '#aab2bf' }).setOrigin(0, 0.5));
      const gold = mg * (i + 1);
      const bx = this.add.rectangle(W - 130, y, 150, 70, claimed ? 0x3a3f50 : ok ? 0xf5c542 : 0x2a2f3d).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      d.add(bx);
      d.add(this.add.text(W - 130, y, claimed ? '완료' : `G ${kfmt(gold)}${m.box ? `\n+상자 ${m.box}` : ''}`, { fontFamily: DISPLAY, fontSize: '20px', color: claimed ? '#8a93a3' : ok ? '#1d1a24' : '#8a93a3', align: 'center' }).setOrigin(0.5));
      bx.on('pointerup', () => { if (!ok || claimed) { sfx.error(); return; } dy.claimed[i] = true; this.reward(gold, m.box); });
    });
    d.add(this.add.text(W / 2, my + 460, '미션과 출석은 매일 자정에 바뀝니다', { fontFamily: BODY, fontSize: '20px', fontStyle: '700', color: '#8a93a3' }).setOrigin(0.5));
  }
}

// ── 업적 · 빌런 도감
export class Codex extends Phaser.Scene {
  constructor() { super('codex'); }
  tab: 'ach' | 'mob' = 'ach';
  list?: Phaser.GameObjects.Container;
  scrollY = 0; maxScroll = 0; drag = 0; lastY = 0; top = 0;
  create(d?: { tab?: 'ach' | 'mob' }) {
    if (d?.tab) this.tab = d.tab;
    music.play('menu');
    baseCam(this);
    addBg(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1020, 0.92);
    this.top = Math.max(70, (H - 1280) / 2 + 40);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.drag = 0; this.lastY = p.worldY; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || !this.list) return;
      const dy = p.worldY - this.lastY; this.lastY = p.worldY; this.drag += Math.abs(dy);
      this.scrollY = Phaser.Math.Clamp(this.scrollY - dy, 0, this.maxScroll); this.list.y = -this.scrollY;
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      if (!this.list) return;
      this.scrollY = Phaser.Math.Clamp(this.scrollY + dy, 0, this.maxScroll); this.list.y = -this.scrollY;
    });
    const back = this.add.text(W / 2, H - 40, '타이틀로', { fontFamily: BODY, fontSize: '28px', fontStyle: '700', color: '#aab2bf' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(30);
    back.on('pointerup', () => this.scene.start('title'));
    this.draw();
  }
  tapOk() { return this.drag < 14; }
  draw() {
    this.children.list.filter((o) => (o as any).__dyn).forEach((o) => o.destroy());
    const dyn = <T extends Phaser.GameObjects.GameObject>(o: T) => { (o as any).__dyn = true; return o; };
    const top = this.top;
    dyn(this.add.text(W / 2, top, this.tab === 'ach' ? '업적' : '빌런 도감', { fontFamily: DISPLAY, fontSize: '62px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5).setDepth(30));
    const ready = achReady();
    ([['ach', `업적 ${ACHS.filter(achClaimed).length}/${ACHS.length}`], ['mob', `도감 ${codexSeen()}/${MOB_INFO.length + BOSS_INFO.length}`]] as const).forEach(([k, label], i) => {
      const x = W / 2 + (i - 0.5) * 300, y = top + 82, on = k === this.tab;
      const r = dyn(this.add.rectangle(x, y, 280, 60, on ? 0xffd23a : 0x232838).setStrokeStyle(3, 0x0b0d1a).setDepth(30).setInteractive({ useHandCursor: true }));
      dyn(this.add.text(x, y, label, { fontFamily: DISPLAY, fontSize: '28px', color: on ? '#1d1a24' : '#cfd5df' }).setOrigin(0.5).setDepth(31));
      if (k === 'ach' && ready && !on) dyn(this.add.circle(x + 126, y - 26, 12, 0xff3b2f).setStrokeStyle(3, 0xffffff).setDepth(32));
      r.on('pointerup', () => { if (!on) { sfx.select(); this.tab = k; this.scrollY = 0; this.draw(); } });
    });
    // 스크롤 영역
    const y0 = top + 140, y1 = H - 86;
    const mask = this.make.graphics({}).fillRect(0, y0, W, y1 - y0).createGeometryMask();
    const list = (this.list = dyn(this.add.container(0, 0)));
    list.setMask(mask);
    let h = 0;
    if (this.tab === 'ach') h = this.drawAch(list, y0);
    else h = this.drawMob(list, y0);
    this.maxScroll = Math.max(0, h - (y1 - y0) + 20);
    this.scrollY = Math.min(this.scrollY, this.maxScroll); list.y = -this.scrollY;
  }
  drawAch(c: Phaser.GameObjects.Container, y0: number) {
    const mul = achMul();
    const order = [...ACHS].sort((a, b) => {
      const s = (x: typeof a) => (achClaimed(x) ? 2 : achDone(x) ? 0 : 1);
      return s(a) - s(b) || Math.min(1, b.cur() / b.need) - Math.min(1, a.cur() / a.need);
    });
    order.forEach((a, i) => {
      const y = y0 + 60 + i * 116, cur = Math.min(a.cur(), a.need), done = cur >= a.need, got = achClaimed(a);
      const g = this.add.graphics();
      g.fillStyle(got ? 0x151824 : 0x1c2030, 1).fillRoundedRect(36, y - 50, W - 72, 104, 18);
      g.lineStyle(3, done && !got ? 0xffd23a : 0x3a3f50, 1).strokeRoundedRect(36, y - 50, W - 72, 104, 18);
      g.fillStyle(0x0b0d14, 1).fillRoundedRect(60, y + 20, 290, 14, 7);
      g.fillStyle(done ? 0x2fb24a : 0xff7a2c, 1).fillRoundedRect(60, y + 20, Math.max(7, (290 * cur) / a.need), 14, 7);
      c.add(g);
      c.add(this.add.text(60, y - 36, a.name, { fontFamily: DISPLAY, fontSize: '28px', color: got ? '#7d8596' : '#ffffff' }));
      c.add(this.add.text(60, y - 2, a.desc, { fontFamily: BODY, fontSize: '20px', fontStyle: '700', color: '#aab2bf' }));
      c.add(this.add.text(360, y + 27, `${kfmt(cur)}/${kfmt(a.need)}`, { fontFamily: DISPLAY, fontSize: '18px', color: '#8a93a3' }).setOrigin(0, 0.5));
      const gold = Math.round(a.gold * mul);
      const bx = this.add.rectangle(W - 124, y, 148, 76, got ? 0x2a2f3d : done ? 0xf5c542 : 0x232838).setStrokeStyle(3, 0x1d1a24).setInteractive({ useHandCursor: true });
      c.add(bx);
      c.add(this.add.text(W - 124, y, got ? '받음' : `G ${kfmt(gold)}${a.box ? `\n+상자 ${a.box}` : ''}`, { fontFamily: DISPLAY, fontSize: '19px', color: done && !got ? '#1d1a24' : '#7d8596', align: 'center' }).setOrigin(0.5));
      bx.on('pointerup', () => {
        if (!this.tapOk()) return;
        if (!claimAch(a)) { sfx.error(); return; }
        save.gold += gold;
        let best: Item | undefined;
        for (let k = 0; k < a.box; k++) { const it = openBox(true); if (it && (!best || tier(it) > tier(best))) best = it; }
        persist(); sfx.coin(); sfx.fanfare(); this.cameras.main.flash(140, 255, 220, 120);
        const t = this.add.text(W / 2, H / 2, `${a.name}\nG ${kfmt(gold)}${best ? ` + ${rarName(best)}급 상자` : ''}`, { fontFamily: DISPLAY, fontSize: '40px', color: '#ffe08a', stroke: '#1d1a24', strokeThickness: 9, align: 'center' }).setOrigin(0.5).setDepth(60).setScale(0.4);
        this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.out' });
        this.tweens.add({ targets: t, alpha: 0, y: t.y - 60, delay: 1000, duration: 300, onComplete: () => t.destroy() });
        this.draw();
      });
    });
    return order.length * 116 + 20;
  }
  drawMob(c: Phaser.GameObjects.Container, y0: number) {
    const L = life();
    const entries = [
      ...MOB_INFO.map((m, i) => ({ key: `p${i}_walkA`, name: m.name, desc: m.desc, n: L.mob[i] ?? 0, boss: false })),
      ...BOSS_INFO.map((desc, i) => ({ key: `b${i}_walkA`, name: C.chiefs[i].name, desc, n: L.boss[i] ?? 0, boss: true })),
    ];
    const cw = 206, ch = 270, gap = 16, cols = 3, x0 = W / 2 - (cols * cw + (cols - 1) * gap) / 2 + cw / 2;
    let info: Phaser.GameObjects.Text | null = null;
    entries.forEach((e, i) => {
      const x = x0 + (i % cols) * (cw + gap), y = y0 + 20 + ch / 2 + Math.floor(i / cols) * (ch + gap);
      const seen = e.n > 0;
      const g = this.add.graphics();
      g.fillStyle(e.boss ? 0x2a1c22 : 0x1c2030, 1).fillRoundedRect(x - cw / 2, y - ch / 2, cw, ch, 18);
      g.lineStyle(3, e.boss ? 0xff6b5a : 0x3a3f50, 1).strokeRoundedRect(x - cw / 2, y - ch / 2, cw, ch, 18);
      c.add(g);
      if (this.textures.exists(e.key)) {
        const im = this.add.image(x, y + 30, e.key).setOrigin(0.5, 1);
        im.setScale(Math.min(170 / im.height, 150 / im.width));
        if (!seen) im.setTintFill(0x0b0d14);
        c.add(im);
      }
      c.add(this.add.text(x, y + 66, seen ? e.name : '???', { fontFamily: DISPLAY, fontSize: '21px', color: seen ? '#ffffff' : '#5d6576', align: 'center', wordWrap: { width: cw - 16, useAdvancedWrap: true } }).setOrigin(0.5));
      c.add(this.add.text(x, y + 108, seen ? `${kfmt(e.n)}번 처치` : '아직 못 만남', { fontFamily: BODY, fontSize: '18px', fontStyle: '700', color: '#8a93a3' }).setOrigin(0.5));
      if (e.boss) c.add(this.add.text(x - cw / 2 + 12, y - ch / 2 + 10, 'BOSS', { fontFamily: DISPLAY, fontSize: '18px', color: '#ff6b5a' }));
      const z = this.add.zone(x, y, cw, ch).setInteractive({ useHandCursor: true });
      c.add(z);
      z.on('pointerup', () => {
        if (!this.tapOk()) return;
        sfx.click();
        info?.destroy();
        info = this.add.text(W / 2, H - 150, seen ? `${e.name}\n${e.desc}` : '쓰러뜨리면 정보가 열립니다', { fontFamily: BODY, fontSize: '24px', fontStyle: '700', color: '#ffffff', backgroundColor: '#232838', padding: { x: 20, y: 14 }, align: 'center', wordWrap: { width: W - 100, useAdvancedWrap: true } }).setOrigin(0.5).setDepth(40);
        (info as any).__dyn = true;
      });
    });
    return Math.ceil(entries.length / cols) * (ch + gap) + 40;
  }
}
