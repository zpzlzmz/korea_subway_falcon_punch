export type Station = { name: string; boss?: boolean; chief?: number; lap: number; n: number };
// 2호선 순환: 끝이 없다. 바퀴를 돌수록 승객이 빨라지고 많아지며 보스가 단단해진다
// b: 보스역, k: 킥라니 출몰역
const LOOP: [string, ('b' | 'k')?][] = [
  ['신림'], ['봉천'], ['서울대입구', 'k'], ['사당', 'b'], ['방배'], ['서초', 'k'], ['교대'], ['강남', 'b'],
  ['역삼'], ['선릉', 'k'], ['삼성'], ['잠실', 'b'], ['건대입구'], ['성수', 'k'], ['왕십리', 'b'],
  ['을지로입구'], ['시청', 'k'], ['신촌'], ['홍대입구', 'b'], ['합정'], ['영등포구청', 'k'], ['신도림', 'b'], ['구로디지털단지'],
];
export const LOOP_LEN = LOOP.length;
const BOSSES_PER_LAP = LOOP.filter((s) => s[1] === 'b').length;
export function stationAt(n: number): Station {
  const i = n % LOOP.length, lap = Math.floor(n / LOOP.length);
  const [name, t] = LOOP[i];
  if (t === 'b') {
    const bi = lap * BOSSES_PER_LAP + LOOP.slice(0, i).filter((s) => s[1] === 'b').length;
    return { name, boss: true, chief: bi % 2, lap, n };
  }
  return { name, chief: t === 'k' ? 2 : undefined, lap, n };
}
// 몇 번째 보스인지 (체력 증가용)
export function bossIndex(n: number) {
  const i = n % LOOP.length, lap = Math.floor(n / LOOP.length);
  return lap * BOSSES_PER_LAP + LOOP.slice(0, i).filter((s) => s[1] === 'b').length;
}
// 난이도: 처음 7역은 기존 곡선, 그 뒤로 역마다 4%씩 (최대 2.2배)
export const diffAt = (n: number) => Math.min(2.2, 1 + Math.max(0, n - 7) * 0.04);

export const C = {
  // 역 하나 ≈ 20초 (달리는 구간 + 정차). 보스가 살아 있으면 정차가 끝나지 않는다
  rideSeconds: 11,
  doorSeconds: 8,
  bossDoorSeconds: 9,
  finalHoldSeconds: 3,
  normalBoard: [6, 10],
  bossBoard: [14, 24],
  bossSpawnGap: 0.09,
  rideSpawnGap: 1.05,
  walkSpeed: [130, 250],
  bossSpeedBoost: 1.35,
  zoneHalf: 96,
  squeezePerSec: 15,
  squeezeQueueBonus: 0.18,
  squeezeRecover: 9,
  baseScore: 10,
  comboBonus: 2,
  comboTimeout: 3,
  chargeDelay: 0.16,
  fullCharge: 0.7,
  chargeMin: 0.15,
  shockRadius: [110, 250],
  specialPerHit: 6,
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
  ],
};
