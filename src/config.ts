export type Station = { name: string; boss?: boolean; chief?: number };
export const ROUTE: Station[] = [
  { name: '신림' }, { name: '봉천' }, { name: '서울대입구', chief: 2 }, { name: '사당', boss: true, chief: 0 },
  { name: '방배' }, { name: '서초', chief: 2 }, { name: '교대' }, { name: '강남', boss: true, chief: 1 },
];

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
  shockRadius: [170, 470],
  specialPerHit: 6,
  whirlPullRadius: 380,
  whirlHitRadius: 120,
  whirlSeconds: 1.7,
  gravity: 2600,
  hitstop: 0.055,
  hitstopShock: 0.09,
  // 보스: 체력, 크기, 속도, 밀기 배율
  chiefs: [
    { name: '심술 배불뚝이 아저씨', hp: 16, scale: 1.5, speed: 120, press: 2.6, bonus: 600 },
    { name: '대왕 아주머니', hp: 24, scale: 1.6, speed: 130, press: 3.2, bonus: 1000 },
    { name: '킥라니', hp: 7, scale: 1.15, speed: 520, press: 0, bonus: 300 },
  ],
};
