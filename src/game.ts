import Phaser from 'phaser';
import { C, ROUTE } from './config';
import { W, H, FLOOR, WIN } from './bg';
import { sfx, unlockAudio, vibrate } from './sfx';

const P_ORIGIN = { x: 66 / 130, y: 146 / 155 };
const H_ORIGIN = { x: 0.5, y: 160 / 178 };
const P_SCALE = 0.62; // 텍스처(2x) → 월드
const H_SCALE = 0.74;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => lerp(a, b, Math.random());
export const DISPLAY = '"Black Han Sans", "Noto Sans KR", sans-serif';

type PState = 'walk' | 'hit' | 'fly' | 'splat' | 'gone';
interface Pax {
  img: Phaser.GameObjects.Image;
  look: number; x: number; y: number; vx: number; vy: number; rot: number; vrot: number;
  base: number; state: PState; facing: 1 | -1; pressing: boolean; t: number; pending?: { vx: number; vy: number; vrot: number }; bounced: boolean; seed: number;
}

export interface Stats { hits: number; misses: number; maxCombo: number; bestMulti: number }

export class Game extends Phaser.Scene {
  pax: Pax[] = [];
  hero!: Phaser.GameObjects.Image;
  heroPose = 'idle';
  heroPoseT = 0;
  heroDir: 1 | -1 = 1;
  heroLunge = 0;
  // 시간
  hitstop = 0;
  slow = 1;
  slowT = 0;
  time_ = 0;
  // 노선
  station = 0;
  phase: 'ride' | 'doors' | 'final' = 'ride';
  phaseT = 0;
  toBoard = 0;
  spawnT = 0;
  doorOpen = 0;
  // 입력
  pressing = false;
  holdT = 0;
  charge = 0;
  pressHit = false;
  chargeTick = 0;
  // 필살
  whirlT = 0;
  whirlPhase: 'none' | 'intro' | 'spin' = 'none';
  ghostT = 0;
  whooshT = 0;
  // 점수
  score = 0;
  combo = 0;
  comboT = 0;
  squeeze = 0;
  special = 0;
  stats: Stats = { hits: 0, misses: 0, maxCombo: 0, bestMulti: 0 };
  over = false;
  // 오브젝트
  dim!: Phaser.GameObjects.Rectangle;
  chargeRing!: Phaser.GameObjects.Ellipse;
  arcs: Phaser.GameObjects.Image[] = [];
  winLayers: Phaser.GameObjects.Container[] = [];
  streaks: Phaser.GameObjects.Rectangle[] = [];
  doors: Phaser.GameObjects.Image[] = [];
  doorLights: Phaser.GameObjects.Rectangle[] = [];
  straps: Phaser.GameObjects.Image[] = [];
  sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  stars!: Phaser.GameObjects.Particles.ParticleEmitter;
  dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  energy!: Phaser.GameObjects.Particles.ParticleEmitter;
  windowsShowing: 'ride' | 'stop' = 'ride';

  constructor() { super('game'); }

  init() {
    Object.assign(this, {
      pax: [], heroPose: 'idle', heroPoseT: 0, heroDir: 1, heroLunge: 0, hitstop: 0, slow: 1, slowT: 0, time_: 0,
      station: 0, phase: 'ride', phaseT: C.rideSeconds, toBoard: 0, spawnT: 0.8, doorOpen: 0,
      pressing: false, holdT: 0, charge: 0, pressHit: false, chargeTick: 0, whirlT: 0, whirlPhase: 'none', ghostT: 0, whooshT: 0,
      score: 0, combo: 0, comboT: 0, squeeze: 0, special: 0, stats: { hits: 0, misses: 0, maxCombo: 0, bestMulti: 0 }, over: false,
      arcs: [], winLayers: [], streaks: [], doors: [], doorLights: [], straps: [], windowsShowing: 'ride',
    });
  }

  create() {
    this.add.image(0, 0, 'bg').setOrigin(0).setDepth(-100);
    this.buildWindows();
    for (let i = 0; i < 14; i++) this.straps.push(this.add.image(30 + i * 51, 362, 'strap').setOrigin(0.5, 0).setDepth(-50).setScale(0.9));
    // 문 (양끝)
    [0, W].forEach((x, i) => {
      this.doorLights.push(this.add.rectangle(i ? W - 30 : 30, FLOOR - 140, 60, 330, 0xfff2b8).setAlpha(0).setDepth(-60));
      this.doors.push(this.add.image(i ? W - 30 : 30, FLOOR - 140, 'door').setDepth(-55));
    });

    this.chargeRing = this.add.ellipse(W / 2, FLOOR + 4, 200, 60).setStrokeStyle(6, 0xffd23a).setDepth(FLOOR - 1).setVisible(false);
    this.hero = this.add.image(W / 2, FLOOR + 6, 'h_idle').setOrigin(H_ORIGIN.x, H_ORIGIN.y).setScale(H_SCALE).setDepth(FLOOR + 5);
    for (let i = 0; i < 2; i++) this.arcs.push(this.add.image(W / 2, FLOOR - 90, 'arc').setVisible(false).setDepth(FLOOR + 6).setBlendMode(Phaser.BlendModes.ADD));

    this.dim = this.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x0b0d1a).setAlpha(0).setDepth(900);

    this.sparks = this.add.particles(0, 0, 'dot_w', {
      speed: { min: 350, max: 900 }, scale: { start: 0.55, end: 0 }, lifespan: { min: 180, max: 380 },
      tint: [0xffffff, 0xffe066, 0xff9a3c], emitting: false, blendMode: 'ADD',
    }).setDepth(2000);
    this.stars = this.add.particles(0, 0, 'star', {
      speed: { min: 120, max: 260 }, angle: { min: 200, max: 340 }, rotate: { start: 0, end: 360 }, scale: { start: 0.9, end: 0.3 },
      lifespan: 600, gravityY: 300, emitting: false,
    }).setDepth(2000);
    this.dust = this.add.particles(0, 0, 'dust', {
      speed: { min: 40, max: 160 }, angle: { min: 180, max: 360 }, scale: { start: 0.6, end: 1.4 }, alpha: { start: 0.7, end: 0 },
      lifespan: 450, emitting: false,
    }).setDepth(FLOOR + 4);
    this.energy = this.add.particles(0, 0, 'dot_y', {
      x: { min: -260, max: 260 }, y: { min: -320, max: 140 }, moveToX: 0, moveToY: -110, lifespan: 380,
      scale: { start: 0.2, end: 0.6 }, alpha: { start: 0, end: 1 }, blendMode: 'ADD', frequency: 22, emitting: false,
    }).setDepth(FLOOR + 7);
    this.energy.setPosition(W / 2, FLOOR);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    this.input.on('pointerup', () => this.onUp());
    this.input.on('pointerupoutside', () => this.onUp());

    this.scene.launch('ui');
    this.game.events.emit('station', this.stationInfo(false));
    this.emitHud();
  }

  // ── 창문: 달릴 땐 터널, 서면 승강장 ──
  buildWindows() {
    WIN.xs.forEach((x) => {
      const c = this.add.container(x, WIN.top).setDepth(-70);
      const mask = this.make.graphics({}).fillRoundedRect(x, WIN.top, WIN.w, WIN.h, 16).createGeometryMask();
      c.setMask(mask);
      this.winLayers.push(c);
    });
    this.drawWindows('ride');
  }

  drawWindows(mode: 'ride' | 'stop') {
    this.windowsShowing = mode;
    const st = ROUTE[this.station];
    this.streaks = [];
    this.winLayers.forEach((c, wi) => {
      c.removeAll(true);
      if (mode === 'ride') {
        c.add(this.add.rectangle(0, 0, WIN.w, WIN.h, 0x161c27).setOrigin(0));
        for (let k = 0; k < 4; k++) {
          const r = this.add.rectangle(rand(0, WIN.w), 26 + k * 38, rand(30, 70), 5, 0xffd77a).setAlpha(0.8);
          c.add(r); this.streaks.push(r);
        }
        c.add(this.add.rectangle(0, WIN.h - 30, WIN.w, 30, 0x0e121a).setOrigin(0));
      } else {
        const boss = !!st.boss;
        c.add(this.add.rectangle(0, 0, WIN.w, WIN.h, boss ? 0xf3d3c9 : 0xebe6d4).setOrigin(0));
        c.add(this.add.rectangle(0, WIN.h - 56, WIN.w, 56, boss ? 0xd7a597 : 0xcfc8b0).setOrigin(0));
        if (wi === 0) {
          const sign = this.add.container(WIN.w / 2, 46);
          sign.add(this.add.rectangle(0, 0, 200, 46, 0xffffff).setStrokeStyle(4, 0x2fb24a));
          sign.add(this.add.circle(-76, 0, 16, 0x2fb24a));
          sign.add(this.add.text(-76, 1, '2', { fontFamily: DISPLAY, fontSize: '20px', color: '#fff' }).setOrigin(0.5));
          sign.add(this.add.text(14, 1, st.name, { fontFamily: DISPLAY, fontSize: '26px', color: '#222' }).setOrigin(0.5));
          c.add(sign);
        }
        // 승강장에 줄 선 사람들 (보스역이면 빽빽)
        const n = boss ? 11 : 4;
        for (let k = 0; k < n; k++) {
          const px = 14 + (k / n) * (WIN.w - 20) + rand(-6, 6);
          const py = WIN.h - 30 + rand(-6, 4);
          c.add(this.add.rectangle(px, py - 18, 20, 42, 0x3b3f4a, 0.6).setOrigin(0.5, 1));
          c.add(this.add.circle(px, py - 66, 11, 0x3b3f4a, 0.6));
        }
      }
    });
  }

  stationInfo(open: boolean) {
    const st = ROUTE[this.station];
    return { index: this.station, name: st.name, boss: !!st.boss, open, final: this.station === ROUTE.length - 1 };
  }

  emitHud() {
    this.game.events.emit('hud', { score: this.score, combo: this.combo, squeeze: this.squeeze, special: this.special, station: this.station, riding: this.phase === 'ride', whirl: this.whirlPhase !== 'none' });
  }

  // ── 입력 ──
  onDown(p: Phaser.Input.Pointer) {
    unlockAudio();
    if (this.over || this.whirlPhase !== 'none') return;
    this.pressing = true; this.holdT = 0; this.charge = 0; this.chargeTick = 0;
    const target = this.pick(p.worldX, p.worldY);
    this.pressHit = !!target;
    if (target) this.punch(target);
  }

  onUp() {
    if (!this.pressing) return;
    this.pressing = false;
    const ch = this.charge;
    this.charge = 0;
    this.energy.stop();
    this.chargeRing.setVisible(false);
    this.cameras.main.zoomTo(1, 140);
    this.tweens.add({ targets: this.dim, alpha: 0, duration: 160 });
    if (this.over) return;
    if (ch >= C.chargeMin) this.shockwave(ch);
    else {
      if (!this.pressHit) { this.combo = 0; this.stats.misses++; }
      if (this.heroPose === 'charge') this.setHero('idle');
    }
  }

  pick(x: number, y: number): Pax | null {
    let best: Pax | null = null, bestD = Infinity;
    for (const p of this.pax) {
      if (p.state !== 'walk') continue;
      const h = 220 * p.base;
      const d = Math.hypot(p.x - x, p.y - h * 0.55 - y);
      const score = d - p.y * 0.05;
      if (d < h * 0.5 && score < bestD) { bestD = score; best = p; }
    }
    return best;
  }

  setHero(pose: string, hold = 0) {
    this.heroPose = pose; this.heroPoseT = hold;
    this.hero.setTexture('h_' + pose);
  }

  // ── 타격 ──
  award(n: number, mul: number) {
    this.combo += n; this.comboT = C.comboTimeout;
    this.stats.hits += n;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
    this.stats.bestMulti = Math.max(this.stats.bestMulti, n);
    const g = Math.round((C.baseScore * n + (this.combo - 1) * C.comboBonus) * mul * (1 + (n - 1) * 0.15));
    this.score += g;
    if (this.whirlPhase === 'none') this.special = Math.min(100, this.special + C.specialPerHit * n);
    return g;
  }

  impact(p: Pax, dir: number, power: number, sound = true) {
    // 맞는 순간: 하얗게 번쩍 + 찌그러짐 → 히트스톱 동안 유지 → 날아감
    p.state = 'hit'; p.pressing = false; p.t = 0;
    p.img.setTexture(`p${p.look}_hit`).setTintFill(0xffffff);
    p.img.setScale(P_SCALE * p.base * 1.22 * (p.facing), P_SCALE * p.base * 0.84);
    p.pending = { vx: dir * rand(900, 1300) * power, vy: -rand(700, 1150) * power, vrot: dir * rand(700, 1300) * power };
    const hx = p.x - dir * 30 * p.base, hy = p.y - 130 * p.base;
    const s = this.add.image(hx, hy, 'spark').setDepth(2001).setScale(0.25 * power).setRotation(Math.random() * 6);
    this.tweens.add({ targets: s, scale: 0.85 * Math.min(1.4, power), alpha: { from: 1, to: 0 }, duration: 160, ease: 'Quad.out', onComplete: () => s.destroy() });
    this.sparks.explode(Math.round(10 * power), hx, hy);
    // 속도선
    for (let i = 0; i < 3; i++) {
      const st = this.add.image(hx + dir * rand(30, 70), hy + rand(-40, 40), 'streak').setDepth(2000).setScale(dir * rand(0.8, 1.4), 1).setAlpha(0.9);
      this.tweens.add({ targets: st, x: st.x + dir * 120, alpha: 0, duration: 180, onComplete: () => st.destroy() });
    }
    if (sound) sfx.punch(Math.min(1.3, power));
  }

  launchPending(p: Pax) {
    if (!p.pending) return;
    p.vx = p.pending.vx; p.vy = p.pending.vy; p.vrot = p.pending.vrot; p.pending = undefined;
    p.state = 'fly'; p.t = 0;
    p.img.clearTint().setTexture(`p${p.look}_fly`);
    p.img.setScale(P_SCALE * p.base * p.facing, P_SCALE * p.base);
    this.dust.explode(5, p.x, p.y);
  }

  punch(p: Pax) {
    const dir = p.x >= W / 2 ? 1 : -1;
    this.heroDir = dir as 1 | -1;
    this.hero.setFlipX(dir < 0);
    this.setHero('punch', 0.14);
    this.heroLunge = 26;
    const g = this.award(1, 1);
    this.impact(p, dir, 1);
    this.hitstop = C.hitstop + Math.min(0.04, this.combo * 0.002);
    this.cameras.main.shake(90, 0.007);
    vibrate(18);
    if (this.combo > 1 && this.combo % 5 === 0) sfx.combo(this.combo / 5);
    this.popup(p.x, p.y - 250 * p.base, `+${g}`, '#ffffff', 40);
    this.emitHud();
  }

  shockwave(ch: number) {
    const radius = lerp(C.shockRadius[0], C.shockRadius[1], ch);
    const caught = this.pax.filter((p) => p.state === 'walk' && Math.abs(p.x - W / 2) <= radius + 30);
    this.setHero('finish', 0.45);
    this.hero.setFlipX(false);
    const ring = this.add.image(W / 2, FLOOR - 10, 'ring').setDepth(FLOOR + 8).setScale(0.1, 0.035).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: ring, scaleX: (radius * 2) / 400 * 1.15, scaleY: (radius * 2) / 400 * 0.4, alpha: { from: 1, to: 0 }, duration: 420, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    this.dust.explode(26, W / 2, FLOOR);
    this.cameras.main.flash(130, 255, 255, 255);
    this.cameras.main.shake(320, 0.012 + ch * 0.012);
    sfx.boom();
    vibrate(caught.length >= 4 ? [50, 30, 80] : 40);
    if (caught.length) {
      caught.forEach((p, i) => this.impact(p, p.x >= W / 2 ? 1 : -1, 1.1 + ch * 0.5, i < 3));
      const g = this.award(caught.length, 2);
      this.hitstop = C.hitstopShock;
      this.slowMo(0.22, 0.45);
      this.game.events.emit('bigtext', caught.length > 1 ? `${caught.length}명 한방!` : '퍽!', `+${g}`, caught.length >= 6 ? '#ff3b2f' : '#ffd23a');
    }
    this.emitHud();
  }

  slowMo(scale: number, dur: number) { this.slow = scale; this.slowT = dur; }

  // ── 회오리 펀치 ──
  startWhirl() {
    if (this.special < 100 || this.whirlPhase !== 'none' || this.over) return;
    unlockAudio();
    this.special = 0;
    this.pressing = false; this.charge = 0; this.energy.stop(); this.chargeRing.setVisible(false);
    this.whirlPhase = 'intro'; this.whirlT = 0.55;
    this.setHero('charge'); this.hero.setFlipX(false);
    this.slow = 0.12; this.slowT = 0.55;
    this.tweens.add({ targets: this.dim, alpha: 0.55, duration: 120 });
    this.cameras.main.zoomTo(1.14, 160, 'Quad.easeOut');
    this.cameras.main.pan(W / 2, FLOOR - 160, 160);
    this.energy.start();
    sfx.charge(1); sfx.whoosh(0.5);
    this.game.events.emit('cutin');
    this.emitHud();
  }

  whirlSpin(dt: number) {
    const cx = W / 2;
    // 회전: 앞/옆/뒤/옆 4프레임, 초당 5바퀴
    const ph = (this.time_ * 20) % 4;
    const f = Math.floor(ph);
    this.hero.setTexture(f === 2 ? 'h_spinB' : 'h_spinF');
    const sx = f === 1 || f === 3 ? 0.35 : 1;
    this.hero.setScale(H_SCALE * sx, H_SCALE).setFlipX(f === 3);
    // 잔상
    this.ghostT -= dt;
    if (this.ghostT <= 0) {
      this.ghostT = 0.035;
      const gh = this.add.image(this.hero.x, this.hero.y, this.hero.texture.key).setOrigin(H_ORIGIN.x, H_ORIGIN.y)
        .setScale(this.hero.scaleX, this.hero.scaleY).setFlipX(this.hero.flipX).setDepth(FLOOR + 4).setTintFill(0x7fdcff).setAlpha(0.45);
      this.tweens.add({ targets: gh, alpha: 0, duration: 160, onComplete: () => gh.destroy() });
    }
    this.arcs.forEach((a, i) => {
      a.setVisible(true).setRotation(this.time_ * 26 + i * Math.PI).setScale(1.25, 0.5).setPosition(cx, FLOOR - 100);
    });
    this.whooshT -= dt;
    if (this.whooshT <= 0) { this.whooshT = 0.2; sfx.whoosh(0.22); }
    this.dust.emitParticleAt(cx + rand(-120, 120), FLOOR + rand(-10, 20), 1);
    // 빨아들이고 닿으면 날림
    let hitN = 0;
    for (const p of this.pax) {
      if (p.state !== 'walk') continue;
      const d = p.x - cx;
      if (Math.abs(d) < C.whirlPullRadius) p.x -= Math.sign(d) * 520 * dt;
      if (Math.abs(p.x - cx) < C.whirlHitRadius) {
        this.impact(p, d >= 0 ? 1 : -1, 1.35, hitN < 2);
        // 회오리는 히트스톱 대신 바로 날림 (흐름 유지)
        this.time.delayedCall(30, () => this.launchPending(p));
        hitN++;
      }
    }
    if (hitN) {
      const g = this.award(hitN, 1.5);
      this.popup(cx + rand(-80, 80), FLOOR - 330, `+${g}`, '#9fe8ff', 44);
      this.cameras.main.shake(80, 0.008);
      vibrate(12);
    }
  }

  endWhirl() {
    this.whirlPhase = 'none';
    this.arcs.forEach((a) => a.setVisible(false));
    this.hero.setScale(H_SCALE).setFlipX(false);
    this.cameras.main.zoomTo(1, 200); this.cameras.main.pan(W / 2, H / 2, 200);
    this.tweens.add({ targets: this.dim, alpha: 0, duration: 200 });
    // 마무리: 화면에 남은 승객 전부 날리기
    const rest = this.pax.filter((p) => p.state === 'walk');
    this.setHero('finish', 0.6);
    this.cameras.main.flash(160, 255, 255, 255);
    this.cameras.main.shake(380, 0.02);
    sfx.boom();
    const ring = this.add.image(W / 2, FLOOR - 10, 'ring').setDepth(FLOOR + 8).setScale(0.1, 0.035).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: ring, scaleX: 2.4, scaleY: 0.8, alpha: { from: 1, to: 0 }, duration: 520, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    if (rest.length) {
      rest.forEach((p, i) => this.impact(p, p.x >= W / 2 ? 1 : -1, 1.5, i < 3));
      this.award(rest.length, 2);
      this.hitstop = 0.1;
    }
    this.slowMo(0.25, 0.5);
    this.game.events.emit('bigtext', '싹쓸이!', `${this.whirlCount}명`, '#9fe8ff');
    this.emitHud();
  }
  whirlCount = 0;

  popup(x: number, y: number, text: string, color: string, size: number) {
    const t = this.add.text(x, y, text, { fontFamily: DISPLAY, fontSize: `${size}px`, color, stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5).setDepth(2100).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 80, alpha: 0, delay: 260, duration: 420, ease: 'Quad.in', onComplete: () => t.destroy() });
  }

  // ── 노선 ──
  spawn(boss: boolean) {
    const fromLeft = Math.random() < 0.5;
    const depth = Math.random();
    const base = lerp(0.88, 1.12, depth);
    const prog = this.station / (ROUTE.length - 1);
    const speed = lerp(C.walkSpeed[0], C.walkSpeed[1], prog) * rand(0.8, 1.2) * (boss ? C.bossSpeedBoost : 1);
    const look = Math.floor(Math.random() * 5);
    const x = fromLeft ? -rand(40, 140) : W + rand(40, 140);
    const y = FLOOR + lerp(-36, 46, depth);
    const img = this.add.image(x, y, `p${look}_stand`).setOrigin(P_ORIGIN.x, P_ORIGIN.y);
    const facing: 1 | -1 = fromLeft ? 1 : -1;
    img.setScale(P_SCALE * base * facing, P_SCALE * base);
    this.pax.push({ img, look, x, y, vx: fromLeft ? speed : -speed, vy: 0, rot: 0, vrot: 0, base, state: 'walk', facing, pressing: false, t: 0, bounced: false, seed: Math.random() * 10 });
  }

  openDoors() {
    const st = ROUTE[this.station];
    const prog = this.station / (ROUTE.length - 1);
    const r = st.boss ? C.bossBoard : C.normalBoard;
    this.toBoard = Math.round(lerp(r[0], r[1], prog));
    this.phase = this.station === ROUTE.length - 1 ? 'final' : 'doors';
    this.phaseT = (st.boss ? C.bossDoorSeconds : C.doorSeconds) + (this.phase === 'final' ? C.finalHoldSeconds : 0);
    this.spawnT = 0.25;
    this.drawWindows('stop');
    this.doorLights.forEach((l) => l.setFillStyle(st.boss ? 0xff9f8a : 0xfff2b8));
    sfx.chime(!!st.boss);
    if (st.boss) this.cameras.main.shake(400, 0.006);
    this.game.events.emit('station', this.stationInfo(true));
  }

  update(_: number, deltaMs: number) {
    const raw = Math.min(deltaMs / 1000, 0.05);
    if (this.over) return;
    // 충전은 실시간
    if (this.pressing) {
      this.holdT += raw;
      const prev = this.charge;
      this.charge = Phaser.Math.Clamp((this.holdT - C.chargeDelay) / (C.fullCharge - C.chargeDelay), 0, 1);
      if (this.charge > 0) {
        if (prev === 0) {
          this.setHero('charge'); this.hero.setFlipX(false);
          this.energy.start(); this.chargeRing.setVisible(true);
          this.cameras.main.zoomTo(1.06, 300);
        }
        const r = lerp(C.shockRadius[0], C.shockRadius[1], this.charge);
        this.chargeRing.setScale(r / 100).setStrokeStyle(6 / (r / 100), this.charge >= 1 ? 0xff3b2f : 0xffd23a, 0.5 + this.charge * 0.5);
        this.dim.setAlpha(this.charge * 0.3);
        this.hero.x = W / 2 + rand(-1, 1) * this.charge * 4;
        this.chargeTick -= raw;
        if (this.chargeTick <= 0) { this.chargeTick = 0.11; sfx.charge(this.charge); }
        if (this.charge >= 1 && prev < 1) { this.cameras.main.flash(60, 255, 80, 40); vibrate(20); }
      }
    }

    // 회오리 연출은 실시간 타이머
    if (this.whirlPhase === 'intro') {
      this.whirlT -= raw;
      if (this.whirlT <= 0) {
        this.whirlPhase = 'spin'; this.whirlT = C.whirlSeconds; this.whirlCount = this.stats.hits;
        this.energy.stop(); this.slow = 1; this.slowT = 0;
        this.tweens.add({ targets: this.dim, alpha: 0.2, duration: 150 });
      }
    }

    // 슬로모션 복귀
    if (this.slowT > 0) { this.slowT -= raw; if (this.slowT <= 0) this.slow = 1; }
    const slowNow = this.slowT > 0 ? lerp(1, this.slow, Math.min(1, this.slowT / 0.15)) : 1;

    // 히트스톱: 월드 정지, 끝나면 대기 중인 승객 발사
    if (this.hitstop > 0) {
      this.hitstop -= raw;
      if (this.hitstop <= 0) this.pax.forEach((p) => p.state === 'hit' && this.launchPending(p));
      this.renderHero(raw);
      return;
    }
    this.pax.forEach((p) => p.state === 'hit' && this.launchPending(p));

    const dt = raw * slowNow;
    this.time_ += dt;

    if (this.whirlPhase === 'spin') {
      this.whirlT -= raw;
      this.whirlSpin(raw);
      if (this.whirlT <= 0) { this.whirlCount = this.stats.hits - this.whirlCount; this.endWhirl(); }
    }

    this.stepRoute(dt);
    this.stepPax(dt);
    this.renderScene(dt, raw);

    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.emitHud();

    if (this.squeeze >= 100) this.finish('squeezed');
  }

  stepRoute(dt: number) {
    this.phaseT -= dt;
    const st = ROUTE[this.station];
    if (this.phase === 'ride') {
      this.doorOpen = Math.max(0, this.doorOpen - dt * 3);
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawn(false); this.spawnT = C.rideSpawnGap * rand(0.7, 1.3); }
      if (this.phaseT <= 0) this.openDoors();
    } else {
      this.doorOpen = Math.min(1, this.doorOpen + dt * 4);
      this.spawnT -= dt;
      if (this.toBoard > 0 && this.spawnT <= 0 && this.doorOpen > 0.6) {
        this.spawn(!!st.boss); this.toBoard--;
        this.spawnT = st.boss ? C.bossSpawnGap * rand(0.5, 1.5) : rand(0.35, 0.6);
      }
      if (this.phaseT <= 0) {
        if (this.phase === 'final') return this.finish('arrived');
        this.station++; this.phase = 'ride'; this.phaseT = C.rideSeconds; this.spawnT = 1;
        this.drawWindows('ride');
        this.game.events.emit('station', this.stationInfo(false));
      }
    }
  }

  stepPax(dt: number) {
    const cx = W / 2;
    const sides: Pax[][] = [[], []];
    for (const p of this.pax) {
      p.t += dt;
      if (p.state === 'walk') sides[p.x < cx ? 0 : 1].push(p);
      else if (p.state === 'fly' || p.state === 'splat') {
        p.vy += C.gravity * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        // 벽(문)에 부딪히면 철퍽
        if (p.state === 'fly' && !p.bounced && (p.x < 40 || p.x > W - 40) && p.y > 300) {
          p.bounced = true; p.state = 'splat';
          p.x = Phaser.Math.Clamp(p.x, 40, W - 40);
          p.vx = -p.vx * 0.18; p.vy = Math.min(p.vy, 0) * 0.3 - 120; p.vrot *= -0.3;
          p.img.setScale(P_SCALE * p.base * 0.62 * p.facing, P_SCALE * p.base * 1.15);
          this.tweens.add({ targets: p.img, scaleX: P_SCALE * p.base * p.facing, scaleY: P_SCALE * p.base, duration: 220, ease: 'Back.out' });
          this.stars.explode(4, p.x, p.y - 140 * p.base);
          sfx.bonk();
          this.cameras.main.shake(60, 0.004);
        }
        if (p.y > H + 260 || p.y < -600 || p.x < -500 || p.x > W + 500) p.state = 'gone';
      }
    }
    let rate = 0;
    sides.forEach((list, side) => {
      const sign = side ? 1 : -1;
      list.sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx));
      let stop = C.zoneHalf, queued = 0;
      list.forEach((p, i) => {
        const half = 46 * p.base;
        const my = stop + half;
        const next = Math.abs(p.x - cx) - Math.abs(p.vx) * dt;
        if (next <= my) { p.x = cx + sign * my; p.pressing = i === 0; queued++; }
        else { p.x += p.vx * dt; p.pressing = false; }
        stop = Math.max(stop, Math.abs(p.x - cx) - half) + half * 1.15;
      });
      if (queued) rate += C.squeezePerSec * (1 + C.squeezeQueueBonus * (queued - 1));
    });
    if (rate && this.whirlPhase === 'none') this.squeeze += rate * dt;
    else this.squeeze -= C.squeezeRecover * dt;
    this.squeeze = Phaser.Math.Clamp(this.squeeze, 0, 100);
    this.pax = this.pax.filter((p) => {
      if (p.state === 'gone') { p.img.destroy(); return false; }
      return true;
    });
  }

  renderScene(dt: number, raw: number) {
    for (const p of this.pax) {
      p.img.setPosition(p.x, p.y);
      if (p.state === 'walk') {
        const s = Math.sin(this.time_ * 10 + p.seed);
        const tex = p.pressing ? 'press' : s > 0.35 ? 'walkA' : s < -0.35 ? 'walkB' : 'stand';
        p.img.setTexture(`p${p.look}_${tex}`);
        p.img.y = p.y - (p.pressing ? 0 : Math.abs(s) * 5);
        p.img.setRotation(p.pressing ? p.facing * 0.06 * Math.sin(this.time_ * 30) : 0);
        p.img.setDepth(p.y);
      } else if (p.state === 'fly' || p.state === 'splat') {
        p.img.setRotation(Phaser.Math.DegToRad(p.rot)).setDepth(1500 + p.y * 0.01);
        if (p.state === 'splat') p.img.setAlpha(Math.max(0, 1 - p.t * 1.2));
      }
    }
    // 창밖 불빛
    this.streaks.forEach((r) => { r.x -= 900 * dt; if (r.x < -80) { r.x = WIN.w + rand(0, 80); r.width = rand(30, 80); } });
    // 손잡이 흔들림
    this.straps.forEach((s, i) => s.setRotation(Math.sin(this.time_ * 2.6 + i * 0.4) * (this.phase === 'ride' ? 0.12 : 0.04)));
    // 문
    this.doors.forEach((d, i) => d.setX(i ? W - 30 + this.doorOpen * 56 : 30 - this.doorOpen * 56));
    this.doorLights.forEach((l) => l.setAlpha(this.doorOpen));
    this.renderHero(raw);
  }

  renderHero(raw: number) {
    if (this.heroPoseT > 0) {
      this.heroPoseT -= raw;
      if (this.heroPoseT <= 0 && this.whirlPhase === 'none' && !(this.pressing && this.charge > 0)) this.setHero('idle');
    }
    this.heroLunge = Math.max(0, this.heroLunge - raw * 200);
    if (!(this.pressing && this.charge > 0) && this.whirlPhase === 'none') {
      const breathe = this.heroPose === 'idle' ? Math.sin(this.time_ * 4) * 0.012 : 0;
      this.hero.setScale(H_SCALE * (1 - breathe), H_SCALE * (1 + breathe));
      this.hero.x = W / 2 + this.heroDir * this.heroLunge;
    }
  }

  finish(reason: 'arrived' | 'squeezed') {
    if (this.over) return;
    this.over = true;
    this.pressing = false; this.energy.stop();
    if (reason === 'squeezed') {
      this.cameras.main.shake(500, 0.015);
      this.hero.setTexture('h_charge').setTint(0xff8888);
    }
    this.game.events.emit('finish', reason);
    this.time.delayedCall(1300, () => {
      this.scene.stop('ui');
      this.scene.start('result', { score: this.score, reason, station: ROUTE[this.station].name, stats: this.stats });
    });
  }
}
