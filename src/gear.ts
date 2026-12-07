import { lifeAdd } from './achieve';
import { save, persist } from './meta';

// 장비: 무기(공격력 %), 방어구(압박 저항), 장신구(크리 확률 + 골드)
// 등급은 직급: 사원 → 대리 → 과장 → 차장 → 부장 → 임원 → 사장 → 회장 → 회장★1, ★2 … (끝없음)
// 상자에서는 부장까지만 나오고, 그 위는 같은 등급 3개를 합성해서만 올라간다.
export type Slot = 'w' | 'a' | 'c';
export type Item = { id: number; slot: Slot; kind: number; rar: number; lv: number; star?: number };

export const RAR = [
  { name: '사원', color: 0xb8bfcc, weight: 60 },
  { name: '대리', color: 0x5fd06a, weight: 27 },
  { name: '과장', color: 0x4aa3ff, weight: 9 },
  { name: '차장', color: 0xb86bff, weight: 3.5 },
  { name: '부장', color: 0xffb02e, weight: 0.5 },
  { name: '임원', color: 0xff4d4d, weight: 0 },
  { name: '사장', color: 0xff6ad5, weight: 0 },
  { name: '회장', color: 0xffe066, weight: 0 },
];
export const TOP = RAR.length - 1;
export const SLOT_NAME: Record<Slot, string> = { w: '무기', a: '방어구', c: '장신구' };
export const NAMES: Record<Slot, string[]> = {
  w: ['접이식 우산', '서류 가방', '강철 텀블러', '사원증 너클', '번개 키보드'],
  a: ['패딩 조끼', '정장 재킷', '등산복', '출근 우비', '황금 넥타이'],
  c: ['무선 이어폰', '스마트워치', '법인카드', '행운의 사원증', '황금 커피 쿠폰'],
};
// 단계: 직급 + 별. 단계가 하나 오를 때마다 능력치가 크게(무기 1.75배) 뛴다
export const tier = (it: Item) => it.rar + (it.star ?? 0);
export const MAX_LV = 15;
const lvMul = (lv: number) => 1 + lv * 0.08; // 강화 1당 기본치 +8%

export const atkPct = (it?: Item) => (it ? 0.1 * Math.pow(1.75, tier(it)) * lvMul(it.lv) : 0);
export const armorPct = (it?: Item) => (it ? Math.min(0.6, (0.05 + 0.035 * tier(it)) * lvMul(it.lv)) : 0);
export const critPct = (it?: Item) => (it ? Math.min(0.3, 0.02 * (1 + tier(it) * 0.6) * lvMul(it.lv)) : 0);
export const goldPct = (it?: Item) => (it ? 0.1 * Math.pow(1.5, tier(it)) * lvMul(it.lv) : 0);
export const rarName = (it: Item) => RAR[it.rar].name + (it.star ? `★${it.star}` : '');
export const rarColor = (it: Item) => RAR[it.rar].color;
export function statText(it: Item) {
  const p = (v: number) => (v >= 10 ? Math.round(v * 100).toLocaleString() : Math.round(v * 1000) / 10);
  if (it.slot === 'w') return `공격력 +${p(atkPct(it))}%`;
  if (it.slot === 'a') return `압박 -${p(armorPct(it))}%`;
  return `크리 +${p(critPct(it))}% · 골드 +${p(goldPct(it))}%`;
}
export const itemName = (it: Item) => `${NAMES[it.slot][it.kind]}${it.lv ? ` +${it.lv}` : ''}`;

export const BOX_COST = 300;
export const enhanceCost = (it: Item) => Math.round(60 * (1 + tier(it) * 0.8) * Math.pow(1.28, it.lv));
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
const better = (a: Item, b?: Item) => !b || tier(a) > tier(b) || (tier(a) === tier(b) && a.lv > b.lv);

function roll(): Item {
  const total = RAR.reduce((a, r) => a + r.weight, 0);
  let r = Math.random() * total, rar = 0;
  for (; rar < RAR.length - 1; rar++) { r -= RAR[rar].weight; if (r < 0) break; }
  const slot = (['w', 'a', 'c'] as Slot[])[Math.floor(Math.random() * 3)];
  const g = gs();
  return { id: g.next++, slot, kind: Math.min(4, rar), rar, lv: 0 };
}
export function openBox(free = false): Item | null {
  if (!free && save.gold < BOX_COST) return null;
  if (!free) save.gold -= BOX_COST;
  const it = roll();
  gs().items.push(it);
  if (better(it, equipped(it.slot))) gs().eq[it.slot] = it.id;
  persist();
  return it;
}
// 10개 한 번에 (가장 좋은 것을 돌려준다)
export function openBoxes(n: number): Item[] {
  if (save.gold < BOX_COST * n) return [];
  save.gold -= BOX_COST * n;
  const got: Item[] = [];
  for (let i = 0; i < n; i++) { const it = roll(); gs().items.push(it); got.push(it); if (better(it, equipped(it.slot))) gs().eq[it.slot] = it.id; }
  persist();
  return got.sort((a, b) => tier(b) - tier(a));
}
export function equip(it: Item) { gs().eq[it.slot] = it.id; persist(); }
export const sellPrice = (it: Item) => Math.round(BOX_COST * 0.2 * (1 + tier(it) * 1.5) * lvMul(it.lv));
export function sell(it: Item) {
  if (isEquipped(it)) return false;
  const g = gs();
  g.items = g.items.filter((x) => x.id !== it.id);
  save.gold += sellPrice(it);
  persist();
  return true;
}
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

// ── 합성: 같은 부위 · 같은 등급 3개 → 한 등급 위 1개 (강화 단계는 셋 중 가장 높은 것을 이어받음)
const same = (a: Item, b: Item) => a.slot === b.slot && a.rar === b.rar && (a.star ?? 0) === (b.star ?? 0);
export const mates = (it: Item) => items().filter((x) => same(x, it));
export function merge(it: Item): Item | null {
  const pool = mates(it).sort((a, b) => Number(isEquipped(b)) - Number(isEquipped(a)) || b.lv - a.lv);
  if (pool.length < 3) return null;
  const use = pool.slice(0, 3), wasEq = use.some(isEquipped);
  const g = gs();
  g.items = g.items.filter((x) => !use.includes(x));
  const up = it.rar < TOP ? { rar: it.rar + 1, star: 0 } : { rar: TOP, star: (it.star ?? 0) + 1 };
  const out: Item = { id: g.next++, slot: it.slot, kind: Math.min(4, up.rar), rar: up.rar, star: up.star || undefined, lv: Math.max(...use.map((x) => x.lv)) };
  g.items.push(out); lifeAdd('merges');
  if (wasEq || better(out, equipped(out.slot))) g.eq[out.slot] = out.id;
  persist();
  return out;
}
// 가능한 것 전부 (낮은 등급부터 반복)
export function mergeAll(): Item[] {
  const made: Item[] = [];
  for (let guard = 0; guard < 500; guard++) {
    const cand = [...items()].sort((a, b) => tier(a) - tier(b)).find((x) => mates(x).length >= 3);
    if (!cand) break;
    const o = merge(cand);
    if (!o) break;
    made.push(o);
  }
  return made;
}

// 게임에서 쓰는 합계
export const gearAtk = () => 1 + atkPct(equipped('w'));
export const gearArmor = () => 1 - Math.min(0.6, armorPct(equipped('a')));
export const gearCrit = () => critPct(equipped('c'));
export const gearGold = () => 1 + goldPct(equipped('c'));
