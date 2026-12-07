import { save, persist } from './meta';

// 장비: 무기(공격력 %), 방어구(압박 저항), 장신구(크리 확률 + 골드)
// 상자에서 등급이 랜덤으로 나오고, 골드로 강화(+15까지, +5부터 실패 확률)
export type Slot = 'w' | 'a' | 'c';
export type Item = { id: number; slot: Slot; kind: number; rar: number; lv: number };

export const RAR = [
  { name: '일반', color: 0xb8bfcc, weight: 60 },
  { name: '고급', color: 0x5fd06a, weight: 27 },
  { name: '희귀', color: 0x4aa3ff, weight: 9 },
  { name: '영웅', color: 0xb86bff, weight: 3.5 },
  { name: '전설', color: 0xffb02e, weight: 0.5 },
];
export const SLOT_NAME: Record<Slot, string> = { w: '무기', a: '방어구', c: '장신구' };
// 이름은 등급 = 종류 (등급이 높을수록 더 좋은 물건)
export const NAMES: Record<Slot, string[]> = {
  w: ['접이식 우산', '서류 가방', '강철 텀블러', '사원증 너클', '번개 키보드'],
  a: ['패딩 조끼', '정장 재킷', '등산복', '출근 우비', '황금 넥타이'],
  c: ['무선 이어폰', '스마트워치', '법인카드', '행운의 사원증', '황금 커피 쿠폰'],
};
const BASE = {
  w: [0.1, 0.2, 0.35, 0.55, 0.85], // 공격력 +%
  a: [0.05, 0.08, 0.12, 0.16, 0.22], // 압박 -%
  cc: [0.02, 0.03, 0.05, 0.07, 0.1], // 크리 +%p
  cg: [0.1, 0.2, 0.35, 0.55, 0.8], // 골드 +%
};
export const MAX_LV = 15;
const lvMul = (lv: number) => 1 + lv * 0.08; // 강화 1당 기본치 +8%

export const atkPct = (it?: Item) => (it ? BASE.w[it.rar] * lvMul(it.lv) : 0);
export const armorPct = (it?: Item) => (it ? BASE.a[it.rar] * lvMul(it.lv) : 0);
export const critPct = (it?: Item) => (it ? BASE.cc[it.rar] * lvMul(it.lv) : 0);
export const goldPct = (it?: Item) => (it ? BASE.cg[it.rar] * lvMul(it.lv) : 0);
export function statText(it: Item) {
  const p = (v: number) => Math.round(v * 1000) / 10;
  if (it.slot === 'w') return `공격력 +${p(atkPct(it))}%`;
  if (it.slot === 'a') return `압박 -${p(armorPct(it))}%`;
  return `크리 +${p(critPct(it))}% · 골드 +${p(goldPct(it))}%`;
}
export const itemName = (it: Item) => `${NAMES[it.slot][it.kind]}${it.lv ? ` +${it.lv}` : ''}`;

export const BOX_COST = 300;
export const enhanceCost = (it: Item) => Math.round(60 * (1 + it.rar * 0.8) * Math.pow(1.28, it.lv));
export const enhanceRate = (lv: number) => (lv < 5 ? 1 : Math.max(0.3, 1 - (lv - 4) * 0.1));

type GearSave = { items: Item[]; eq: Partial<Record<Slot, number>>; next: number };
function gs(): GearSave {
  const s = save as any;
  if (!s.gear) s.gear = { items: [], eq: {}, next: 1 };
  return s.gear;
}
export const items = () => gs().items;
export const equipped = (slot: Slot) => gs().items.find((i) => i.id === gs().eq[slot]);
export const isEquipped = (it: Item) => gs().eq[it.slot] === it.id;

export function openBox(free = false): Item | null {
  if (!free && save.gold < BOX_COST) return null;
  if (!free) save.gold -= BOX_COST;
  const total = RAR.reduce((a, r) => a + r.weight, 0);
  let roll = Math.random() * total, rar = 0;
  for (; rar < RAR.length - 1; rar++) { roll -= RAR[rar].weight; if (roll < 0) break; }
  const slot = (['w', 'a', 'c'] as Slot[])[Math.floor(Math.random() * 3)];
  const g = gs();
  const it: Item = { id: g.next++, slot, kind: rar, rar, lv: 0 };
  g.items.push(it);
  // 빈 칸이거나 더 좋은 등급이면 바로 장착
  const cur = equipped(slot);
  if (!cur || cur.rar < rar) g.eq[slot] = it.id;
  persist();
  return it;
}
export function equip(it: Item) { gs().eq[it.slot] = it.id; persist(); }
export const sellPrice = (it: Item) => Math.round(BOX_COST * 0.2 * (1 + it.rar * 1.5) * lvMul(it.lv));
export function sell(it: Item) {
  if (isEquipped(it)) return false;
  const g = gs();
  g.items = g.items.filter((x) => x.id !== it.id);
  save.gold += sellPrice(it);
  persist();
  return true;
}
// 결과: 'ok' 성공, 'fail' 실패(골드만 소모, 레벨은 유지), 'gold' 돈 부족, 'max'
export function enhance(it: Item): 'ok' | 'fail' | 'gold' | 'max' {
  if (it.lv >= MAX_LV) return 'max';
  const c = enhanceCost(it);
  if (save.gold < c) return 'gold';
  save.gold -= c;
  const ok = Math.random() < enhanceRate(it.lv);
  if (ok) it.lv++;
  persist();
  return ok ? 'ok' : 'fail';
}
// 게임에서 쓰는 합계
export const gearAtk = () => 1 + atkPct(equipped('w'));
export const gearArmor = () => 1 - Math.min(0.6, armorPct(equipped('a')));
export const gearCrit = () => critPct(equipped('c'));
export const gearGold = () => 1 + goldPct(equipped('c'));
