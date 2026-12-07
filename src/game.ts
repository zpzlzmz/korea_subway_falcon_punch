import Phaser from 'phaser';
import { RES, baseCam } from './res';
import { C, stationAt, bossIndex, diffAt, LOOP_LEN, MOBS, mobPool, BOSS_ROT, LINE, setLine, crowdMul } from './config';
import { W, H, FLOOR, WIN, addBg } from './bg';
import { lifeAdd, lifeMax, lifeMob, lifeBoss, life } from './achieve';
import { FAMS, INSTS, isInst, emptyLevels, type Card, type Levels } from './augment';
import { gearAtk, gearArmor, gearCrit, gearGold, openBox, rarName, rarColor, itemName } from './gear';
import { lvl, save, persist, STAT, addRecord, hk, curChar, addXp, lvAtk, lvGold, xpState, xpNeed, curPet, curCostume, bestPassed, type Mode, kfmt, track, touchSeen, modeBest } from './meta';
import { sfx, unlockAudio, vibrate, calm } from './sfx';
import { music } from './music';

const P_SCALE = 0.35; // 스프라이트(512px) → 월드
const K = 1.32; // 캐릭터를 크게: 화면에서 사람이 잘 보여야 때리는 맛이 난다
const H_SCALE = 0.5;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => lerp(a, b, Math.random());
export const DISPLAY = '"Black Han Sans", "Noto Sans KR", sans-serif';

type PState = 'walk' | 'orbit' | 'hit' | 'fly' | 'splat' | 'gone';
interface Pax {
  whirlHit?: boolean;
  hitTex?: string;
  img: Phaser.GameObjects.Image;
  tk: string; chief: number; hp: number; maxHp: number; stun: number; x: number; y: number; vx: number; vy: number; rot: number; vrot: number;
  base: number; state: PState; facing: 1 | -1; pressing: boolean; t: number; pending?: { vx: number; vy: number; vrot: number }; bounced: boolean; seed: number;
  oa: number; orr: number; oh: number; ohMax: number; gy?: number; hitN?: number; lastHit?: number; bowl?: number;
}

export interface Stats { hits: number; misses: number; maxCombo: number; bestMulti: number }

// 바닥 깊이 범위와 원근 배율
const Y0 = FLOOR - 85, Y1 = FLOOR + 120;
// 화면 구성: 천장을 덜 보이고 싸움 구역을 크게 (리뷰: 위 45%가 천장). 바닥 기준으로 확대
const ZB = 1.25;
const CY = H - H / (2 * ZB); // 객실 앞뒤로 더 넓게
const persp = (y: number) => 1 + (y - FLOOR) * 0.0011;

// 큰 숫자 줄여 쓰기: 1234 → 1.2K
export const fmt = (n: number) => kfmt(n);

export class Game extends Phaser.Scene {
  pax: Pax[] = [];
  hero!: Phaser.GameObjects.Image;
  heroPose = 'idle';
  punchAlt = false;
  idleTex = '';
  squeezeRate = 0;
  heroPoseT = 0;
  heroDir: 1 | -1 = 1;
  heroLunge = 0;
  heroX = 360;
  heroY = FLOOR; // 바닥 깊이(위아래 이동). 아래로 갈수록 화면 앞쪽
  heroReturnT = 0;
  // 증강
  lv: Levels = emptyLevels();
  reflexT = 0;
  get shockMul() { return [1, 1.25, 1.5, 1.9][this.lv.wave] * (1 + (curChar().perk.shock ?? 0)); }
  get chargeSpeed() { return this.lv.wave >= 2 ? 1.5 : 1; }
  // 회오리 피해: 공격력 10배 (초진화 단계에 따라 더 세짐)
  get whirlDmg() { return this.atk * [10, 12, 14, 18][this.lv.whirl]; }
  get specialMul() { return this.evSpecial * [1, 1.5, 2, 2][this.lv.whirl] * (1 + (curChar().perk.special ?? 0) + (curCostume()?.special ?? 0)); }
  get whirlSecs() { return C.whirlSeconds + [0, 0, 0.6, 1.2][this.lv.whirl]; }
  // 첫 5분: 아직 사당을 못 넘긴 신입은 초반(4역까지) 압박이 덜 차고 첫 보스가 약하다
  // 신입 보정 세기: 최고 기록 3역 이하면 1, 4·5역에서 서서히 줄고 6역부터 0 (한 번에 끊기지 않게)
  get assist() { return this.mode === 'normal' && LINE.id === 'l2' ? Phaser.Math.Clamp((6 - bestPassed()) / 3, 0, 1) : 0; }
  get rookie() { return this.assist >= 1; }
  // 혼잡 효과 세기: 보정이 빠지는 만큼, 그리고 역이 갈수록 (4역부터 11역까지) 서서히 커진다
  get crowdK() { return this.routeMode ? (1 - this.assist) * Phaser.Math.Clamp((this.station - 3) / 8, 0.15, 1) : 0; }
  effCrowd(pct: number) { return 1 + (crowdMul(pct) - 1) * this.crowdK; }
  get squeezeMul() { return (this.station <= 5 ? 1 - 0.25 * this.assist : 1) * (this.mode === 'hard' ? 1.3 : 1) * [1, 0.75, 0.6, 0.55][this.lv.guard] * STAT.grit(lvl('grit')) * gearArmor(); }
  // 이번 판 골드 (끝나면 저장)
  gold = 0;
  goldF = 0;
  // 숫자 전투: 공격력은 업그레이드·캐릭터(·장비)로 오르고, 적 체력은 역마다 복리로 불어난다 → 벽
  get atk() { return 10 * STAT.powerDmg(lvl('power')) * gearAtk() * lvAtk() * this.comboMul * this.runAtk * [1, 1.15, 1.3, 1.3][this.lv.rage] * (this.lv.rage >= 3 && this.squeeze >= 50 ? 2 : 1) * this.evAtk; }
  runAtk = 1; shields = 0; evAtk = 1; evGold = 1; evSpecial = 1; evSqueeze = 1; evSpawn = 1; event = ''; dark: Phaser.GameObjects.RenderTexture | null = null; darkLight: Phaser.GameObjects.Image | null = null; tint: Phaser.GameObjects.Rectangle | null = null;
  // 콤보 보너스: 콤보 1당 +2%, 50콤보에서 최대 +100%
  get comboMul() { return 1 + Math.min(1, this.combo * 0.02); }
  mobHp() { return 35 * LINE.hp * Math.pow(1.2, this.station) * (this.mode === 'gold' ? 0.5 : this.mode === 'hard' ? 1.8 : 1); }
  killGold() { return LINE.gold * (1 + this.station * 0.15) * Math.pow(1.06, this.station) * (this.mode === "gold" ? 3 : this.mode === "hard" ? 2.5 : 1); } // 적 체력이 복리로 크니 보상도 복리로 (더 느리게)
  xpF = 0;
  gainXp(n: number) {
    this.xpF += n;
    const w = Math.floor(this.xpF); if (!w) return;
    this.xpF -= w;
    const ups = addXp(w);
    if (ups) {
      persist();
      this.game.events.emit('bigtext', `레벨 업! Lv ${xpState().lv}`, '공격력 +3%', '#7be36a');
      this.fx('light_02', this.hero.x, this.heroY - 150, { tint: 0x7be36a, from: 0.5, to: 3, dur: 600 });
      sfx.combo(3);
    }
    this.game.events.emit('xp', xpState().lv, xpState().xp / xpNeed(xpState().lv));
  }
  addGold(n: number) { this.goldF += n * (((save as any).plays ?? 0) <= 3 ? 2 : 1) * [1, 1.3, 1.7, 1.7][this.lv.gold] * this.evGold * STAT.greed(lvl('greed')) * gearGold() * lvGold() * (1 + (curCostume()?.gold ?? 0)); const w = Math.floor(this.goldF); this.goldF -= w; this.gold += w; lifeAdd('gold', w); }
  get recoverMul() { return this.lv.guard >= 2 ? 1.5 : 1; }
  keys?: Record<string, Phaser.Input.Keyboard.Key>;
  // 시간
  hitstop = 0;
  // 화면 흔들림: 트라우마 방식 (game-feel). 타격이 트라우마를 더하고 초당 1.2씩 줄며, 흔들림 = 트라우마²
  trauma = 0;
  heroSquash = 0;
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

  mode: Mode = 'normal';
  modeT = 0;
  modeEnd = 0;
  rushKills = 0;
  kills0 = 0;
  get kills() { return life().kills - this.kills0; }
  // 2호선만 끝없이 순환. 다른 노선은 종점에서 끝난다 (완주)
  get lineEnd() { return this.routeMode && LINE.id !== 'l2' && this.station === LOOP_LEN - 1; }
  get routeMode() { return this.mode === 'normal' || this.mode === 'hard'; }
  rushT = 0;
  init(d?: { mode?: Mode }) {
    this.mode = d?.mode ?? 'normal';
    setLine((save as any).line ?? 'l2');
    this.modeT = { boss: 90, gold: 45, time: 60 }[this.mode as 'boss'] ?? Infinity; this.modeEnd = performance.now() + this.modeT * 1000; this.rushKills = 0; this.rushT = 1.2; this.kills0 = life().kills;
    Object.assign(this, {
      pax: [], heroPose: 'idle', punchAlt: false, idleTex: '', squeezeRate: 0, heroPoseT: 0, heroDir: 1, heroLunge: 0, heroX: W / 2, heroY: FLOOR, heroReturnT: 0, lv: emptyLevels(), reflexT: 0, gold: 0, goldF: 0, xpF: 0, petT: 1, petBusy: false, hitstop: 0, slow: 1, slowT: 0, time_: 0,
      station: 0, phase: 'ride', phaseT: C.rideSeconds * LINE.ride, toBoard: 0, spawnT: 0.8, doorOpen: 0,
      pressing: false, holdT: 0, charge: 0, pressHit: false, chargeTick: 0, whirlT: 0, whirlPhase: 'none', ghostT: 0, whooshT: 0,
      score: 0, combo: 0, comboT: 0, squeeze: 0, special: 0, stats: { hits: 0, misses: 0, maxCombo: 0, bestMulti: 0 }, over: false,
      arcs: [], papers: [], whirlPower: 0, whirlCaught: 0, winLayers: [], streaks: [], doors: [], doorLights: [], straps: [], windowsShowing: 'ride',
    });
  }

  addTrauma(t: number) { this.trauma = Math.min(1, this.trauma + t * (calm ? 0.25 : 1)); }
  stepShake(raw: number) {
    const cam = this.cameras.main, fx = cam.shakeEffect as any;
    this.trauma = Math.max(0, this.trauma - 1.2 * raw);
    const a = this.trauma * this.trauma;
    if (a < 0.0005) { fx.isRunning = false; fx._offsetX = fx._offsetY = 0; cam.setRotation(0); return; }
    const t = performance.now() / 1000;
    // 매 프레임 무작위 대신 부드러운 노이즈(여러 사인 합)로 흔든다
    const n = (k: number) => Math.sin(t * 47 + k) * 0.6 + Math.sin(t * 83 + k * 2.3) * 0.4;
    fx.isRunning = true;
    fx._offsetX = 26 * a * n(1) * cam.zoom;
    fx._offsetY = 18 * a * n(7) * cam.zoom;
    cam.setRotation(0.03 * a * n(13));
  }
  create() {
    baseCam(this);
    this.cameras.main.setZoom(RES * ZB).centerOn(W / 2, CY);
    music.play(this.mode === 'boss' ? 'boss' : 'game');
    if (this.mode === 'normal') this.time.delayedCall(2600, () => { if (((save as any).plays ?? 0) <= 3) this.game.events.emit('bigtext', '신입 환영!', `처음 3판은 골드 2배 (${(save as any).plays}/3)`, '#7be36a'); });
    // 기존 shake(시간, 세기) 호출은 세기를 트라우마로 바꿔서 쌓는다 (작은 타격 0.1, 중간 0.3, 큰 한 방 0.6~0.8)
    const cam = this.cameras.main as any;
    this.trauma = 0;
    cam.shake = (_d: number, i = 0.01) => { this.addTrauma(Math.min(0.85, (typeof i === 'number' ? i : 0.01) * 26)); return cam; };
    cam.shakeEffect.update = () => {};
    this.events.on('postupdate', (_t: number, d: number) => this.stepShake(Math.min(d / 1000, 0.05)));
    addBg(this);
    if (!this.routeMode) this.station = Math.max(0, bestPassed() - (this.mode === 'gold' ? 3 : 2));
    this.buildWindows();
    // 문 (양끝)
    [0, W].forEach((x, i) => {
      this.doorLights.push(this.add.rectangle(i ? W - 30 : 30, FLOOR - 140, 60, 330, 0xfff2b8).setAlpha(0).setDepth(-60));
    });

    this.chargeRing = this.add.ellipse(W / 2, FLOOR + 4, 200, 60).setStrokeStyle(6, 0xffd23a).setDepth(FLOOR - 1).setVisible(false);
    this.hero = this.add.image(W / 2, FLOOR + 6, hk('idle')).setScale(H_SCALE).setDepth(FLOOR + 5);
    this.tornBack = this.add.graphics().setDepth(FLOOR - 75);
    this.bars = this.add.graphics().setDepth(2090);
    this.shadows = this.add.graphics().setDepth(FLOOR - 90);
    const pet = curPet();
    this.pet = pet ? this.add.image(W / 2 - 100, FLOOR, pet.id).setScale(0.5) : undefined;
    this.petT = 1;
    this.tornFront = this.add.graphics().setDepth(1402);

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
      speed: { min: 40, max: 160 }, angle: { min: 180, max: 360 }, scale: { start: 0.5, end: 1.1 }, alpha: { start: 0.45, end: 0 },
      lifespan: 450, emitting: false,
    }).setDepth(FLOOR + 4);
    this.energy = this.add.particles(0, 0, 'dot_y', {
      x: { min: -260, max: 260 }, y: { min: -320, max: 140 }, moveToX: 0, moveToY: -110, lifespan: 380,
      scale: { start: 0.2, end: 0.6 }, alpha: { start: 0, end: 1 }, blendMode: 'ADD', frequency: 22, emitting: false,
    }).setDepth(FLOOR + 7);
    this.energy.setPosition(W / 2, FLOOR);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    // PC: A/D(←/→) 이동, 스페이스/J 펀치, K 회오리
    this.keys = this.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,J,K') as any;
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
    const st = stationAt(this.station);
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
          sign.add(this.add.rectangle(0, 0, 200, 46, 0xffffff).setStrokeStyle(4, LINE.color));
          sign.add(this.add.circle(-76, 0, 16, LINE.color));
          sign.add(this.add.text(-76, 1, LINE.short, { fontFamily: DISPLAY, fontSize: '20px', color: '#fff' }).setOrigin(0.5));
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
    const st = stationAt(this.station);
    return { index: this.station, name: st.name, boss: !!st.boss, open, final: false, lap: st.lap, crowd: this.routeMode ? st.crowd : 0 };
  }

  emitHud() {
    this.game.events.emit('hud', { score: this.score, combo: this.combo, squeeze: this.squeeze, special: this.special, gold: this.gold, comboMul: this.comboMul, station: this.station, riding: this.phase === 'ride', whirl: this.whirlPhase !== 'none' });
  }

  // ── 입력 ──
  onDown(p: Phaser.Input.Pointer) {
    unlockAudio();
    if (this.over || this.whirlPhase !== 'none') return;
    this.pressing = true; this.holdT = 0; this.charge = 0; this.chargeTick = 0;
    const target = this.pick(p.worldX, p.worldY);
    this.pressHit = !!target;
    if (target) this.punch(target);
    else {
      // 빈 곳 탭: 바닥이면 그 자리(좌우+앞뒤)로, 위쪽이면 좌우만
      const ty = p.worldY >= Y0 - 60 ? Phaser.Math.Clamp(p.worldY, Y0, Y1) : this.heroY;
      if (Math.abs(p.worldX - this.heroX) > 60 || Math.abs(ty - this.heroY) > 24) {
        const d = p.worldX > this.heroX ? 1 : -1;
        this.dashTo(p.worldX, d, ty); this.heroDir = d as 1 | -1; this.hero.setFlipX(d < 0);
      }
    }
  }

  onUp() {
    if (!this.pressing) return;
    this.pressing = false;
    const ch = this.charge;
    this.charge = 0;
    this.energy.stop();
    this.chargeRing.setVisible(false);
    this.cameras.main.zoomTo(RES * ZB, 140);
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
    this.heroPose = pose; this.heroPoseT = hold; this.idleTex = pose === 'idle' ? 'idle' : '';
    this.hero.setTexture(hk(pose));
  }

  // ── 타격 ──
  award(n: number, mul: number) {
    this.combo += n; this.comboT = C.comboTimeout;
    this.stats.hits += n;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
    this.stats.bestMulti = Math.max(this.stats.bestMulti, n);
    const g = Math.round((C.baseScore * n + (this.combo - 1) * C.comboBonus) * mul * (1 + (n - 1) * 0.15));
    this.score += g;
    if (this.whirlPhase === 'none') this.special = Math.min(100, this.special + 0.25 * n * this.specialMul);
    return g;
  }

  // 데미지 숫자: 맞은 자리에서 튀어 오른다. 크리티컬은 빨갛고 크게
  dmgNum(p: Pax, dmg: number, crit: boolean) {
    const t = this.add.text(p.x + rand(-26, 26), p.y - 210 * p.base, fmt(dmg), {
      fontFamily: DISPLAY, fontSize: crit ? '72px' : '50px', color: crit ? '#ff3b2f' : '#fff4c2', stroke: '#1d1a24', strokeThickness: crit ? 11 : 9,
    }).setOrigin(0.5).setDepth(2102).setScale(crit ? 2 : 1.5).setAngle(rand(-8, 8));
    this.tweens.add({ targets: t, scale: 1, duration: 110, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: t.y - 70, x: t.x + rand(-20, 20), alpha: 0, delay: 250, duration: 380, ease: 'Quad.in', onComplete: () => t.destroy() });
  }

  // 승객 피해: 체력이 남으면 휘청(넉백)만, 0이 되면 날아간다
  hurt(p: Pax, dir: number, dmg: number, power: number, sound = true, crit = false) {
    if (p.chief >= 0) return this.bossHit(p, dir, dmg, sound, crit);
    p.hp -= dmg;
    this.dmgNum(p, dmg, crit);
    if (p.hp <= 0.001) return this.impact(p, dir, power, sound);
    // 경직은 짧게, 연속으로 맞으면 버티면서 밀고 들어온다(경직 연타로 무한히 묶이지 않게)
    p.hitN = (p.t - (p.lastHit ?? -9) < 1.2 ? (p.hitN ?? 0) : 0) + 1; p.lastHit = p.t;
    const armored = p.hitN > 3;
    p.stun = armored ? 0 : 0.12;
    p.x = Phaser.Math.Clamp(p.x + dir * (armored ? 6 : 22), 30, W - 30);
    // 맞을 때마다 표정을 번갈아 (얼굴 맞음 ↔ 배 맞음)
    p.hitTex = `${p.tk}_${p.hitN % 2 ? 'hit' : 'hit2'}`;
    p.img.setTexture(p.hitTex).setTintFill(0xffffff);
    this.time.delayedCall(70, () => p.img.active && p.img.clearTint());
    const hx = p.x - dir * 30 * p.base, hy = p.y - 130 * p.base;
    this.sparks.explode(6, hx, hy);
    this.fx(['star_04', 'star_05', 'star_06'][Math.floor(Math.random() * 3)], hx, hy, { tint: 0xfff0a0, from: 0.25, to: 0.8, dur: 160, rot: Math.random() * 6 });
    this.fx('circle_02', hx, hy, { tint: 0xffffff, from: 0.1, to: 0.6, dur: 180, alpha: 0.8 });
    if (sound) sfx.punch(0.75);
  }

  impact(p: Pax, dir: number, power: number, sound = true) {
    if (p.chief < 0 && this.whirlPhase === 'none') this.special = Math.min(100, this.special + C.specialPerHit * this.specialMul);
    if (p.chief < 0) { const jack = this.lv.gold >= 3 && Math.random() < 0.1; this.addGold(this.killGold() * (jack ? 10 : 1)); if (jack) { this.fx('star_06', p.x, p.y - 160 * p.base, { tint: 0xffd23a, from: 0.3, to: 1.4, dur: 420 }); sfx.coin(); } this.gainXp(1 + this.station * 0.2); track('kills'); lifeMob(+p.tk.slice(1) || 0); }
    // 맞는 순간: 하얗게 번쩍 + 찌그러짐 → 히트스톱 동안 유지 → 날아감
    p.state = 'hit'; p.pressing = false; p.t = 0;
    p.img.setTexture(`${p.tk}_hit`).setTintFill(0xffffff);
    p.img.setScale(P_SCALE * p.base * 1.22 * (p.facing), P_SCALE * p.base * 0.84);
    power *= STAT.knock(lvl('power'));
    p.pending = { vx: dir * rand(900, 1300) * power, vy: -rand(700, 1150) * power, vrot: dir * rand(700, 1300) * power };
    const hx = p.x - dir * 30 * p.base, hy = p.y - 130 * p.base;
    const s = this.add.image(hx, hy, 'spark').setDepth(2001).setScale(0.25 * power).setRotation(Math.random() * 6);
    this.tweens.add({ targets: s, scale: 0.85 * Math.min(1.4, power), alpha: { from: 1, to: 0 }, duration: 160, ease: 'Quad.out', onComplete: () => s.destroy() });
    this.sparks.explode(Math.round(10 * power), hx, hy);
    this.hitFx(hx, hy, dir, Math.min(1.5, power));
    // 속도선
    for (let i = 0; i < 3; i++) {
      const st = this.add.image(hx + dir * rand(30, 70), hy + rand(-40, 40), 'streak').setDepth(2000).setScale(dir * rand(0.8, 1.4), 1).setAlpha(0.9);
      this.tweens.add({ targets: st, x: st.x + dir * 120, alpha: 0, duration: 180, onComplete: () => st.destroy() });
    }
    if (sound) sfx.punch(Math.min(1.3, power));
  }

  launchPending(p: Pax) {
    if (!p.pending) return;
    p.gy = p.y;
    p.vx = p.pending.vx; p.vy = p.pending.vy; p.vrot = p.pending.vrot; p.pending = undefined;
    p.state = 'fly'; p.t = 0;
    p.img.clearTint().setTexture(`${p.tk}_fly`);
    p.img.setScale(P_SCALE * p.base * p.facing, P_SCALE * p.base);
    this.dust.explode(5, p.x, p.y);
  }

  keyPunch() {
    if (this.over) return;
    unlockAudio();
    let best: Pax | null = null, bd = 300;
    for (const p of this.pax) {
      if (p.state !== 'walk') continue;
      const d = (p.x - this.heroX) * this.heroDir;
      if (Math.abs(p.y - this.heroY) > 60) continue; // 같은 줄만
      if (d > -40 && d < bd) { bd = d; best = p; }
    }
    if (best) this.punch(best);
    else { this.setHero('punch', 0.12); this.heroLunge = 20; this.combo = 0; this.stats.misses++; sfx.whoosh(0.2); }
  }

  // 돌진 펀치: 탭한 승객 앞까지 순간 돌진(잔상) → 때리고 → 잠시 뒤 가운데로 복귀
  dashTo(x: number, dir: number, y = this.heroY) {
    const from = this.heroX, fromY = this.heroY;
    const cr = this.crowdK >= 0.5 ? stationAt(this.station).crowd : 0;
    if (cr >= 120) { const max = 300 * (130 / cr); x = from + Phaser.Math.Clamp(x - from, -max, max); y = fromY + Phaser.Math.Clamp(y - fromY, -max * 0.4, max * 0.4); }
    y = Phaser.Math.Clamp(y, Y0, Y1);
    const dist = Math.hypot(x - from, (y - fromY) * 1.6);
    if (dist > 30) {
      const n = Math.min(5, 1 + Math.floor(dist / 60));
      for (let i = 1; i <= n; i++) {
        const gx = lerp(from, x, i / (n + 1)), gy = lerp(fromY, y, i / (n + 1));
        const gh = this.add.image(gx, gy + 6, hk('run')).setOrigin(this.hero.originX, this.hero.originY)
          .setScale(H_SCALE * persp(gy)).setFlipX(dir < 0).setDepth(gy + 1).setTintFill(0xfff1c2).setAlpha(0.15 + 0.35 * (i / n));
        this.tweens.add({ targets: gh, alpha: 0, duration: 160 + i * 20, onComplete: () => gh.destroy() });
      }
      this.dust.explode(Math.min(6, 2 + Math.floor(dist / 80)), from, fromY);
      const tr = this.fx('trace_01', (from + x) / 2, (fromY + y) / 2 - 110, { tint: 0xfff1c2, from: 1, to: 1, dur: 180, alpha: 0.8, rot: Math.atan2(y - fromY, x - from) + Math.PI / 2, depth: Math.max(fromY, y) });
      tr.setScale(0.6, Math.hypot(x - from, y - fromY) / 200);
      if (dist > 160) sfx.whoosh(0.35);
    }
    this.heroX = Phaser.Math.Clamp(x, 70, W - 70);
    this.heroY = y;
    this.heroReturnT = 0.5;
  }

  punch(p: Pax) {
    const dir = p.x >= this.heroX ? 1 : -1;
    this.dashTo(p.x - dir * 78 * p.base, dir, p.y + 2);
    this.heroDir = dir as 1 | -1;
    this.hero.setFlipX(dir < 0);
    this.punchAlt = !this.punchAlt;
    this.heroSquash = 1;
    this.setHero(this.punchAlt ? 'punch2' : 'punch', 0.14);
    this.heroLunge = 26;
    const crit = Math.random() < STAT.crit(lvl('crit')) + (curChar().perk.crit ?? 0) + gearCrit() + [0, 0.1, 0.2, 0.2][this.lv.crit];
    const g = this.award(1, crit ? 2 : 1);
    const big = crit && Math.random() < STAT.bigCrit(lvl('bigCrit'));
    const dmg = this.atk * (crit ? STAT.critDmg(lvl('critDmg')) * (big ? 3 : 1) : 1) * rand(0.9, 1.1);
    if (p.chief >= 0) this.bossHit(p, dir, dmg * (this.lv.fist >= 2 ? 2 : 1), true, crit);
    else this.hurt(p, dir, dmg, crit ? 1.6 : 1, true, crit);
    if (this.lv.fist) this.chainPunch(p, dir);
    if (lvl('splash')) this.splash(p, dir);
    if (crit) { this.critFx(p, dir, big); lifeAdd('crits'); }
    if (crit && this.lv.crit >= 3) for (const q of this.pax) if (q !== p && q.state === 'walk' && Math.abs(q.x - p.x) < 230 && Math.abs(q.y - p.y) < 120) q.chief >= 0 ? this.bossHit(q, q.x >= p.x ? 1 : -1, dmg * 0.5, false) : this.hurt(q, q.x >= p.x ? 1 : -1, dmg * 0.5, 1, false);
    this.hitstop = Math.max(this.hitstop, C.hitstop + Math.min(0.04, this.combo * 0.002) + (crit ? 0.05 : 0));
    this.cameras.main.shake(90, 0.007);
    vibrate(18);
    if (this.combo > 1 && this.combo % 5 === 0) sfx.combo(this.combo / 5);
    this.popup(p.x, p.y - 250 * p.base, `+${g}`, '#ffffff', 34);
    this.sfxWord(p.x - dir * 40 * p.base, p.y - 170 * p.base, dir);
    this.emitHud();
  }

  // 스플래시(영구 업그레이드): 맞은 사람 주변을 같이 날린다
  splash(p: Pax, dir: number) {
    const r = STAT.splash(lvl('splash'));
    const near = this.pax.filter((q) => q !== p && q.state === 'walk' && q.chief < 0 && Math.hypot(q.x - p.x, (q.y - p.y) * 1.6) < r);
    this.fx('circle_02', p.x, p.y - 110 * p.base, { tint: 0xff9a3c, from: 0.2, to: (r * 2.2) / 256, dur: 260, alpha: 0.8 });
    if (!near.length) return;
    near.forEach((q) => this.hurt(q, Math.sign(q.x - p.x) || dir, this.atk * 0.5, 0.85, false));
    this.award(near.length, 1);
  }

  critFx(p: Pax, dir: number, big = false) {
    if (big && this.slowT <= 0) { this.slowMo(0.3, 0.3); this.cameras.main.zoomTo(this.cameras.main.zoom * 1.06, 90, 'Quad.easeOut', true); this.time.delayedCall(260, () => this.cameras.main.zoomTo(RES * ZB, 220, 'Quad.easeOut', true)); }
    const x = p.x, y = p.y - 150 * p.base;
    this.fx('star_07', x, y, { tint: 0xff3b2f, from: 0.5, to: 2.2, dur: 320, rot: Math.random() * 6 });
    this.fx('flare_01', x, y, { tint: 0xffffff, from: 0.4, to: 1.8, dur: 260 });
    const t = this.add.text(x + dir * 30, y - 90, big ? '빅 크리티컬!!' : '크리티컬!', { fontFamily: DISPLAY, fontSize: big ? '62px' : '50px', color: big ? '#ff6ad5' : '#ff3b2f', stroke: '#1d1a24', strokeThickness: 10 }).setOrigin(0.5).setDepth(2101).setScale(1.8).setAngle(dir * -8);
    this.tweens.add({ targets: t, scale: 1, duration: 120, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, delay: 380, duration: 300, onComplete: () => t.destroy() });
    this.cameras.main.shake(big ? 260 : 140, big ? 0.022 : 0.012);
    if (big) { this.hitstop = Math.max(this.hitstop, 0.14); this.cameras.main.flash(90, 255, 120, 220); this.fx('light_02', x, y, { tint: 0xff6ad5, from: 0.5, to: 3, dur: 420 }); }
  }

  // 강철 주먹: 맞은 사람 옆 승객도 같이 날린다. 초진화(천둥 주먹)는 작은 충격파
  chainPunch(p: Pax, dir: number) {
    const evo = this.lv.fist >= 3;
    const reach = evo ? 230 : 170;
    const near = this.pax.filter((q) => q !== p && q.state === 'walk' && q.chief < 0 && Math.hypot(q.x - p.x, (q.y - p.y) * 1.6) < reach)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    const list = evo ? near : near.slice(0, this.lv.fist);
    if (evo) {
      this.fx('circle_05', p.x, p.y - 100 * p.base, { tint: 0xff8a3c, from: 0.2, to: 1.9, dur: 320 });
      this.fx('spark_06', p.x, p.y - 120 * p.base, { tint: 0xfff0a0, from: 0.4, to: 1.6, dur: 260, rot: Math.random() * 6 });
      for (const q of this.pax) if (q !== p && q.chief >= 0 && q.state === 'walk' && Math.abs(q.x - p.x) < reach) this.bossHit(q, q.x >= p.x ? 1 : -1, this.atk * 0.5, false);
    }
    if (!list.length) return;
    list.forEach((q) => this.hurt(q, q.x === p.x ? dir : Math.sign(q.x - p.x) || dir, this.atk * 0.6, 0.95, false));
    this.award(list.length, 1);
  }

  // 반사 신경(철벽 출근 초진화): 가까이 붙은 승객을 저절로 친다
  reflex(dt: number) {
    if (this.lv.guard < 3 || this.whirlPhase !== 'none' || (this.pressing && this.charge > 0)) return;
    this.reflexT -= dt;
    if (this.reflexT > 0) return;
    const t = this.pax.find((q) => q.state === 'walk' && Math.abs(q.x - this.heroX) < 200 && Math.abs(q.y - this.heroY) < 90);
    if (t) { this.reflexT = 0.45; this.punch(t); }
  }

  useInst(f: keyof typeof INSTS) {
    if (f === 'coffee') this.squeeze = Math.max(0, this.squeeze - 50);
    else if (f === 'energy') this.special = 100;
    else if (f === 'bonus') { this.addGold(this.killGold() * 40); sfx.coin(); }
    else if (f === 'protein') this.runAtk *= 1.1;
    this.game.events.emit('bigtext', INSTS[f].name, INSTS[f].desc, '#ffffff');
  }

  // 역 사이 돌발 상황: 다음 역에 도착해 문이 닫힐 때까지 이어진다
  startEvent(force?: string) {
    const ev = force ?? (Phaser.Utils.Array.GetRandom(['brake', 'blackout', 'rush', 'fever', 'heat']) as string);
    this.event = ev; lifeAdd('events');
    const say = (t: string, sub: string, col: string) => this.game.events.emit('bigtext', t, sub, col);
    if (ev === 'brake') {
      say('급정거!', '승객들이 우르르 넘어집니다', '#ff7a2c');
      this.cameras.main.shake(500, 0.02); sfx.boom(); vibrate([80, 40, 80]);
      this.tweens.add({ targets: this.cameras.main, rotation: 0.035, duration: 120, yoyo: true, ease: 'Quad.out' });
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (const p of this.pax) if (p.state === 'walk' && p.chief < 0) { p.stun = 1.4; p.x = Phaser.Math.Clamp(p.x + dir * rand(80, 200), 40, W - 40); }
      this.squeeze = Math.min(95, this.squeeze + 8);
    } else if (ev === 'blackout') {
      say('정전!', '어두워도 버티면 골드 1.5배', '#9fb4ff');
      this.evGold = 1.5;
      this.dark = this.add.renderTexture(0, 0, W, H).setOrigin(0).setDepth(2050);
      this.darkLight = this.make.image({ key: 'fx_light_02', add: false }).setScale(1.15);
      sfx.bonk();
    } else if (ev === 'rush') {
      say('출근 러시!', '사람이 두 배, 골드도 두 배', '#ff3b2f');
      this.evSpawn = 2; this.evGold = 2;
    } else if (ev === 'fever') {
      say('럭키 칸!', '골드 2배, 필살 게이지 2배', '#ffd23a');
      this.evGold = 2; this.evSpecial = 2; sfx.fanfare();
    } else if (ev === 'heat') {
      say('냉방 고장!', '압박 40% 더, 열받아서 공격력 +25%', '#ff5a3a');
      this.evSqueeze = 1.4; this.evAtk = 1.25;
      this.tint = this.add.rectangle(0, 0, W, H, 0xff4a1a, 0.12).setOrigin(0).setDepth(2040);
      this.tweens.add({ targets: this.tint, fillAlpha: 0.2, yoyo: true, repeat: -1, duration: 900 });
    }
    if (ev === 'fever') {
      this.tint = this.add.rectangle(0, 0, W, H, 0xffd23a, 0.08).setOrigin(0).setDepth(2040).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: this.tint, fillAlpha: 0.16, yoyo: true, repeat: -1, duration: 500 });
    }
    this.game.events.emit('event', ev);
  }
  clearEvent() {
    if (!this.event) return;
    this.event = ''; this.evGold = 1; this.evSpecial = 1; this.evSqueeze = 1; this.evSpawn = 1; this.evAtk = 1;
    this.dark?.destroy(); this.dark = null; this.tint?.destroy(); this.tint = null; this.darkLight?.destroy(); this.darkLight = null;
    this.game.events.emit('event', '');
  }
  stepDark() {
    if (!this.dark || !this.darkLight) return;
    this.dark.clear().fill(0x05060c, 0.9);
    this.dark.erase(this.darkLight, this.heroX, this.heroY - 120);
  }

  // 백팩 방패: 압박이 꽉 차도 한 번 버틴다
  useShield() {
    this.shields--; this.squeeze = 45; lifeAdd('shields');
    this.cameras.main.flash(200, 160, 200, 255); this.cameras.main.shake(300, 0.014); sfx.boom(); vibrate([60, 40, 120]);
    for (const p of this.pax) if (p.state === 'walk' && p.chief < 0 && Math.abs(p.x - this.heroX) < 360) { p.stun = 0.9; p.x += (p.x >= this.heroX ? 1 : -1) * 160; }
    this.game.events.emit('bigtext', '백팩 방패!', this.shields > 0 ? `남은 방패 ${this.shields}개` : '방패가 다 떨어졌어요', '#8fb4ff');
    if (this.lv.shield >= 3 && this.whirlPhase === 'none') this.time.delayedCall(300, () => !this.over && this.startWhirl());
  }

  // 역을 떠날 때마다 증강 카드 3장 중 1장
  offerAugment() {
    this.pressing = false; this.charge = 0; this.energy.stop(); this.chargeRing.setVisible(false); this.dim.setAlpha(0);
    this.scene.pause();
    this.scene.launch('aug', {
      levels: this.lv, station: stationAt(this.station - 1).name,
      onPick: (f: Card) => {
        this.scene.resume();
        if (isInst(f)) { this.useInst(f); return; }
        this.lv[f] = Math.min(3, this.lv[f] + 1);
        if (f === 'shield') this.shields++;
        if (this.lv[f] === 3) this.game.events.emit('bigtext', '초진화!', FAMS[f].evo, '#ffd23a');
        this.game.events.emit('aug', this.lv);
      },
    });
    this.scene.bringToTop('aug');
  }

  shockwave(ch: number) {
    const radius = lerp(C.shockRadius[0], C.shockRadius[1], ch) * this.shockMul;
    const quake = this.lv.wave >= 3;
    // 앞뒤로도 범위가 있다: 같은 줄 근처만 휩쓴다
    const caught = this.pax.filter((p) => p.state === 'walk' && Math.abs(p.x - this.heroX) <= radius + 30 && (quake || Math.abs(p.y - this.heroY) <= 60 + radius * 0.22));
    this.setHero('finish', 0.45);
    this.hero.setFlipX(false);
    const ring = this.add.image(this.heroX, this.heroY - 10, 'ring').setDepth(this.heroY + 8).setScale(0.1, 0.035).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: ring, scaleX: (radius * 2) / 400 * 1.15, scaleY: (radius * 2) / 400 * 0.4, alpha: { from: 1, to: 0 }, duration: 420, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    this.dust.explode(26, this.heroX, this.heroY);
    this.fx('circle_05', this.heroX, this.heroY - 60, { tint: 0xffd23a, from: 0.2, to: (radius * 2) / 256, dur: 420, sx: 1 });
    this.fx('light_02', this.heroX, this.heroY - 100, { tint: 0xfff3c0, from: 0.4, to: 2.2, dur: 380 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      this.fx(['smoke_01', 'smoke_04', 'smoke_07'][i % 3], this.heroX + Math.cos(a) * 60 * (i % 2 ? 1 : -1), this.heroY - 10, { tint: 0xe9e2d0, from: 0.4, to: 1.4, dur: 600, alpha: 0.7, add: false, depth: this.heroY + 9, rot: Math.random() * 6 });
    }
    this.cameras.main.flash(130, 255, 255, 255);
    this.cameras.main.shake(320, 0.012 + ch * 0.012);
    sfx.boom();
    vibrate(caught.length >= 4 ? [50, 30, 80] : 40);
    if (caught.length) {
      caught.forEach((p, i) => p.chief >= 0 ? this.bossHit(p, p.x >= this.heroX ? 1 : -1, this.atk * (1 + ch) * 1.5) : this.hurt(p, p.x >= this.heroX ? 1 : -1, this.atk * (1 + ch), 1.1 + ch * 0.5, i < 3));
      const g = this.award(caught.length, 2);
      this.hitstop = Math.max(this.hitstop, C.hitstopShock);
      if (this.slowT <= 0) this.slowMo(0.22, 0.45);
      this.game.events.emit('bigtext', caught.length > 1 ? `${caught.length}명 한방!` : '퍽!', `+${g}`, caught.length >= 6 ? '#ff3b2f' : '#ffd23a');
    }
    this.emitHud();
  }

  // 파티클 텍스처 한 장을 커지며 사라지게 (Kenney Particle Pack)
  fx(key: string, x: number, y: number, o: { tint?: number; from?: number; to?: number; dur?: number; rot?: number; spin?: number; alpha?: number; depth?: number; add?: boolean; flip?: number; sx?: number } = {}) {
    const img = this.add.image(x, y, 'fx_' + key).setDepth(o.depth ?? 2002).setTint(o.tint ?? 0xffffff).setAlpha(o.alpha ?? 1)
      .setRotation(o.rot ?? 0).setScale((o.from ?? 0.2) * (o.flip ?? 1) * (o.sx ?? 1), o.from ?? 0.2);
    if (o.add !== false) img.setBlendMode(Phaser.BlendModes.ADD);
    const to = o.to ?? 1;
    this.tweens.add({ targets: img, scaleX: to * (o.flip ?? 1) * (o.sx ?? 1), scaleY: to, alpha: 0, rotation: (o.rot ?? 0) + (o.spin ?? 0), duration: o.dur ?? 260, ease: 'Cubic.out', onComplete: () => img.destroy() });
    return img;
  }

  hitFx(x: number, y: number, dir: number, power: number) {
    const stars = ['star_04', 'star_05', 'star_06', 'star_07', 'star_08'];
    this.fx(stars[Math.floor(Math.random() * stars.length)], x, y, { tint: 0xfff0a0, from: 0.3 * power, to: 1.1 * power, dur: 200, rot: Math.random() * 6 });
    this.fx('circle_02', x, y, { tint: 0xffffff, from: 0.1, to: 0.9 * power, dur: 240, alpha: 0.9 });
    const slashes = ['slash_01', 'slash_02', 'slash_03', 'slash_04'];
    this.fx(slashes[Math.floor(Math.random() * 4)], x - dir * 20, y, { tint: 0xffd36a, from: 0.5, to: 0.95 * power, dur: 180, flip: dir, rot: dir * rand(-0.4, 0.4) });
    this.fx(['spark_01', 'spark_04', 'spark_05'][Math.floor(Math.random() * 3)], x, y, { tint: 0xff9a3c, from: 0.4, to: 1.2 * power, dur: 260, rot: Math.random() * 6 });
  }

  // 만화 의성어: 콤보가 오를수록 크고 빨갛게
  sfxWord(x: number, y: number, dir: number) {
    const words = this.combo >= 20 ? ['콰직!', '뻐억!', '와장창!'] : this.combo >= 8 ? ['빡!', '퍼억!', '쾅!'] : ['퍽!', '빡!', '탁!'];
    const w = words[Math.floor(Math.random() * words.length)];
    const big = Math.min(1.6, 1 + this.combo * 0.02);
    const col = this.combo >= 20 ? '#ff3b2f' : this.combo >= 8 ? '#ff8a1f' : '#ffe14a';
    const t = this.add.text(x, y, w, { fontFamily: DISPLAY, fontSize: '64px', color: col, stroke: '#1d1a24', strokeThickness: 12 })
      .setOrigin(0.5).setDepth(2050).setAngle(dir * rand(-18, -6)).setScale(0.2 * big);
    t.setShadow(5, 6, '#1d1a24', 0, true, true);
    this.tweens.add({ targets: t, scale: big, duration: 110, ease: 'Back.out' });
    this.tweens.add({ targets: t, x: x - dir * 30, y: y - 40, alpha: 0, delay: 220, duration: 260, onComplete: () => t.destroy() });
  }

  slowMo(scale: number, dur: number) { this.slow = scale; this.slowT = dur; }

  // ── 회오리 펀치 ──
  // 연출 설계: 기 모으기(슬로) → 회오리 기둥이 서고 주변 승객을 빨아들여 공중에 돌림 → 마지막에 한꺼번에 사방으로 날림.
  // 핵심은 "모았다가 한 번에 터뜨리는" 보상감. 잡힌 사람 수가 많을수록 마무리가 커진다.
  startWhirl() {
    if (this.special < 100 || this.whirlPhase !== 'none' || this.over) return;
    unlockAudio();
    this.special = 0; track('whirls'); lifeAdd('whirls');
    this.pressing = false; this.charge = 0; this.energy.stop(); this.chargeRing.setVisible(false);
    this.heroX = W / 2; this.hero.x = W / 2; this.heroY = FLOOR;
    this.whirlPhase = 'intro'; this.whirlT = 0.6; this.whirlPower = 0; this.whirlCaught = 0;
    this.setHero('charge'); this.hero.setFlipX(false);
    this.slow = 0.1; this.slowT = 0.6;
    this.tweens.add({ targets: this.dim, alpha: 0.6, duration: 120 });
    this.cameras.main.zoomTo(RES * ZB * 1.08, 220, 'Quad.easeOut');
    this.cameras.main.pan(W / 2, FLOOR - 260, 220, 'Quad.easeOut');
    this.energy.start();
    sfx.charge(1); sfx.whoosh(0.5);
    this.game.events.emit('cutin');
    this.emitHud();
  }

  beginSpin() {
    this.whirlPhase = 'spin'; this.whirlT = this.whirlSecs;
    this.energy.stop(); this.slow = 1; this.slowT = 0;
    this.tweens.add({ targets: this.dim, alpha: 0.35, duration: 150 });
    this.tweens.add({ targets: this, whirlPower: 1, duration: 260, ease: 'Back.out' });
    this.cameras.main.flash(90, 200, 240, 255);
    this.cameras.main.shake(200, 0.01);
    sfx.boom(); vibrate(30);
    // 종이 서류가 같이 휘말린다
    for (let i = 0; i < 16; i++) {
      const img = this.add.image(W / 2, FLOOR, 'paper').setScale(rand(0.7, 1.1));
      this.papers.push({ img, a: rand(0, Math.PI * 2), r: rand(60, 300), h: rand(0, 560), sp: rand(7, 12) });
    }
  }

  tornadoAt(u: number) {
    const wob = Math.sin(this.time_ * 3 + u * 4) * 22 * u;
    return { x: W / 2 + wob, y: lerp(FLOOR - 6, FLOOR - 640, u), rx: lerp(80, 330, Math.pow(u, 1.15)) * this.whirlPower, ry: 0 };
  }

  drawTornado() {
    const back = this.tornBack, front = this.tornFront;
    back.clear(); front.clear();
    if (this.whirlPower <= 0.01) return;
    const t = this.time_;
    const N = 10;
    // 기둥 몸통 (반투명)
    const left: Phaser.Math.Vector2[] = [], right: Phaser.Math.Vector2[] = [];
    for (let k = 0; k <= N; k++) {
      const r = this.tornadoAt(k / N);
      left.push(new Phaser.Math.Vector2(r.x - r.rx, r.y));
      right.unshift(new Phaser.Math.Vector2(r.x + r.rx, r.y));
    }
    back.fillStyle(0xcff4ff, 0.16 * this.whirlPower).fillPoints([...left, ...right], true);
    // 회전하는 바람 줄기: 앞쪽 반은 주인공 위, 뒤쪽 반은 뒤에
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      const r = this.tornadoAt(u);
      const ry = r.rx * 0.2 + 6;
      for (let j = 0; j < 3; j++) {
        const a0 = -t * (15 - u * 6) + k * 0.9 + j * 2.094;
        const seg = 1.5;
        let prev: [number, number, boolean] | null = null;
        for (let q = 0; q <= 12; q++) {
          const a = a0 + (seg * q) / 12;
          const x = r.x + Math.cos(a) * r.rx, y = r.y + Math.sin(a) * ry;
          const isFront = Math.sin(a) > 0;
          if (prev) {
            const fade = q / 12; // 꼬리는 가늘고 머리는 굵게
            const g = isFront ? front : back;
            g.lineStyle(lerp(2, isFront ? 13 : 7, fade) * (0.6 + u * 0.6), isFront ? 0xffffff : 0x8fdcff, (isFront ? 0.9 : 0.55) * this.whirlPower);
            g.lineBetween(prev[0], prev[1], x, y);
          }
          prev = [x, y, isFront];
        }
      }
    }
    // 바닥 먼지 고리
    front.lineStyle(6, 0xe9e4d6, 0.5 * this.whirlPower).strokeEllipse(W / 2, FLOOR + 6, 260 * this.whirlPower + Math.sin(t * 20) * 8, 50);
  }

  orbitStep(p: Pax, dt: number) {
    p.oa += (9 - p.oh / 200) * dt;
    p.oh = Math.min(p.oh + 420 * dt, p.ohMax);
    const u = p.oh / 640;
    const r = this.tornadoAt(u);
    p.orr = lerp(p.orr, r.rx * 0.95 + 20, Math.min(1, dt * 6));
    p.x = r.x + Math.cos(p.oa) * p.orr;
    p.y = r.y + Math.sin(p.oa) * (p.orr * 0.2 + 6) + 70 * p.base;
    const front = Math.sin(p.oa) > 0;
    const sc = P_SCALE * p.base * (front ? 1 : 0.86);
    p.img.setTexture(`${p.tk}_fly`).setScale(sc * p.facing, sc).setPosition(p.x, p.y)
      .setRotation(p.oa * 2.2 + p.seed).setDepth(front ? 1400 : FLOOR - 70);
    p.img.setTint(front ? 0xffffff : 0xb7c6d8);
  }

  whirlSpin(dt: number) {
    const cx = W / 2;
    // 주인공: 정면→옆→뒤→옆, 초당 5바퀴. 살짝 떠서 돈다.
    const f = Math.floor((this.time_ * 20) % 4);
    this.hero.setTexture(hk(f === 2 ? 'spinB' : 'spinF'));
    const sx = f === 1 || f === 3 ? 0.55 : 1;
    this.hero.setScale(H_SCALE * sx, H_SCALE).setFlipX(f === 3);
    this.hero.y = FLOOR + 6 - 26 * this.whirlPower - Math.sin(this.time_ * 9) * 6;
    this.ghostT -= dt;
    if (this.ghostT <= 0) {
      this.ghostT = 0.03;
      const gh = this.add.image(this.hero.x, this.hero.y, this.hero.texture.key).setOrigin(this.hero.originX, this.hero.originY)
        .setScale(this.hero.scaleX, this.hero.scaleY).setFlipX(this.hero.flipX).setDepth(FLOOR + 4).setTintFill(0x9fe8ff).setAlpha(0.4);
      this.tweens.add({ targets: gh, alpha: 0, duration: 140, onComplete: () => gh.destroy() });
    }
    this.drawTornado();
    this.twirlT -= dt;
    if (this.twirlT <= 0) {
      this.twirlT = 0.07;
      const tw = ['twirl_01', 'twirl_02', 'twirl_03'][Math.floor(Math.random() * 3)];
      this.fx(tw, W / 2, FLOOR - rand(120, 420), { tint: 0x9fe8ff, from: 1.0, to: 2.2, dur: 300, rot: Math.random() * 6, spin: 4, alpha: 0.7, sx: 1, depth: FLOOR + 6 }).setScale(1.0, 0.35);
    }
    this.papers.forEach((pp) => {
      pp.a += pp.sp * dt; pp.h = (pp.h + 180 * dt) % 640;
      const r = this.tornadoAt(pp.h / 640);
      const front = Math.sin(pp.a) > 0;
      pp.img.setPosition(r.x + Math.cos(pp.a) * (r.rx + 10), r.y + Math.sin(pp.a) * (r.rx * 0.2 + 6))
        .setRotation(pp.a * 3).setScale(Math.abs(Math.cos(pp.a * 2)) * 0.9 + 0.2, 0.9).setDepth(front ? 1401 : FLOOR - 71).setAlpha(front ? 1 : 0.6);
    });
    this.whooshT -= dt;
    if (this.whooshT <= 0) { this.whooshT = 0.16; sfx.whoosh(0.25); }
    if (Math.random() < 0.35) this.dust.emitParticleAt(cx + rand(-160, 160), FLOOR + rand(-10, 20), 1);
    // 빨아들이기 → 닿으면 공중으로 말려 올라감
    let caught = 0;
    for (const p of this.pax) {
      if (p.state === 'orbit') { this.orbitStep(p, dt); continue; }
      if (p.state !== 'walk') continue;
      const d = p.x - cx;
      const pull = 300 + (1 - Math.min(1, Math.abs(d) / 500)) * 700;
      p.x -= Math.sign(d) * pull * dt;
      p.img.setRotation(-Math.sign(d) * 0.25); // 끌려가며 휘청
      if (p.chief >= 0) {
        // 보스는 안 딸려 올라가고 버티면서 계속 맞는다
        p.stun -= dt;
        if (Math.abs(p.x - cx) < 200 && p.stun <= -0.12) { this.bossHit(p, d >= 0 ? 1 : -1, this.atk, caught < 1); caught++; }
        continue;
      }
      if (Math.abs(p.x - cx) < 150) {
        // 회오리 한 방으로 못 쓰러뜨리는 튼튼한 승객은 맞고 튕겨 나간다(필살기가 무한 리셋이 되지 않게)
        if (p.hp > this.whirlDmg) {
          if (!p.whirlHit) { p.whirlHit = true; this.hurt(p, d >= 0 ? 1 : -1, this.whirlDmg, 1, caught < 2); }
          p.x = cx + (d >= 0 ? 1 : -1) * 260;
          continue;
        }
        p.state = 'orbit'; p.oa = d >= 0 ? 0.2 : Math.PI - 0.2; p.orr = Math.abs(d); p.oh = 20; p.ohMax = rand(260, 600);
        const hx = p.x, hy = p.y - 150 * p.base;
        this.sparks.explode(8, hx, hy);
        const s = this.add.image(hx, hy, 'spark').setDepth(2001).setScale(0.3).setRotation(Math.random() * 6);
        this.tweens.add({ targets: s, scale: 0.8, alpha: { from: 1, to: 0 }, duration: 150, onComplete: () => s.destroy() });
        if (caught < 2) sfx.punch(0.9);
        caught++;
      }
    }
    if (caught) {
      this.whirlCaught += caught;
      const g = this.award(caught, 1.5);
      this.popup(cx + rand(-120, 120), FLOOR - 520, `+${g}`, '#9fe8ff', 46);
      this.cameras.main.shake(70, 0.006);
      vibrate(10);
    }
  }

  endWhirl() {
    this.whirlPhase = 'none';
    this.hero.setScale(H_SCALE).setFlipX(false);
    this.hero.y = FLOOR + 6;
    // 남은 승객까지 전부 → 회오리에 걸린 사람들과 함께 사방으로 터진다
    const orbit = this.pax.filter((p) => p.state === 'orbit');
    const rest = this.pax.filter((p) => p.state === 'walk');
    this.setHero('finish', 0.7);
    this.cameras.main.zoomTo(RES * ZB * 1.15, 70, 'Quad.easeOut', true);
    this.time.delayedCall(170, () => { this.cameras.main.zoomTo(RES * ZB, 260, 'Quad.easeOut', true); this.cameras.main.pan(W / 2, CY, 260); });
    this.tweens.add({ targets: this.dim, alpha: 0, duration: 260 });
    this.tweens.add({ targets: this, whirlPower: 0, duration: 140, onUpdate: () => this.drawTornado(), onComplete: () => this.drawTornado() });
    this.papers.forEach((pp) => {
      const a = rand(0, Math.PI * 2);
      this.tweens.add({ targets: pp.img, x: pp.img.x + Math.cos(a) * 700, y: pp.img.y + Math.sin(a) * 500 - 200, angle: rand(-720, 720), alpha: 0, duration: 900, ease: 'Cubic.out', onComplete: () => pp.img.destroy() });
    });
    this.papers = [];
    this.cameras.main.flash(180, 255, 255, 255);
    this.cameras.main.shake(450, 0.024);
    this.fx('flare_01', W / 2, FLOOR - 300, { tint: 0xcff6ff, from: 0.5, to: 4, dur: 600, spin: 2 });
    this.fx('magic_02', W / 2, FLOOR - 300, { tint: 0x9fe8ff, from: 0.5, to: 3.5, dur: 700, spin: -2 });
    sfx.boom(); this.time.delayedCall(90, () => sfx.boom());
    vibrate([60, 40, 120]);
    for (let i = 0; i < 2; i++) {
      const ring = this.add.image(W / 2, FLOOR - 200 - i * 120, 'ring').setDepth(1450).setScale(0.1, 0.04).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: ring, scaleX: 2.8 - i * 0.6, scaleY: 0.9 - i * 0.2, alpha: { from: 1, to: 0 }, delay: i * 60, duration: 520, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    }
    orbit.forEach((p, i) => {
      p.img.clearTint();
      this.impact(p, Math.cos(p.oa) >= 0 ? 1 : -1, 1.6, i < 3);
      const a = p.oa;
      const dir = Math.cos(a) >= 0 ? 1 : -1;
      p.pending = { vx: Math.cos(a) * rand(1500, 2200) + dir * 300, vy: -rand(500, 1300), vrot: dir * rand(900, 1600) };
    });
    rest.forEach((p, i) => { const dir = p.x >= W / 2 ? 1 : -1; if (p.chief >= 0) this.bossHit(p, dir, this.atk * 4); else if (p.whirlHit) p.whirlHit = false; else this.hurt(p, dir, this.whirlDmg, 1.5, i < 2); });
    const n = orbit.length + rest.filter((p) => p.hp <= 0.001 || p.state !== "walk").length;
    if (n) { const sp = this.special; this.award(n, 2.5); this.special = sp; } // 필살 게이지는 회오리로 다시 차지 않게
    if (this.lv.whirl >= 3) this.special = Math.max(this.special, 50); // 태풍: 절반 바로 충전
    this.hitstop = 0.14;
    this.slowMo(0.3, 0.6);
    const total = this.whirlCaught + rest.length;
    this.game.events.emit('bigtext', total >= 10 ? '대청소!' : '싹쓸이!', `${total}명 날림`, '#9fe8ff');
    this.emitHud();
  }
  whirlPower = 0;
  twirlT = 0;
  whirlCaught = 0;
  papers: { img: Phaser.GameObjects.Image; a: number; r: number; h: number; sp: number }[] = [];
  tornBack!: Phaser.GameObjects.Graphics;
  bars!: Phaser.GameObjects.Graphics;
  shadows!: Phaser.GameObjects.Graphics;
  pet?: Phaser.GameObjects.Image;
  petT = 1;
  petBusy = false;

  // 펫: 주인공 뒤를 따라다니다가 주기마다 가까운 승객에게 달려가 때린다
  stepPet(dt: number) {
    const cfg = curPet();
    if (!this.pet || !cfg) return;
    const back = -this.heroDir * 110;
    const hx = this.hero.x + back, hy = this.heroY - (cfg.fly ? 230 : 0) + Math.sin(this.time_ * (cfg.fly ? 8 : 5)) * (cfg.fly ? 14 : 4);
    if (!this.petBusy) {
      this.pet.x = lerp(this.pet.x, hx, 1 - Math.exp(-8 * dt));
      this.pet.y = lerp(this.pet.y, hy, 1 - Math.exp(-8 * dt));
      this.pet.setFlipX(this.heroDir < 0).setDepth(cfg.fly ? 1600 : this.pet.y + 40);
    }
    this.petT -= dt;
    if (this.petT > 0 || this.petBusy || this.whirlPhase !== 'none') return;
    const t = this.pax.filter((q) => q.state === 'walk').sort((a, b) => Math.abs(a.x - this.pet!.x) - Math.abs(b.x - this.pet!.x))[0];
    if (!t || Math.abs(t.x - this.pet.x) > 420) { this.petT = 0.3; return; }
    this.petT = cfg.every; this.petBusy = true;
    const dir = t.x >= this.pet.x ? 1 : -1;
    this.pet.setFlipX(dir < 0);
    this.tweens.add({ targets: this.pet, x: t.x - dir * 60, y: cfg.fly ? t.y - 150 * t.base : t.y, duration: 120, ease: 'Quad.in', onComplete: () => {
      if (t.state === 'walk') {
        const dmg = this.atk * cfg.pct;
        if (cfg.aoe) {
          this.fx('circle_05', this.pet!.x, this.pet!.y - 40, { tint: 0x9fe8ff, from: 0.2, to: (cfg.aoe * 2) / 256, dur: 300 });
          this.pax.filter((q) => q.state === 'walk' && Math.abs(q.x - this.pet!.x) < cfg.aoe && Math.abs(q.y - t.y) < 90).forEach((q) => this.hurt(q, Math.sign(q.x - this.pet!.x) || dir, dmg, 0.8, false));
          sfx.bonk();
        } else { this.hurt(t, dir, dmg, 0.8, false); sfx.punch(0.5); }
      }
      this.tweens.add({ targets: this.pet, scaleX: this.pet!.scaleX * 1.15, yoyo: true, duration: 60, onComplete: () => { this.petBusy = false; } });
    } });
  }
  tornFront!: Phaser.GameObjects.Graphics;

  popup(x: number, y: number, text: string, color: string, size: number) {
    const t = this.add.text(x, y, text, { fontFamily: DISPLAY, fontSize: `${size}px`, color, stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5).setDepth(2100).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 80, alpha: 0, delay: 260, duration: 420, ease: 'Quad.in', onComplete: () => t.destroy() });
  }

  // ── 노선 ──
  spawn(boss: boolean) {
    const fromLeft = Math.random() < 0.5;
    const depth = Math.random();
    const base = lerp(0.86, 1.14, depth) * K;
    const prog = Math.min(1, this.station / 7);
    const speed = LINE.speed * lerp(C.walkSpeed[0], C.walkSpeed[1], prog) * rand(0.8, 1.2) * (boss ? C.bossSpeedBoost : 1) * Math.min(1.5, diffAt(this.station));
    // 이번 구간의 새 빌런이 절반 정도 나온다
    const { pool, featured } = mobPool(this.station);
    const mi = featured.length && Math.random() < 0.5 ? featured[Math.floor(Math.random() * featured.length)] : pool[Math.floor(Math.random() * pool.length)];
    const tk = `p${mi}`;
    const x = fromLeft ? -rand(40, 140) : W + rand(40, 140);
    const y = lerp(Y0, Y1, depth);
    const img = this.add.image(x, y, `${tk}_walkA`);
    const facing: 1 | -1 = fromLeft ? 1 : -1;
    img.setScale(P_SCALE * base * facing, P_SCALE * base);
    const hp = this.mobHp() * MOBS[mi].hp, sp = speed * MOBS[mi].sp;
    this.pax.push({ img, tk, chief: -1, hp, maxHp: hp, stun: 0, x, y, vx: fromLeft ? sp : -sp, vy: 0, rot: 0, vrot: 0, base, state: 'walk', facing, pressing: false, t: 0, bounced: false, seed: Math.random() * 10, oa: 0, orr: 0, oh: 0, ohMax: 0 });
  }

  // 보스 등장: 반대편 문에서 천천히 걸어온다. 체력바가 있고 여러 대 맞아야 쓰러진다
  spawnChief(n: number) {
    const cfg = C.chiefs[n];
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? -40 : W + 40;
    const y = FLOOR + 75; // 맨 앞줄
    const base = K * cfg.scale;
    const facing: 1 | -1 = fromLeft ? 1 : -1;
    const tk = `b${n}`;
    const img = this.add.image(x, y, `${tk}_walkA`).setScale(P_SCALE * base * facing, P_SCALE * base);
    const hp = (1 - (n === 0 ? 0.35 : 0.2) * this.assist) * this.mobHp() * LINE.bossHp * cfg.hp * (n === 2 ? 1 : 1 + 0.15 * Math.floor(bossIndex(this.station) / 2)) * (1 + 0.5 * this.rushKills);
    this.pax.push({ img, tk, chief: n, hp, maxHp: hp, stun: 0, x, y, vx: fromLeft ? cfg.speed : -cfg.speed, vy: 0, rot: 0, vrot: 0, base, state: 'walk', facing, pressing: false, t: 0, bounced: false, seed: Math.random() * 10, oa: 0, orr: 0, oh: 0, ohMax: 0 });
    this.game.events.emit('chief', cfg.name, n);
    this.cameras.main.shake(300, 0.008);
    sfx.boom();
  }

  chiefAlive() { return this.pax.some((p) => p.chief >= 0 && (p.state === 'walk' || p.state === 'orbit')); }

  bossHit(p: Pax, dir: number, dmg: number, sound = true, crit = false) {
    dmg *= 1 + (curChar().perk.boss ?? 0);
    p.hp -= dmg;
    this.dmgNum(p, dmg, crit);
    if (p.hp <= 0) return this.bossKO(p, dir);
    p.stun = 0.22;
    p.x = Phaser.Math.Clamp(p.x + dir * 46, 40, W - 40);
    p.img.setTexture(`${p.tk}_hit`).setTintFill(0xffffff);
    this.time.delayedCall(70, () => p.img.active && p.img.clearTint());
    const hx = p.x - dir * 30 * p.base, hy = p.y - 170 * p.base;
    const sp = this.add.image(hx, hy, 'spark').setDepth(2001).setScale(0.3).setRotation(Math.random() * 6);
    this.tweens.add({ targets: sp, scale: 1, alpha: { from: 1, to: 0 }, duration: 160, ease: 'Quad.out', onComplete: () => sp.destroy() });
    this.sparks.explode(12, hx, hy);
    this.hitFx(hx, hy, dir, 1.3);
    if (sound) sfx.punch(1.1);
    this.cameras.main.shake(110, 0.009);
  }

  bossKO(p: Pax, dir: number) {
    const cfg = C.chiefs[p.chief];
    lifeBoss(p.chief);
    p.hp = 0;
    this.impact(p, dir, 2.2);
    p.pending = { vx: dir * 1900, vy: -1500, vrot: dir * 900 };
    this.hitstop = 0.24;
    this.slowMo(0.15, 1.0);
    this.cameras.main.flash(200, 255, 255, 255);
    this.cameras.main.shake(600, 0.03);
    const kx = p.x, ky = p.y - 160 * p.base;
    this.fx('light_02', kx, ky, { tint: 0xffe08a, from: 0.5, to: 3.2, dur: 700 });
    this.fx('flare_01', kx, ky, { tint: 0xffffff, from: 0.4, to: 2.6, dur: 600, spin: 1 });
    this.fx('circle_05', kx, ky, { tint: 0xff6a3c, from: 0.2, to: 3, dur: 600 });
    this.cameras.main.zoomTo(RES * ZB * 1.15, 80, 'Quad.easeOut', true);
    this.time.delayedCall(400, () => this.cameras.main.zoomTo(RES * ZB, 400, 'Quad.easeOut', true));
    sfx.boom(); this.time.delayedCall(120, () => sfx.boom());
    vibrate([80, 40, 160]);
    this.score += cfg.bonus;
    this.time.delayedCall(300, () => sfx.coin()); this.addGold((cfg.bonus / 10) * (1 + this.station * 0.1) * (this.mode === 'boss' ? 0.3 : 1));
    this.gainXp(cfg.bonus / 20 * (1 + this.station * 0.1));
    this.special = Math.min(100, this.special + 40);
    this.game.events.emit('bigtext', 'K.O.!', `${cfg.name} 격파 +${cfg.bonus}`, '#ff3b2f');
    if (this.mode === 'boss' || this.mode === 'endless') {
      this.rushKills++;
      const it = this.mode === 'boss' || this.rushKills % 3 === 0 ? openBox(true) : null;
      if (it) this.time.delayedCall(900, () => this.game.events.emit('bigtext', '장비 상자!', `${rarName(it)}급 ${itemName(it)}`, '#' + rarColor(it).toString(16).padStart(6, '0')));
    }
  }

  openDoors() {
    const st = stationAt(this.station);
    const prog = Math.min(1, this.station / 7);
    const a = this.assist, r = st.boss ? [lerp(C.bossBoard[0], 9, a), lerp(C.bossBoard[1], 14, a)] : C.normalBoard;
    this.toBoard = Math.round(lerp(r[0], r[1], prog) * diffAt(this.station) * Math.min(st.boss ? 1.35 : 9, this.effCrowd(st.crowd))); // 보스역·초반은 완만하게
    if (this.routeMode && st.crowd >= 120) this.time.delayedCall(700, () => !this.over && this.game.events.emit('toast', `지옥철! ${st.name}역 혼잡도 ${st.crowd}%`, '#ff6b5a'));
    this.phase = this.lineEnd ? 'final' : 'doors';
    this.phaseT = (st.boss ? C.bossDoorSeconds : C.doorSeconds);
    if (this.lineEnd) this.time.delayedCall(400, () => !this.over && this.game.events.emit('bigtext', '종점!', `${st.name}역 · 다 잡으면 노선 완주`, '#ffd23a'));
    this.spawnT = 0.25;
    this.drawWindows('stop');
    this.doorLights.forEach((l) => l.setFillStyle(st.boss ? 0xff9f8a : 0xfff2b8));
    sfx.chime(!!st.boss);
    if (st.boss) this.cameras.main.shake(400, 0.006);
    music.play(st.boss || this.mode === 'boss' ? 'boss' : 'game');
    if (st.chief !== undefined) this.time.delayedCall(900, () => !this.over && this.spawnChief(st.chief!));
    this.game.events.emit('station', this.stationInfo(true));
  }

  update(_: number, deltaMs: number) {
    const raw = Math.min(deltaMs / 1000, 0.05);
    if (this.over) return;
    // 던전 제한 시간은 실제 시간으로 (히트스톱·슬로모에 늘어나지 않게)
    if (isFinite(this.modeEnd)) { this.modeT = (this.modeEnd - performance.now()) / 1000; if (this.modeT <= 0) { this.finish('arrived'); return; } }
    // 충전은 실시간
    if (this.pressing) {
      this.holdT += raw;
      const prev = this.charge;
      this.charge = Phaser.Math.Clamp(((this.holdT - C.chargeDelay) * this.chargeSpeed) / (C.fullCharge - C.chargeDelay), 0, 1);
      if (this.charge > 0) {
        if (prev === 0) {
          this.setHero('charge'); this.hero.setFlipX(false);
          this.energy.start(); this.chargeRing.setVisible(true);
          this.cameras.main.zoomTo(RES * ZB * 1.05, 300);
        }
        const r = lerp(C.shockRadius[0], C.shockRadius[1], this.charge) * this.shockMul;
        this.chargeRing.setPosition(this.heroX, this.heroY + 4).setDepth(this.heroY - 1);
        this.energy.setPosition(this.heroX, this.heroY);
        this.chargeRing.setScale(r / 100).setStrokeStyle(6 / (r / 100), this.charge >= 1 ? 0xff3b2f : 0xffd23a, 0.5 + this.charge * 0.5);
        this.dim.setAlpha(this.charge * 0.3);
        this.hero.x = this.heroX + rand(-1, 1) * this.charge * 4;
        this.chargeTick -= raw;
        if (this.chargeTick <= 0) { this.chargeTick = 0.11; sfx.charge(this.charge); }
        if (this.charge >= 1 && prev < 1) { this.cameras.main.flash(60, 255, 80, 40); vibrate(20); }
      }
    }

    if (this.keys && this.whirlPhase === 'none') {
      const k = this.keys;
      const mv = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
      const mvY = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
      if (mvY) this.heroY = Phaser.Math.Clamp(this.heroY + mvY * 300 * raw, Y0, Y1);
      if (mv) { this.heroX = Phaser.Math.Clamp(this.heroX + mv * 560 * raw, 70, W - 70); this.heroReturnT = 0.6; this.heroDir = mv as 1 | -1; this.hero.setFlipX(mv < 0); }
      if (Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.J)) this.keyPunch();
      if (Phaser.Input.Keyboard.JustDown(k.K)) this.startWhirl();
    }
    // 회오리 연출은 실시간 타이머
    if (this.whirlPhase === 'intro') {
      this.whirlT -= raw;
      if (this.whirlT <= 0) {
        this.beginSpin();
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
      if (this.whirlT <= 0) this.endWhirl();
    }

    this.stepRoute(dt);
    this.stepPax(dt);
    this.reflex(dt);
    this.stepPet(dt);
    this.renderScene(dt, raw); this.stepDark();

    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.emitHud();

    if (this.squeeze >= 100) { if (this.shields > 0) this.useShield(); else this.finish('squeezed'); }
  }

  // 월급날 특급: 45초 동안 쏟아지는 승객, 골드 5배, 끼여도 안 죽음
  stepGold(dt: number) {
    this.doorOpen = Math.min(1, this.doorOpen + dt * 4);
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawn(false); this.spawnT = this.mode === 'time' ? rand(0.18, 0.32) : rand(0.22, 0.4); }
    this.squeeze = Math.min(this.squeeze, 90);
    this.game.events.emit('modeinfo', this.mode === 'time' ? `타임어택 · ${this.kills}명 · ${Math.ceil(Math.max(0, this.modeT))}초` : `월급날 특급 · ${Math.ceil(Math.max(0, this.modeT))}초`);
  }

  // 퇴근길 보스 러시: 보스가 끝없이, 잡을 때마다 장비 상자
  stepBoss(dt: number) {
    this.doorOpen = Math.min(1, this.doorOpen + dt * 4);
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawn(false); this.spawnT = rand(1.0, 1.6); }
    if (!this.chiefAlive()) {
      this.rushT -= dt;
      if (this.rushT <= 0) { this.rushT = 1.6; this.spawnChief(BOSS_ROT[this.rushKills % BOSS_ROT.length]); }
    }
    this.game.events.emit('modeinfo', this.mode === 'endless' ? `무한 보스 · ${this.rushKills}마리 · 최고 ${modeBest('endless').best}` : `보스 러시 · ${this.rushKills}마리 · ${Math.ceil(Math.max(0, this.modeT))}초`);
  }

  stepRoute(dt: number) {
    if (this.mode === 'gold' || this.mode === 'time') return this.stepGold(dt);
    if (this.mode === 'boss' || this.mode === 'endless') return this.stepBoss(dt);
    this.phaseT -= dt;
    const st = stationAt(this.station);
    if (this.phase === 'ride') {
      this.doorOpen = Math.max(0, this.doorOpen - dt * 3);
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        // 무리 지어 탄다: 역이 갈수록 한 번에 여러 명
        const n = 1 + (Math.random() < Math.min(0.6, this.station * 0.06) ? 1 : 0) + (Math.random() < Math.min(0.3, this.station * 0.02) ? 1 : 0);
        for (let i = 0; i < n; i++) this.spawn(false);
        this.spawnT = (C.rideSpawnGap * rand(0.7, 1.3) * n) / diffAt(this.station) / this.evSpawn / LINE.spawn / Math.sqrt(this.effCrowd(stationAt(this.station).crowd));
      }
      if (this.phaseT <= 0) this.openDoors();
    } else {
      this.doorOpen = Math.min(1, this.doorOpen + dt * 4);
      this.spawnT -= dt;
      if (this.toBoard > 0 && this.spawnT <= 0 && this.doorOpen > 0.6) {
        this.spawn(!!st.boss); this.toBoard--;
        this.spawnT = st.boss ? C.bossSpawnGap * rand(0.5, 1.5) : rand(0.35, 0.6);
      }
      if (this.phaseT <= 0 && !this.chiefAlive()) {
        if (this.phase === 'final') return this.finish('arrived');
        music.play('game');
        this.station++; track('stations'); lifeAdd('stations'); if (this.routeMode) this.addGold(15 * this.station * Math.pow(1.06, this.station)); this.phase = 'ride'; this.phaseT = C.rideSeconds * LINE.ride; this.spawnT = 1;
        this.drawWindows('ride');
        this.game.events.emit('station', this.stationInfo(false));
        this.clearEvent();
        if (this.station >= 2 && !stationAt(this.station).boss && this.routeMode && Math.random() < (this.mode === 'hard' ? 0.7 : 0.4) + LINE.event) this.time.delayedCall(1200, () => !this.over && this.startEvent());
        if (this.station % LOOP_LEN === 0) this.time.delayedCall(200, () => this.game.events.emit('bigtext', `${this.station / LOOP_LEN + 1}바퀴째!`, '승객이 더 거칠어집니다', '#ff7a2c'));
        // 증강은 2역마다: 12장이 한 바퀴(23역)에 걸쳐 나오게 해서 중반에 다 차버리지 않게
        if (this.station % 2 === 0) this.time.delayedCall(450, () => !this.over && this.routeMode && this.offerAugment());
      }
    }
  }

  // 킥라니: 빠르게 돌진 → 들이받고(압박 +) 튕겨 나갔다가 다시 돌진
  stepKick(p: Pax, dt: number) {
    const cx = W / 2;
    const toward = Math.sign(cx - p.x) || 1;
    if (p.vy === 0) p.vy = 1; // 1: 돌진, -1: 후퇴
    if (p.vy > 0) {
      p.x += toward * 520 * dt;
      p.facing = toward as 1 | -1;
      if (Math.abs(p.x - cx) < 110) {
        this.squeeze = Math.min(100, this.squeeze + 9);
        this.cameras.main.shake(160, 0.012); sfx.bonk(); vibrate(30);
        this.hero.setTint(0xff9a9a); this.time.delayedCall(120, () => this.hero.clearTint());
        p.vy = -1;
      }
    } else {
      p.x -= toward * 380 * dt;
      p.facing = -toward as 1 | -1;
      if (Math.abs(p.x - cx) > 300) p.vy = 1;
    }
    p.x = Phaser.Math.Clamp(p.x, 30, W - 30);
    p.pressing = false;
  }

  stepPax(dt: number) {
    const cx = W / 2;
    const sides: Pax[][] = [[], []];
    for (const p of this.pax) {
      p.t += dt;
      if (p.state === 'walk') {
        if (p.stun > 0) { p.stun -= dt; continue; } // 맞고 휘청이는 중엔 멈춤
        if (p.chief === 2) { this.stepKick(p, dt); continue; }
        sides[p.x < cx ? 0 : 1].push(p);
      } else if (p.state === 'fly' || p.state === 'splat') {
        p.vy += C.gravity * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        // 볼링: 날아가는 승객이 서 있는 승객에 부딪히면 같이 쓰러뜨린다 (한 명당 최대 3명)
        if (p.state === 'fly' && (p.bowl ?? 0) < 3 && Math.abs(p.vx) > 500) {
          for (const q of this.pax) {
            if (q === p || q.state !== 'walk' || q.chief >= 0 || Math.abs(q.x - p.x) > 70 || Math.abs(q.y - (p.gy ?? p.y)) > 90 || p.y < (p.gy ?? p.y) - 260) continue;
            p.bowl = (p.bowl ?? 0) + 1;
            this.hurt(q, p.vx > 0 ? 1 : -1, this.atk * 0.7, 1.3, false);
            this.stars.explode(5, q.x, q.y - 120 * q.base);
            this.hitstop = Math.max(this.hitstop, 0.03);
            if (p.bowl === 2) { const st = this.add.text(q.x, q.y - 260 * q.base, '스트라이크!', { fontFamily: DISPLAY, fontSize: '40px', color: '#ffd23a', stroke: '#1d1a24', strokeThickness: 8 }).setOrigin(0.5).setDepth(2101).setScale(0.5); this.tweens.add({ targets: st, scale: 1, duration: 140, ease: 'Back.out' }); this.tweens.add({ targets: st, y: st.y - 50, alpha: 0, delay: 500, duration: 300, onComplete: () => st.destroy() }); }
            break;
          }
        }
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
        if (next <= my) { p.x = cx + sign * my; p.pressing = i === 0; queued += p.chief >= 0 ? C.chiefs[p.chief].press : 1; }
        else { p.x += p.vx * dt; p.pressing = false; }
        stop = Math.max(stop, Math.abs(p.x - cx) - half) + half * 1.15;
      });
      if (queued) rate += C.squeezePerSec * (1 + C.squeezeQueueBonus * (queued - 1)) * this.squeezeMul * this.evSqueeze * (stationAt(this.station).crowd >= 120 ? 1 + 0.15 * this.crowdK : 1) * (1 + this.station * 0.05); // 갈수록 미는 힘도 세짐
    });
    // 보스는 군중 뒤에 묻혀 화면 밖에 걸리지 않게
    for (const p of this.pax) if (p.chief >= 0 && p.state === 'walk' && p.t > 1.2) p.x = Phaser.Math.Clamp(p.x, 110, W - 110);
    this.squeezeRate = this.whirlPhase === 'none' ? rate : 0;
    if (rate && this.whirlPhase === 'none') this.squeeze += rate * dt;
    else this.squeeze -= C.squeezeRecover * this.recoverMul * dt;
    this.squeeze = Phaser.Math.Clamp(this.squeeze, 0, 100);
    this.pax = this.pax.filter((p) => {
      if (p.state === 'gone') { p.img.destroy(); return false; }
      return true;
    });
  }

  renderScene(dt: number, raw: number) {
    for (const p of this.pax) {
      p.img.setPosition(p.x, p.y);
      if (p.state === 'walk' && p.chief >= 0) {
        if (p.stun <= 0) {
          const s2 = Math.sin(this.time_ * (p.chief === 2 ? 18 : 7) + p.seed);
          // 보스는 쿵쿵 4프레임 걷기 (킥라니는 킥보드라 2프레임 그대로)
          const BW: Record<number, string[]> = { 0: ['walkC', 'walkP', 'walkD', 'walkP'], 1: ['walkC', 'walkP', 'walkA', 'walkP'], 3: ['walkC', 'walkP', 'walkD', 'walkP'], 4: ['walkC', 'walkP', 'walkD', 'walkP'], 5: ['walkC', 'walkP', 'walkD', 'walkP'] };
          const fr = BW[p.chief] ? BW[p.chief][((Math.floor(this.time_ * 5 + p.seed) % 4) + 4) % 4] : s2 > 0 ? 'walkA' : 'walkB';
          p.img.setTexture(`${p.tk}_${p.pressing ? 'press' : fr}`);
        }
        const sc = P_SCALE * p.base;
        p.img.setScale(sc * p.facing, sc).setRotation(0).setDepth(p.y + 1);
        continue;
      }
      if (p.state === 'walk' && p.stun > 0) {
        p.img.setTexture(p.hitTex ?? `${p.tk}_hit`).setRotation(-p.facing * 0.12).setDepth(p.y);
        continue;
      }
      if (p.state === 'walk') {
        // 걸음 주기는 걷는 속도에 맞춘다 (빠른 승객일수록 빨리 걷는다)
        const ph = this.time_ * Math.abs(p.vx) * 0.01 + p.seed;
        const f = ((Math.floor(ph * 4) % 4) + 4) % 4;
        const tex = p.pressing ? 'press' : (['walkC', 'walkP', 'walkD', 'walkP'] as const)[f];
        p.img.setTexture(`${p.tk}_${tex}`);
        p.img.y = p.y - (p.pressing ? 0 : (f % 2 ? 7 : 0) * p.base);
        p.img.setRotation(p.pressing ? p.facing * 0.06 * Math.sin(this.time_ * 30) : 0);
        p.img.setDepth(p.y);
      } else if (p.state === 'fly' || p.state === 'splat') {
        p.img.setRotation(Phaser.Math.DegToRad(p.rot)).setDepth(1500 + p.y * 0.01);
        // 날아가는 초반엔 잔상을 남겨 속도감을 준다
        if (p.state === 'fly' && p.t < 0.32 && Math.floor(p.t * 28) !== Math.floor((p.t - dt) * 28)) {
          const gh = this.add.image(p.img.x, p.img.y, p.img.texture.key).setOrigin(p.img.originX, p.img.originY)
            .setScale(p.img.scaleX, p.img.scaleY).setRotation(p.img.rotation).setDepth(p.img.depth - 1).setTintFill(0xffffff).setAlpha(0.5);
          this.tweens.add({ targets: gh, alpha: 0, duration: 150, onComplete: () => gh.destroy() });
        }
        if (p.state === 'splat') p.img.setAlpha(Math.max(0, 1 - p.t * 1.2));
      }
    }
    // 보스 체력바
    // 발밑 그림자: 바닥에 붙어 있다는 느낌. 날아가면 작고 옅어진다
    const sh = this.shadows.clear();
    const drop = (x: number, y: number, w: number, a: number) => { sh.fillStyle(0x10131c, a).fillEllipse(x, y, w, w * 0.22); };
    for (const p of this.pax) {
      if (p.state === 'walk' || p.state === 'hit') drop(p.x, p.y + 2, 150 * p.base, 0.32);
      else if (p.state === 'fly' && p.gy !== undefined) {
        const up = Phaser.Math.Clamp((p.gy - p.y) / 700, 0, 1);
        if (p.y < p.gy + 40) drop(p.x, p.gy + 2, 150 * p.base * (1 - up * 0.6), 0.28 * (1 - up));
      }
    }
    if (this.whirlPhase === 'none') drop(this.hero.x, this.heroY + 8, 170 * persp(this.heroY), 0.38);
    this.bars.clear();
    for (const p of this.pax) {
      // 쫄몹: 맞아서 체력이 줄었을 때만 작은 막대
      if (p.chief < 0 && p.state === 'walk' && p.hp < p.maxHp) {
        const bw = 70, bx = p.x - bw / 2, by = p.y - p.img.displayHeight * p.img.originY - 14;
        this.bars.fillStyle(0x1d1a24, 0.9).fillRoundedRect(bx - 3, by - 3, bw + 6, 14, 5);
        this.bars.fillStyle(0xffb02e, 1).fillRoundedRect(bx, by, Math.max(3, (bw * p.hp) / p.maxHp), 8, 4);
        continue;
      }
      if (p.chief < 0 || p.state !== 'walk') continue;
      const bw = 150, bx = p.x - bw / 2, by = p.y - p.img.displayHeight * p.img.originY - 30;
      this.bars.fillStyle(0x1d1a24, 1).fillRoundedRect(bx - 4, by - 4, bw + 8, 22, 8);
      this.bars.fillStyle(0x4a1010, 1).fillRoundedRect(bx, by, bw, 14, 6);
      this.bars.fillStyle(p.stun > 0.12 ? 0xffffff : 0xff3b2f, 1).fillRoundedRect(bx, by, Math.max(4, (bw * p.hp) / p.maxHp), 14, 6);
    }
    // 창밖 불빛
    this.streaks.forEach((r) => { r.x -= 900 * dt; if (r.x < -80) { r.x = WIN.w + rand(0, 80); r.width = rand(30, 80); } });
    // 손잡이 흔들림
    this.straps.forEach((s, i) => s.setRotation(Math.sin(this.time_ * 2.6 + i * 0.4) * (this.phase === 'ride' ? 0.12 : 0.04)));
    // 문
    this.doors.forEach((d, i) => d.setX(i ? W - 30 + this.doorOpen * 56 : 30 - this.doorOpen * 56));
    this.doorLights.forEach((l) => l.setAlpha(this.doorOpen * 0.35));
    this.renderHero(raw);
  }

  renderHero(raw: number) {
    if (this.heroPoseT > 0) {
      this.heroPoseT -= raw;
      if (this.heroPoseT <= 0 && this.whirlPhase === 'none' && !(this.pressing && this.charge > 0)) this.setHero('idle');
    }
    this.heroLunge = Math.max(0, this.heroLunge - raw * 200);
    if (this.heroPose === 'idle' && this.whirlPhase === 'none' && !this.over) {
      const pose = this.squeezeRate > 0 && this.squeeze > 25 ? 'hurt' : Math.sin(this.time_ * 5.5) > 0 ? 'idle' : 'idleB';
      if (this.idleTex !== pose) { this.idleTex = pose; this.hero.setTexture(hk(pose)); }
    } else this.idleTex = '';
    if (!(this.pressing && this.charge > 0) && this.whirlPhase === 'none') {
      const breathe = this.heroPose === 'idle' ? Math.sin(this.time_ * 4) * 0.012 : 0;
      const ps = persp(this.heroY);
      this.heroSquash = Math.max(0, this.heroSquash - raw * 7);
      const sq = Math.sin(this.heroSquash * Math.PI) * 0.5 + this.heroSquash * 0.5; // 확 늘어났다가 살짝 넘쳐서 복귀
      this.hero.setScale(H_SCALE * ps * (1 - breathe + 0.14 * sq), H_SCALE * ps * (1 + breathe - 0.09 * sq));
      this.hero.y = lerp(this.hero.y, this.heroY + 6, 1 - Math.exp(-30 * raw));
      this.hero.setDepth(this.hero.y - 4);
      if (this.heroReturnT > 0) this.heroReturnT -= raw;
      this.hero.x = this.heroX + this.heroDir * this.heroLunge;
    }
  }

  finish(reason: 'arrived' | 'squeezed') {
    if (this.over) return;
    touchSeen(); // 플레이한 시간은 방치 보상에서 뺀다
    this.over = true;
    this.pressing = false; this.energy.stop();
    if (reason === 'squeezed') {
      this.cameras.main.shake(500, 0.015);
      this.hero.setTexture(hk('charge')).setTint(0xff8888);
    }
    if (reason === 'arrived') this.addGold(100);
    const cleared = reason === 'arrived' && this.routeMode && LINE.id !== 'l2';
    if (cleared) { this.addGold(this.killGold() * 300); const s = save as any; s.cleared = { ...(s.cleared ?? {}), [LINE.id + (this.mode === 'hard' ? '_hard' : '')]: true }; }
    lifeAdd('runs'); lifeMax('bestCombo', this.stats.maxCombo);
    save.gold += this.gold; persist(); // 경험치는 얻을 때마다 이미 반영됨
    const rec = this.mode === 'normal' ? addRecord(this.score, this.station) : undefined;
    const mb = this.mode === 'time' ? modeBest('time', this.kills) : this.mode === 'endless' ? modeBest('endless', this.rushKills) : this.mode === 'hard' ? modeBest('hard', this.station) : undefined;
    this.game.events.emit('finish', reason);
    this.time.delayedCall(1300, () => {
      this.scene.stop('ui');
      this.scene.start('result', { score: this.score, reason, station: stationAt(this.station).name, stats: this.stats, gold: this.gold, passed: this.station, rec, mode: this.mode, rush: this.rushKills, kills: this.kills, mb, line: cleared ? LINE.name : undefined });
    });
  }
}
