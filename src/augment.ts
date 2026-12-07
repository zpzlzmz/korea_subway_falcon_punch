import Phaser from 'phaser';
import { baseCam } from './res';
import { W, H } from './bg';
import { DISPLAY } from './game';
import { sfx } from './sfx';

const BODY = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';

// 증강 계열 8개. 카드 1장 = 그 계열 1레벨. 3레벨이 되면 초진화
export type Fam = 'fist' | 'wave' | 'whirl' | 'guard' | 'crit' | 'gold' | 'rage' | 'shield';
// 즉시 카드: 레벨 없이 바로 효과. 여러 번 뽑을 수 있다
export type Inst = 'coffee' | 'energy' | 'bonus' | 'protein';
export type Card = Fam | Inst;
export const FAMS: Record<Fam, { name: string; color: number; icon: string; lv: [string, string]; evo: string; evoDesc: string }> = {
  fist: { name: '강철 주먹', color: 0xff6b2c, icon: 'star_06', lv: ['펀치 한 방에 옆 사람 1명도 같이 날아감', '옆 사람 2명까지, 보스 피해 2배'], evo: '천둥 주먹', evoDesc: '펀치마다 작은 충격파가 터진다' },
  wave: { name: '충격파', color: 0xffd23a, icon: 'circle_05', lv: ['꾹 눌렀다 떼기 범위 +25%', '범위 +50%, 모으는 속도 1.5배'], evo: '지진', evoDesc: '앞뒤 상관없이 객실 전체를 흔든다' },
  whirl: { name: '회오리', color: 0x5fd0ff, icon: 'twirl_02', lv: ['필살 게이지 1.5배 빨리 참', '게이지 2배, 회오리 시간 +0.6초'], evo: '태풍', evoDesc: '회오리가 끝나면 게이지 절반이 바로 참' },
  guard: { name: '철벽 출근', color: 0x7be36a, icon: 'magic_02', lv: ['압박이 25% 덜 참', '압박 40% 덜 참, 회복 1.5배'], evo: '반사 신경', evoDesc: '가까이 붙은 승객을 저절로 친다' },
  crit: { name: '급소 공략', color: 0xff3b6b, icon: 'star_06', lv: ['치명타 확률 +10%', '치명타 확률 +20%'], evo: '연쇄 급소', evoDesc: '치명타가 터지면 주변 승객도 절반 피해' },
  gold: { name: '월급날', color: 0xffc23a, icon: 'circle_02', lv: ['골드 +30%', '골드 +70%'], evo: '성과급 시즌', evoDesc: '승객을 쓰러뜨리면 10% 확률로 골드 10배' },
  rage: { name: '야근 분노', color: 0xd94bff, icon: 'flare_01', lv: ['공격력 +15%', '공격력 +30%'], evo: '폭주', evoDesc: '압박이 절반을 넘으면 공격력 2배' },
  shield: { name: '백팩 방패', color: 0x8fb4ff, icon: 'light_02', lv: ['끼여서 질 때 1번 버팀', '1번 더 버팀 (총 2번)'], evo: '역습', evoDesc: '1번 더 버티고, 버틸 때 회오리 발동' },
};
export const INSTS: Record<Inst, { name: string; color: number; icon: string; desc: string }> = {
  coffee: { name: '아이스 아메리카노', color: 0x9a6b4a, icon: 'circle_05', desc: '압박 게이지 즉시 -50' },
  energy: { name: '에너지 드링크', color: 0x3ad1ff, icon: 'magic_02', desc: '필살 게이지 가득' },
  bonus: { name: '깜짝 보너스', color: 0xffd23a, icon: 'star_06', desc: '지금 역 기준 골드 크게 받기' },
  protein: { name: '단백질 쉐이크', color: 0xf2f2f2, icon: 'flare_01', desc: '이번 판 공격력 +10% (중복 가능)' },
};
export const isInst = (c: Card): c is Inst => c in INSTS;
export type Levels = Record<Fam, number>;
export const emptyLevels = (): Levels => ({ fist: 0, wave: 0, whirl: 0, guard: 0, crit: 0, gold: 0, rage: 0, shield: 0 });

// 아직 초진화 안 한 계열 중 3개를 무작위로. 30% 확률로 1장은 즉시 카드 (계열이 모자라도 채움)
export function rollCards(lv: Levels): Card[] {
  const open: Card[] = (Object.keys(FAMS) as Fam[]).filter((f) => lv[f] < 3);
  Phaser.Utils.Array.Shuffle(open);
  const out = open.slice(0, 3);
  const inst = Phaser.Utils.Array.Shuffle(Object.keys(INSTS) as Inst[]);
  if (out.length === 3 && Math.random() < 0.3) out[2] = inst[0];
  while (out.length < 3) out.push(inst[out.length]);
  return out;
}

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

export class Augment extends Phaser.Scene {
  constructor() { super('aug'); }

  create(d: { levels: Levels; station: string; onPick: (f: Card) => void }) {
    baseCam(this);
    const cards = rollCards(d.levels);
    if (!cards.length) { this.scene.stop(); d.onPick('fist'); return; }
    let picked = false;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d1a, 0).setInteractive();
    this.tweens.add({ targets: dim, fillAlpha: 0.82, duration: 200 });
    const head = this.add.text(W / 2, 330, '증강 선택', { fontFamily: DISPLAY, fontSize: '72px', color: '#ffffff', stroke: '#1d1a24', strokeThickness: 12 }).setOrigin(0.5).setScale(0);
    const sub = this.add.text(W / 2, 404, `${d.station}역 출발 · 같은 계열 3장이면 초진화`, { fontFamily: BODY, fontSize: '26px', fontStyle: '700', color: '#cfd5df' }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: head, scale: 1, duration: 260, ease: 'Back.out' });
    this.tweens.add({ targets: sub, alpha: 1, delay: 150, duration: 200 });
    sfx.chime(false);

    const cw = 620, ch = 230, gap = 34;
    const top = Math.max(470, H / 2 - (ch * 3 + gap * 2) / 2 + 60);
    const objs: Phaser.GameObjects.Container[] = [];
    cards.forEach((f, i) => {
      const inst = isInst(f);
      const F = inst ? { ...INSTS[f], name: INSTS[f].name, evo: '', evoDesc: '', lv: [INSTS[f].desc, INSTS[f].desc] } : FAMS[f];
      const now = inst ? 0 : d.levels[f], next = now + 1, evo = !inst && next === 3;
      const y = top + i * (ch + gap) + ch / 2;
      const c = this.add.container(W / 2, y);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.4).fillRoundedRect(-cw / 2 + 8, -ch / 2 + 10, cw, ch, 26);
      g.fillStyle(evo ? 0x2a2210 : 0x1c2030, 1).fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 26);
      g.lineStyle(evo ? 8 : 5, evo ? 0xffd23a : F.color, 1).strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, 26);
      g.fillStyle(F.color, 1).fillRoundedRect(-cw / 2, -ch / 2, 16, ch, { tl: 26, bl: 26, tr: 0, br: 0 });
      c.add(g);
      // 아이콘: 어두운 원 + 계열 색 빛
      const ix = -cw / 2 + 110;
      c.add(this.add.circle(ix, 0, 74, 0x0b0d1a).setStrokeStyle(4, F.color));
      const glow = this.add.image(ix, 0, 'fx_' + F.icon).setTint(F.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.62);
      const core = this.add.image(ix, 0, 'fx_' + F.icon).setTint(0xffffff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.34).setAlpha(0.8);
      c.add([glow, core]);
      this.tweens.add({ targets: [glow, core], angle: 360, duration: 6000, repeat: -1 });
      this.tweens.add({ targets: glow, scale: 0.7, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
      // 글
      const tx = -cw / 2 + 210;
      c.add(this.add.text(tx, -ch / 2 + 30, evo ? F.evo : F.name, { fontFamily: DISPLAY, fontSize: '50px', color: evo ? '#ffd23a' : '#ffffff' }));
      c.add(this.add.text(tx, -ch / 2 + 98, evo ? F.evoDesc : F.lv[Math.min(1, now)], { fontFamily: BODY, fontSize: '27px', fontStyle: '700', color: '#dfe3ea', wordWrap: { width: cw - 240, useAdvancedWrap: true }, lineSpacing: 4 }));
      // 레벨 칸 3개
      for (let k = 0; k < (inst ? 0 : 3); k++) {
        const filled = k < now, isNew = k === now;
        const px = tx + k * 46, py = ch / 2 - 34;
        const r = this.add.rectangle(px + 18, py, 36, 16, filled ? F.color : isNew ? 0xffffff : 0x3a3f50).setStrokeStyle(2, 0x0b0d1a);
        c.add(r);
        if (isNew) this.tweens.add({ targets: r, alpha: 0.3, yoyo: true, repeat: -1, duration: 380 });
      }
      c.add(this.add.text(tx + (inst ? 0 : 150), ch / 2 - 34, evo ? '초진화!' : inst ? '즉시 효과' : `Lv ${next}`, { fontFamily: DISPLAY, fontSize: '28px', color: evo ? '#ffd23a' : hex(F.color) }).setOrigin(0, 0.5));
      if (evo) {
        const shine = this.add.image(cw / 2 - 40, -ch / 2 + 30, 'fx_star_06').setTint(0xffd23a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.35);
        c.add(shine);
        this.tweens.add({ targets: shine, angle: 360, scale: 0.5, yoyo: true, repeat: -1, duration: 900 });
      }
      c.setSize(cw, ch).setInteractive({ useHandCursor: true });
      c.x = W + cw; c.setAngle(6);
      this.tweens.add({ targets: c, x: W / 2, angle: 0, delay: 220 + i * 110, duration: 380, ease: 'Back.out' });
      c.on('pointerdown', () => c.setScale(0.96));
      c.on('pointerout', () => c.setScale(1));
      c.on('pointerup', () => choose(i));
      objs.push(c);
    });

    const choose = (i: number) => {
      if (picked || i >= cards.length) return;
      picked = true;
      const f = cards[i], F = isInst(f) ? INSTS[f] : FAMS[f], c = objs[i];
      sfx.punch(1.2);
      objs.forEach((o, k) => { if (k !== i) this.tweens.add({ targets: o, alpha: 0, x: o.x + (k < i ? -80 : 80), duration: 200 }); });
      this.tweens.add({ targets: c, y: H / 2, scale: 1.08, duration: 260, ease: 'Back.out' });
      [head, sub].forEach((o) => this.tweens.add({ targets: o, alpha: 0, duration: 200 }));
      this.time.delayedCall(260, () => {
        const burst = this.add.image(W / 2, H / 2, 'fx_flare_01').setTint(F.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3);
        const ring = this.add.image(W / 2, H / 2, 'fx_circle_05').setTint(0xffffff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2);
        this.tweens.add({ targets: burst, scale: 4, alpha: 0, angle: 90, duration: 520, ease: 'Cubic.out' });
        this.tweens.add({ targets: ring, scale: 4.5, alpha: 0, duration: 460, ease: 'Cubic.out' });
        this.cameras.main.flash(120, 255, 255, 255);
        sfx.boom(); sfx.reward();
      });
      this.time.delayedCall(640, () => {
        this.tweens.add({ targets: [c, dim], alpha: 0, duration: 180, onComplete: () => { this.scene.stop(); d.onPick(f); } });
      });
    };
    this.input.keyboard?.on('keydown-ONE', () => choose(0));
    this.input.keyboard?.on('keydown-TWO', () => choose(1));
    this.input.keyboard?.on('keydown-THREE', () => choose(2));
  }
}
