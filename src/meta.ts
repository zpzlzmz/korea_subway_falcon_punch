// 영구 성장: 골드는 죽어도 남고, 상점에서 능력치를 올린 뒤 다시 탄다
export type UpKey = 'power' | 'crit' | 'critDmg' | 'bigCrit' | 'splash' | 'greed' | 'grit';
// 능력치 공식: 한 곳에서 관리 (밸런스는 여기만 고치면 된다). 10레벨을 다 올려도 '조금 더 세다' 수준
export const STAT = {
  powerDmg: (l: number) => (l <= 30 ? 1 + l * 0.06 : 2.8 * Math.pow(1.035, l - 30)), // 30레벨까지 +6%씩, 그 뒤로는 끝없이 3.5%씩 곱으로
  knock: (l: number) => 1 + Math.min(10, l) * 0.03, // 날리는 힘 최대 +30%
  crit: (l: number) => 0.03 + l * 0.025, // 크리티컬 확률 최대 28%
  critDmg: (l: number) => 2 + l * 0.1, // 크리티컬 배율 2배 → 최대 4배
  bigCrit: (l: number) => l * 0.01, // 크리티컬 중 빅 크리티컬(배율 x3) 확률 최대 20%
  splash: (l: number) => (l ? 50 + l * 12 : 0), // 반경 최대 170px
  greed: (l: number) => 1 + l * 0.1, // 골드 최대 +100%
  grit: (l: number) => 1 - l * 0.03, // 압박 최대 -30%
};
const pct = (v: number) => Math.round(v * 100);
// 큰 숫자는 한국식: 만 · 억 · 조 · 경 · 해
export function kfmt(n: number): string {
  n = Math.floor(n);
  if (n < 1e4) return n.toLocaleString();
  const U: [number, string][] = [[1e20, '해'], [1e16, '경'], [1e12, '조'], [1e8, '억'], [1e4, '만']];
  for (const [v, u] of U) if (n >= v) { const x = n / v; return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.floor(x).toLocaleString()).replace(/\.?0+$/, '') + u; }
  return String(n);
}
export const UPS: Record<UpKey, { name: string; icon: string; color: number; max: number; base: number; grow?: number; desc: (l: number) => string }> = {
  power: { name: '공격력', icon: 'spark_01', color: 0xff5a3c, max: Infinity, base: 30, grow: 1.17, desc: (l) => `공격력 ${kfmt(10 * STAT.powerDmg(l))} (+${kfmt(pct(STAT.powerDmg(l) - 1))}%)` },
  crit: { name: '크리티컬', icon: 'star_07', color: 0xffd23a, max: 10, base: 40, desc: (l) => `크리티컬 확률 ${(STAT.crit(l) * 100).toFixed(1).replace('.0', '')}%` },
  critDmg: { name: '크리 데미지', icon: 'star_04', color: 0xff3b2f, max: Infinity, base: 50, grow: 1.2, desc: (l) => `크리티컬 피해 ${STAT.critDmg(l).toFixed(1)}배` },
  bigCrit: { name: '빅 크리', icon: 'star_08', color: 0xff6ad5, max: 20, base: 120, grow: 1.35, desc: (l) => `크리 중 ${pct(STAT.bigCrit(l))}%는 3배 더` },
  splash: { name: '스플래시', icon: 'circle_02', color: 0xff9a3c, max: 10, base: 50, desc: (l) => `주변 ${STAT.splash(l)}px 같이 날림` },
  greed: { name: '골드 획득', icon: 'flare_01', color: 0xf5c542, max: 10, base: 35, desc: (l) => `골드 +${pct(STAT.greed(l) - 1)}%` },
  grit: { name: '맷집', icon: 'magic_02', color: 0x7be36a, max: 10, base: 35, desc: (l) => `압박이 ${pct(1 - STAT.grit(l))}% 덜 찬다` },
};
export const UP_KEYS = Object.keys(UPS) as UpKey[];
export const cost = (k: UpKey, l: number) => Math.round(UPS[k].base * Math.pow(UPS[k].grow ?? 1.5, l));

export type Rec = { score: number; passed: number; t: number };
type Save = { gold: number; up: Record<UpKey, number>; records: Rec[]; chars: string[]; sel: string };
const KEY = 'subway-punch-save-v1';
const blank = (): Save => ({ gold: 0, up: { power: 0, crit: 0, critDmg: 0, bigCrit: 0, splash: 0, greed: 0, grit: 0 }, records: [], chars: ['h'], sel: 'h' });

function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s.gold === 'number') return { ...s, gold: s.gold, up: { ...blank().up, ...s.up }, records: Array.isArray(s.records) ? s.records : [], chars: Array.isArray(s.chars) ? s.chars : ['h'], sel: typeof s.sel === 'string' ? s.sel : 'h' }; // 장비·펫·레벨 등 다른 저장값도 그대로 유지
  } catch { /* 저장소를 못 쓰는 환경: 이번 세션만 유지 */ }
  return blank();
}

export const save: Save = load();
export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 무시 */ }
}
export function buy(k: UpKey) {
  const l = save.up[k];
  if (l >= UPS[k].max) return false;
  const c = cost(k, l);
  if (save.gold < c) return false;
  save.gold -= c; save.up[k] = l + 1; persist();
  return true;
}
export const lvl = (k: UpKey) => save.up[k];

// 내 기록 TOP 10 (점수순). 온라인 랭킹은 서버가 생기면 여기서 같이 보낸다
export function addRecord(score: number, passed: number) {
  const prevBest = save.records[0]?.score ?? 0;
  save.records.push({ score, passed, t: Date.now() });
  save.records.sort((a, b) => b.score - a.score);
  save.records = save.records.slice(0, 10);
  persist();
  return { newBest: score > prevBest, rank: save.records.findIndex((r) => r.score === score) + 1 };
}
export const bestPassed = () => save.records.reduce((m, r) => Math.max(m, r.passed), 0);

// 캐릭터: 골드로 해금. 특기는 작게 (업그레이드보다 약하게)
export type Perk = { crit?: number; special?: number; boss?: number; shock?: number };
export const CHARS: { id: string; name: string; cost: number; perkText: string; perk: Perk }[] = [
  { id: 'h', name: '신입 사원', cost: 0, perkText: '특기 없음 · 균형형', perk: {} },
  { id: 'c1', name: '칼퇴 김대리', cost: 1200, perkText: '크리티컬 확률 +8%', perk: { crit: 0.08 } },
  { id: 'c2', name: '야근 개발자', cost: 2000, perkText: '필살 게이지 +35%', perk: { special: 0.35 } },
  { id: 'c3', name: '근육 과장', cost: 3000, perkText: '보스 피해 +25%, 충격파 +15%', perk: { boss: 0.25, shock: 0.15 } },
];
export const curChar = () => CHARS.find((c) => c.id === save.sel) ?? CHARS[0];
export const hk = (pose: string) => `${curChar().id}${curCostume()?.id ?? ''}_${pose}`;
export function buyChar(id: string) {
  const c = CHARS.find((x) => x.id === id);
  if (!c || save.chars.includes(id) || save.gold < c.cost) return false;
  save.gold -= c.cost; save.chars.push(id); save.sel = id; persist();
  return true;
}
export function selectChar(id: string) { if (save.chars.includes(id)) { save.sel = id; persist(); } }

// 경험치와 레벨: 영구. 레벨당 공격력 +2%, 골드 +1%
export const xpNeed = (lv: number) => Math.round(25 * Math.pow(1.18, lv - 1));
export function xpState() { const s = save as any; if (!s.lv) { s.lv = 1; s.xp = 0; } return s as { lv: number; xp: number }; }
export const lvAtk = () => 1 + (xpState().lv - 1) * 0.02;
export const lvGold = () => 1 + (xpState().lv - 1) * 0.01;
// 경험치를 더하고, 오른 레벨 수를 돌려준다
export function addXp(n: number) {
  const st = xpState();
  st.xp += n;
  let ups = 0;
  while (st.xp >= xpNeed(st.lv)) { st.xp -= xpNeed(st.lv); st.lv++; ups++; }
  return ups;
}

// 펫: 주인공을 따라다니며 알아서 때린다. 한 마리만 데려갈 수 있다
export const PETS: { id: string; name: string; cost: number; every: number; pct: number; aoe: number; fly: boolean; text: string }[] = [
  { id: 'pet0', name: '넥타이 비둘기', cost: 1500, every: 1.2, pct: 0.3, aoe: 0, fly: true, text: '1.2초마다 공격력 30% 쪼기' },
  { id: 'pet1', name: '복싱 고양이', cost: 2500, every: 0.8, pct: 0.4, aoe: 0, fly: false, text: '0.8초마다 공격력 40% 냥펀치' },
  { id: 'pet2', name: '분노 로봇청소기', cost: 4000, every: 1.6, pct: 0.5, aoe: 150, fly: false, text: '1.6초마다 주변 전체 공격력 50%' },
];
function ps() { const s = save as any; if (!s.pets) { s.pets = []; s.pet = ''; } return s as { pets: string[]; pet: string }; }
export const curPet = () => PETS.find((p) => p.id === ps().pet);
export const ownsPet = (id: string) => ps().pets.includes(id);
export function petTap(id: string): 'sel' | 'off' | 'buy' | 'gold' {
  const st = ps(), p = PETS.find((x) => x.id === id)!;
  if (st.pets.includes(id)) { st.pet = st.pet === id ? '' : id; persist(); return st.pet ? 'sel' : 'off'; }
  if (save.gold < p.cost) return 'gold';
  save.gold -= p.cost; st.pets.push(id); st.pet = id; persist();
  return 'buy';
}

// 코스튬: 지금은 신입 사원 전용. 겉모습 + 작은 보너스
export const COSTUMES: { id: string; char: string; name: string; cost: number; text: string; special?: number; gold?: number }[] = [
  { id: 'k1', char: 'h', name: '추리닝 출근', cost: 1000, text: '필살 게이지 +10%', special: 0.1 },
  { id: 'k2', char: 'h', name: '불금 하와이안', cost: 2000, text: '골드 +10%', gold: 0.1 },
];
function cs() { const s = save as any; if (!s.cos) { s.cos = []; s.cosSel = {}; } return s as { cos: string[]; cosSel: Record<string, string> }; }
export const curCostume = () => COSTUMES.find((c) => c.id === cs().cosSel[curChar().id] && c.char === curChar().id);
export const ownsCostume = (id: string) => cs().cos.includes(id);
export const wearing = (id: string) => Object.values(cs().cosSel).includes(id);
export function costumeTap(id: string): 'on' | 'off' | 'buy' | 'gold' {
  const st = cs(), c = COSTUMES.find((x) => x.id === id)!;
  if (st.cos.includes(id)) { st.cosSel[c.char] = st.cosSel[c.char] === id ? '' : id; persist(); return st.cosSel[c.char] ? 'on' : 'off'; }
  if (save.gold < c.cost) return 'gold';
  save.gold -= c.cost; st.cos.push(id); st.cosSel[c.char] = id; persist();
  return 'buy';
}

// 특별 던전: 하루 3번씩
export type Mode = 'normal' | 'gold' | 'boss' | 'time' | 'endless' | 'hard';
// 모드별 최고 기록 (타임어택: 처치 수, 무한 보스: 보스 수, 야근: 역 수)
export function modeBest(m: 'time' | 'endless' | 'hard', v?: number): { best: number; isNew: boolean } {
  const s = save as any; s.modeBest = s.modeBest ?? {};
  const old = s.modeBest[m] ?? 0;
  if (v !== undefined && v > old) { s.modeBest[m] = v; persist(); return { best: v, isNew: true }; }
  return { best: old, isNew: false };
}
export const HARD_UNLOCK = 10;
export const DUN_PER_DAY = 3;
function ds() {
  const s = save as any, today = new Date().toDateString();
  if (!s.dun || s.dun.date !== today) s.dun = { date: today, gold: 0, boss: 0, endless: 0 };
  s.dun.endless = s.dun.endless ?? 0;
  return s.dun as { date: string; gold: number; boss: number; endless: number };
}
export const dunLeft = (m: 'gold' | 'boss' | 'endless') => DUN_PER_DAY - ds()[m];
export function useDun(m: 'gold' | 'boss' | 'endless') { if (dunLeft(m) <= 0) return false; ds()[m]++; persist(); return true; }

// ── 방치 보상: 게임을 꺼 둔 동안에도 골드가 쌓인다 (최대 8시간)
export const OFFLINE_CAP_MIN = 480;
export const offlineRate = () => 3 * (1 + bestPassed() * 0.15) * Math.pow(1.06, bestPassed()) * lvGold(); // 분당 골드
export function offlinePending(): { min: number; gold: number } {
  const s = save as any;
  if (!s.seen) { s.seen = Date.now(); persist(); return { min: 0, gold: 0 }; }
  const min = Math.min(OFFLINE_CAP_MIN, Math.floor((Date.now() - s.seen) / 60000));
  return { min, gold: Math.floor(min * offlineRate()) };
}
export function claimOffline(mul = 1) {
  const p = offlinePending();
  save.gold += p.gold * mul;
  (save as any).seen = Date.now();
  persist();
  return p.gold * mul;
}
export function touchSeen() { (save as any).seen = Date.now(); persist(); }

// ── 일일 미션 + 출석 (날짜가 바뀌면 초기화)
export type Daily = { day: string; kills: number; stations: number; whirls: number; claimed: boolean[]; attendN: number; attendDay: string };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function daily(): Daily {
  const s = save as any;
  const t = today();
  if (!s.daily) s.daily = { day: t, kills: 0, stations: 0, whirls: 0, claimed: [false, false, false], attendN: 0, attendDay: '' };
  if (s.daily.day !== t) Object.assign(s.daily, { day: t, kills: 0, stations: 0, whirls: 0, claimed: [false, false, false] });
  return s.daily;
}
export const MISSIONS: { key: 'kills' | 'stations' | 'whirls'; text: (n: number) => string; need: number; box: number }[] = [
  { key: 'kills', text: (n) => `승객 ${n}명 날리기`, need: 150, box: 0 },
  { key: 'stations', text: (n) => `역 ${n}개 통과하기 (누적)`, need: 8, box: 1 },
  { key: 'whirls', text: (n) => `회오리 펀치 ${n}번 쓰기`, need: 5, box: 2 },
];
export const missionGold = () => Math.round(400 * (1 + bestPassed() * 0.2) * Math.pow(1.05, bestPassed()));
export function track(key: 'kills' | 'stations' | 'whirls', n = 1) { daily()[key] += n; }
export const ATTEND = [
  { gold: 1, box: 0 }, { gold: 0, box: 1 }, { gold: 2, box: 0 }, { gold: 0, box: 2 }, { gold: 3, box: 0 }, { gold: 0, box: 3 }, { gold: 5, box: 5 },
];
export const canAttend = () => daily().attendDay !== today();
export function attend() {
  const d = daily();
  if (d.attendDay === today()) return null;
  const r = ATTEND[d.attendN % 7];
  d.attendN++; d.attendDay = today();
  save.gold += r.gold * missionGold();
  persist();
  return r;
}
export const missionsReady = () => { const d = daily(); return canAttend() || MISSIONS.some((m, i) => !d.claimed[i] && d[m.key] >= m.need); };
