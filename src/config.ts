export type Station = { name: string; boss?: boolean; chief?: number; lap: number; n: number };
// 2호선 순환: 끝이 없다. 바퀴를 돌수록 승객이 빨라지고 많아지며 보스가 단단해진다
// b: 보스역, k: 킥라니 출몰역
const LOOP: [string, ('b' | 'k')?][] = [
  ['신림'], ['봉천'], ['서울대입구', 'k'], ['사당', 'b'], ['방배'], ['서초', 'k'], ['교대'], ['강남', 'b'],
  ['역삼'], ['선릉', 'k'], ['삼성'], ['잠실', 'b'], ['건대입구'], ['성수', 'k'], ['왕십리', 'b'],
  ['을지로입구'], ['시청', 'k'], ['신촌'], ['홍대입구', 'b'], ['합정'], ['영등포구청', 'k'], ['신도림', 'b'], ['구로디지털단지'],
];
export const LOOP_LEN = LOOP.length;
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
  if (lap >= 1) return { pool: MOBS.map((_, k) => k), featured: [] };
  const zones: [number, number[]][] = [[15, [9, 10]], [9, [7, 8]], [4, [5, 6]], [0, []]];
  const pool = [0, 1, 2, 3, 4];
  let featured: number[] = [];
  for (const [from, add] of zones) if (i >= from) { if (!featured.length) featured = add; pool.push(...add); }
  return { pool: [...new Set(pool)], featured };
}
// 보스 순서: 배불뚝이 → 대왕 아주머니 → 헬창 → 붐박스 댄서 → 돌진남 → …
export const BOSS_ROT = [0, 1, 3, 4, 5];
const BOSSES_PER_LAP = LOOP.filter((s) => s[1] === 'b').length;
export function stationAt(n: number): Station {
  const i = n % LOOP.length, lap = Math.floor(n / LOOP.length);
  const [name, t] = LOOP[i];
  if (t === 'b') {
    const bi = lap * BOSSES_PER_LAP + LOOP.slice(0, i).filter((s) => s[1] === 'b').length;
    return { name, boss: true, chief: BOSS_ROT[bi % BOSS_ROT.length], lap, n };
  }
  return { name, chief: t === 'k' ? 2 : undefined, lap, n };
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
  zoneHalf: 96,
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
