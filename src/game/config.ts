// 밸런스 값은 전부 여기서 조절한다.
export type Station = { name: string; boss?: boolean };

// 2호선 신림 → 강남 구간. 보스역 = 사람이 화라라락 타는 역.
export const ROUTE: Station[] = [
  { name: '신림' },
  { name: '봉천' },
  { name: '서울대입구' },
  { name: '사당', boss: true },
  { name: '방배' },
  { name: '서초' },
  { name: '교대' },
  { name: '강남', boss: true },
];

export const CONFIG = {
  // 역 사이 이동 시간, 문 열림 시간 (초)
  rideSeconds: 3.2,
  doorSeconds: 2.6,
  bossDoorSeconds: 4.2,
  finalHoldSeconds: 4, // 마지막 역 러시 후 버티면 하차 성공
  // 일반역 탑승 인원, 보스역 탑승 인원 (역이 갈수록 늘어남)
  normalBoard: [3, 6],
  bossBoard: [14, 24],
  bossSpawnGap: 0.09, // 보스역 승객 간격 (초) → 화라라락
  rideSpawnGap: 1.8, // 이동 중 객실 안에서 다가오는 승객
  walkSpeed: [70, 140],
  bossSpeedBoost: 1.35,
  // 탭 판정 반경 배율 (승객 크기 대비)
  hitRadiusScale: 0.8,
  // 플레이어 주변 '압박 구역' 반폭 (px)
  playerZoneHalf: 46,
  // 줄 선 승객이 밀어붙이는 압박 (한쪽당 초당), 줄 길이당 가중
  squeezePerSec: 16,
  squeezeQueueBonus: 0.18,
  squeezeRecoverPerSec: 8,
  // 점수
  baseScore: 10,
  comboBonus: 2,
  // 모아치기: 이만큼 누르고 있으면 충전 시작, fullCharge 초에 최대
  chargeDelay: 0.2,
  fullCharge: 0.7,
  chargeMinToFire: 0.15, // 0~1
  shockRadius: [110, 0.62], // 최소 px, 최대 = 화면폭 비율
  shockScoreMul: 2,
  // 필살 게이지 (회오리 펀치)
  specialPerHit: 6,
  whirlSeconds: 1.8,
  whirlRadius: 150,
  // 연출
  flySpeed: 950,
  flySpin: 1000,
  gravity: 1500,
  shakeOnHit: 8,
  shakeOnShock: 20,
  shakeDecay: 70,
  hitstopHit: 0.035,
  hitstopShock: 0.1,
};
