export type Station = { name: string; boss?: boolean; chief?: number; lap: number; n: number; crowd: number };
// 2호선 순환: 끝이 없다. 바퀴를 돌수록 승객이 빨라지고 많아지며 보스가 단단해진다
// b: 보스역, k: 킥라니 출몰역
type Stop = [string, ('b' | 'k')?];
const L2: Stop[] = [
  ['신림'], ['봉천'], ['서울대입구', 'k'], ['사당', 'b'], ['방배'], ['서초', 'k'], ['교대'], ['강남', 'b'],
  ['역삼'], ['선릉', 'k'], ['삼성'], ['잠실', 'b'], ['건대입구'], ['성수', 'k'], ['왕십리', 'b'],
  ['을지로입구'], ['시청', 'k'], ['신촌'], ['홍대입구', 'b'], ['합정'], ['영등포구청', 'k'], ['신도림', 'b'], ['구로디지털단지'],
];
const L9: Stop[] = [
  ['개화'], ['김포공항'], ['마곡나루'], ['가양', 'k'], ['염창'], ['당산'], ['여의도', 'b'], ['노량진'], ['동작', 'k'],
  ['고속터미널', 'b'], ['신논현'], ['선정릉', 'k'], ['봉은사'], ['종합운동장', 'b'], ['석촌', 'k'], ['올림픽공원', 'b'], ['중앙보훈병원'],
];
const L1: Stop[] = [
  ['수원'], ['금정', 'k'], ['안양'], ['구로', 'b'], ['신도림'], ['영등포', 'k'], ['노량진'], ['용산', 'b'], ['서울역'],
  ['시청', 'k'], ['종각'], ['종로3가'], ['동대문', 'b'], ['청량리'], ['회기', 'k'], ['창동'], ['의정부', 'b'], ['소요산'],
];
const SB: Stop[] = [
  ['광교'], ['광교중앙'], ['수지구청', 'k'], ['동천'], ['미금'], ['정자', 'b'], ['판교'], ['청계산입구', 'k'],
  ['양재시민의숲'], ['양재', 'b'], ['강남'], ['신논현', 'k'], ['논현'], ['신사', 'b'],
];
const L3: Stop[] = [
  ['대화'], ['주엽'], ['백석', 'k'], ['삼송'], ['구파발'], ['불광', 'b'], ['녹번'], ['홍제', 'k'], ['무악재'], ['독립문'], ['경복궁'], ['안국', 'b'],
  ['종로3가'], ['충무로', 'k'], ['약수'], ['옥수'], ['압구정', 'b'], ['신사'], ['고속터미널', 'k'], ['교대'], ['양재', 'b'], ['수서'], ['오금', 'b'],
];
const L4: Stop[] = [
  ['당고개'], ['노원', 'k'], ['창동'], ['수유', 'b'], ['미아사거리'], ['성신여대입구', 'k'], ['한성대입구'], ['혜화'], ['동대문역사문화공원', 'b'], ['명동'],
  ['서울역', 'k'], ['숙대입구'], ['삼각지', 'b'], ['이촌'], ['동작', 'k'], ['사당', 'b'], ['과천'], ['인덕원', 'k'], ['금정', 'b'], ['오이도'],
];
const L5: Stop[] = [
  ['방화'], ['김포공항', 'k'], ['화곡'], ['까치산', 'b'], ['목동'], ['영등포구청', 'k'], ['여의도', 'b'], ['마포'], ['공덕', 'k'], ['광화문', 'b'],
  ['종로3가'], ['동대문역사문화공원', 'k'], ['왕십리', 'b'], ['군자'], ['천호', 'k'], ['강동', 'b'], ['올림픽공원'], ['마천', 'b'],
];
const L7: Stop[] = [
  ['장암'], ['도봉산', 'b'], ['노원', 'k'], ['태릉입구', 'b'], ['상봉'], ['군자', 'b'], ['건대입구', 'k'], ['뚝섬유원지'], ['청담', 'b'],
  ['강남구청', 'k'], ['논현', 'b'], ['고속터미널'], ['이수', 'b'], ['대림', 'k'], ['가산디지털단지', 'b'], ['광명사거리'], ['온수', 'b'], ['부평구청'],
];
const GJ: Stop[] = [
  ['문산'], ['금촌', 'k'], ['일산', 'b'], ['대곡'], ['수색', 'k'], ['디지털미디어시티', 'b'], ['홍대입구'], ['공덕', 'k'], ['용산', 'b'],
  ['옥수'], ['왕십리', 'k'], ['청량리', 'b'], ['회기'], ['구리', 'k'], ['도농'], ['덕소', 'b'], ['양평'], ['용문', 'b'],
];
const AR: Stop[] = [
  ['서울역'], ['공덕', 'k'], ['홍대입구', 'b'], ['디지털미디어시티'], ['마곡나루', 'k'], ['김포공항', 'b'], ['계양'], ['검암', 'k'],
  ['청라국제도시', 'b'], ['영종'], ['운서', 'k'], ['공항화물청사'], ['인천공항1터미널', 'b'], ['인천공항2터미널', 'b'],
];
// 출근길 혼잡도(%) — 실제 오전 출근 시간 자료 기준.
// 2·3·4호선: 서울교통공사 2021 평일 오전 혼잡도(세계일보 2022.11), 9호선: 2023 1~9월 급행(SBS Biz).
// 2호선 잠실·강남·홍대·신도림·구로디지털단지는 이용객 순위(한국경제 2026.3) 반영. 1·5·7호선·광역선은 공식 수치를 못 찾아 대표 혼잡역으로 추정.
const CROWD: Record<string, Record<string, number>> = {
  l2: { 방배: 149, 사당: 148, 서초: 139, 교대: 126, 잠실: 140, 강남: 135, 홍대입구: 135, 신도림: 140, 구로디지털단지: 130 },
  l3: { 무악재: 141, 홍제: 139, 독립문: 138, 고속터미널: 128 },
  l4: { 한성대입구: 151, 성신여대입구: 151, 혜화: 140, 사당: 130 },
  l9: { 동작: 190, 노량진: 187, 고속터미널: 179, 신논현: 167, 여의도: 143 },
  l1: { 신도림: 160, 구로: 150, 영등포: 145, 서울역: 135 },
  l5: { 여의도: 140, 왕십리: 135, 광화문: 130 },
  l7: { 군자: 140, 건대입구: 140, 고속터미널: 135, 가산디지털단지: 135 },
  sb: { 강남: 150, 양재: 140, 판교: 135 },
  gj: { 공덕: 130, 용산: 130, 왕십리: 135 },
  ar: { 서울역: 130, 홍대입구: 135, 김포공항: 130 },
};
// 혼잡 역: 타는 사람 배수 (150% → 2배, 최대 2.6배)
export const crowdMul = (pct: number) => (pct >= 120 ? Math.min(2.6, 1 + (pct - 100) / 50) : 1);
// 노선: 2호선을 많이 갈수록 다른 노선이 열린다. 노선마다 규칙과 보상이 다르다
export type LineId = 'l2' | 'l9' | 'l1' | 'sb' | 'l3' | 'l4' | 'l5' | 'l7' | 'gj' | 'ar';
export type Line = { id: LineId; name: string; short: string; color: number; css: string; rule: string; unlock: number; stops: Stop[]; feature?: number[]; gold: number; hp: number; ride: number; spawn: number; event: number; bossHp: number; speed: number };
export const LINES: Line[] = [
  { id: 'l2', name: '2호선', short: '2', color: 0x2fb24a, css: '#2fb24a', rule: '무한 던전: 끝없이 돌며 점점 강해진다', unlock: 0, stops: L2, gold: 1, hp: 1, ride: 1, spawn: 1, event: 0, bossHp: 1, speed: 1 },
  { id: 'l9', name: '9호선 급행', short: '9', color: 0xbda55d, css: '#bda55d', rule: '역 간격이 짧고 사람이 몰린다 · 골드 1.4배', unlock: 8, stops: L9, gold: 1.4, hp: 1, ride: 0.7, spawn: 1.3, event: 0, bossHp: 1, speed: 1.05 },
  { id: 'l1', name: '1호선', short: '1', color: 0x2a5caa, css: '#4a7ccf', rule: '돌발 상황이 잦고 보스가 단단하다 · 골드 1.5배', unlock: 12, stops: L1, gold: 1.5, hp: 1.1, ride: 1, spawn: 1, event: 0.3, bossHp: 1.4, speed: 1 },
  { id: 'sb', name: '신분당선', short: 'S', color: 0xd4003b, css: '#e0335f', rule: '비싼 요금만큼 승객도 독하다 · 골드 2배', unlock: 16, stops: SB, gold: 2, hp: 1.6, ride: 1, spawn: 1, event: 0.1, bossHp: 1.3, speed: 1.12 },
  { id: 'l3', name: '3호선', short: '3', color: 0xef7c1c, css: '#ef7c1c', rule: '승객 발이 빠르다 · 골드 2.4배', unlock: 20, stops: L3, gold: 2.4, hp: 1.7, ride: 1, spawn: 1.1, event: 0.1, bossHp: 1.4, speed: 1.2 },
  { id: 'l4', name: '4호선', short: '4', color: 0x00a5de, css: '#00a5de', rule: '지옥철: 사람이 1.5배로 몰린다 · 골드 2.8배', unlock: 24, stops: L4, gold: 2.8, hp: 1.8, ride: 1, spawn: 1.5, event: 0.1, bossHp: 1.4, speed: 1.1 },
  { id: 'l5', name: '5호선', short: '5', color: 0x996cac, css: '#b48ac6', rule: '역 간격이 길어 오래 버텨야 한다 · 골드 3.2배', unlock: 28, stops: L5, gold: 3.2, hp: 2, ride: 1.35, spawn: 1.1, event: 0.15, bossHp: 1.5, speed: 1.1 },
  { id: 'l7', name: '7호선', short: '7', color: 0x747f00, css: '#9aa61a', rule: '보스가 거의 매 역 나온다 · 골드 3.6배', unlock: 32, stops: L7, gold: 3.6, hp: 2, ride: 1, spawn: 1.1, event: 0.1, bossHp: 1.7, speed: 1.1 },
  { id: 'gj', name: '경의중앙선', short: '경', color: 0x77c4a3, css: '#77c4a3', rule: '배차가 길다: 한 번에 우르르, 돌발 상황 잦음 · 골드 4.2배', unlock: 36, stops: GJ, gold: 4.2, hp: 2.2, ride: 1.4, spawn: 1.6, event: 0.3, bossHp: 1.7, speed: 1.15 },
  { id: 'ar', name: '공항철도', short: '공', color: 0x0090d2, css: '#33aee6', rule: '캐리어 여행객 천지 · 골드 5배', unlock: 40, stops: AR, feature: [9, 9, 10], gold: 5, hp: 2.5, ride: 1.1, spawn: 1.3, event: 0.15, bossHp: 2, speed: 1.15 },
];
let LOOP: Stop[] = L2;
export let LINE: Line = LINES[0];
export let LOOP_LEN = LOOP.length;
let BOSSES_PER_LAP = LOOP.filter((s) => s[1] === 'b').length;
export function setLine(id: string) {
  LINE = LINES.find((l) => l.id === id) ?? LINES[0];
  LOOP = LINE.stops; LOOP_LEN = LOOP.length;
  BOSSES_PER_LAP = LOOP.filter((s) => s[1] === 'b').length;
}
// 구간마다 새 빌런이 섞여 나온다 (한 바퀴 돌고 나면 전부)
// hp: 체력 배율, sp: 속도 배율
export const MOBS: { hp: number; sp: number }[] = [
  { hp: 1, sp: 1 }, { hp: 1, sp: 1 }, { hp: 1, sp: 1 }, { hp: 1, sp: 1 }, { hp: 1, sp: 1 },
  { hp: 1.3, sp: 0.8 }, // p5 쩍벌 아저씨: 느리고 단단
  { hp: 1.6, sp: 0.75 }, // p6 백팩 거북이: 더 단단
  { hp: 1, sp: 1.05 }, // p7 스피커폰 아재
  { hp: 0.75, sp: 1.3 }, // p8 풍선껌 빌런: 빠르고 약함
  { hp: 1.4, sp: 0.9 }, // p9 캐리어 여행객
  { hp: 0.7, sp: 1.4 }, // p10 셀카봉 인플루언서: 제일 빠름
];
export function mobPool(n: number): { pool: number[]; featured: number[] } {
  const i = n % LOOP.length, lap = Math.floor(n / LOOP.length);
  if (LINE.feature) return { pool: MOBS.map((_, k) => k), featured: LINE.feature };
  if (lap >= 1) return { pool: MOBS.map((_, k) => k), featured: [] };
  const zones: [number, number[]][] = [[15, [9, 10]], [9, [7, 8]], [4, [5, 6]], [0, []]];
  const pool = [0, 1, 2, 3, 4];
  let featured: number[] = [];
  for (const [from, add] of zones) if (i >= from) { if (!featured.length) featured = add; pool.push(...add); }
  return { pool: [...new Set(pool)], featured };
}
// 보스 순서: 배불뚝이 → 대왕 아주머니 → 헬창 → 붐박스 댄서 → 돌진남 → …
export const BOSS_ROT = [0, 1, 3, 4, 5];
export function stationAt(n: number): Station {
  const i = n % LOOP.length, lap = Math.floor(n / LOOP.length);
  const [name, t] = LOOP[i];
  if (t === 'b') {
    const bi = lap * BOSSES_PER_LAP + LOOP.slice(0, i).filter((s) => s[1] === 'b').length;
    return { name, boss: true, chief: BOSS_ROT[bi % BOSS_ROT.length], lap, n, crowd: CROWD[LINE.id]?.[name] ?? 0 };
  }
  return { name, chief: t === 'k' ? 2 : undefined, lap, n, crowd: CROWD[LINE.id]?.[name] ?? 0 };
}
// 몇 번째 보스인지 (체력 증가용)
export function bossIndex(n: number) {
  const i = n % LOOP.length, lap = Math.floor(n / LOOP.length);
  return lap * BOSSES_PER_LAP + LOOP.slice(0, i).filter((s) => s[1] === 'b').length;
}
// 난이도: 4역부터 승객 수·속도가 역마다 6%씩 (최대 2.5배)
export const diffAt = (n: number) => Math.min(2.5, 1 + Math.max(0, n - 3) * 0.06);

export const C = {
  // 역 하나 ≈ 20초 (달리는 구간 + 정차). 보스가 살아 있으면 정차가 끝나지 않는다
  rideSeconds: 11,
  doorSeconds: 8,
  bossDoorSeconds: 9,
  finalHoldSeconds: 3,
  normalBoard: [8, 14],
  bossBoard: [16, 28],
  bossSpawnGap: 0.09,
  rideSpawnGap: 0.8,
  walkSpeed: [130, 250],
  bossSpeedBoost: 1.35,
  zoneHalf: 112, // 승객이 주인공에 겹쳐 쌓이지 않게
  squeezePerSec: 7,
  squeezeQueueBonus: 0.18,
  squeezeRecover: 12,
  baseScore: 10,
  comboBonus: 2,
  comboTimeout: 3,
  chargeDelay: 0.16,
  fullCharge: 0.7,
  chargeMin: 0.15,
  shockRadius: [110, 250],
  specialPerHit: 2, // 필살 게이지: 날려버릴 때마다 (때릴 때는 0.5)
  whirlPullRadius: 380,
  whirlHitRadius: 120,
  whirlSeconds: 1.7,
  gravity: 2600,
  hitstop: 0.055,
  hitstopShock: 0.09,
  // 보스: 체력(쫄몹 체력의 몇 배), 크기, 속도, 밀기 배율
  chiefs: [
    { name: '심술 배불뚝이 아저씨', hp: 5, scale: 1.5, speed: 120, press: 2.6, bonus: 600 },
    { name: '대왕 아주머니', hp: 7, scale: 1.6, speed: 130, press: 3.2, bonus: 1000 },
    { name: '킥라니', hp: 2, scale: 1.15, speed: 520, press: 0, bonus: 300 },
    { name: '쇠질 헬창', hp: 9, scale: 1.55, speed: 105, press: 3.6, bonus: 1400 },
    { name: '붐박스 댄서', hp: 6, scale: 1.5, speed: 165, press: 2.4, bonus: 900 },
    { name: '문 닫힘 돌진남', hp: 5, scale: 1.45, speed: 250, press: 3.0, bonus: 1100 },
  ],
};
