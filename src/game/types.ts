export type PassengerState = 'walking' | 'flying';

export interface Passenger {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  look: number;
  state: PassengerState;
  pressing?: boolean;
  facing: 1 | -1;
}

export interface Stats {
  hits: number;
  misses: number;
  maxCombo: number;
  bestMulti: number; // 한 방에 날린 최대 인원
}

export type Phase = 'ride' | 'doors' | 'final';

export interface Banner {
  text: string;
  sub?: string;
  boss: boolean;
  t: number; // 남은 표시 시간
}

export interface Shockwave {
  r: number;
  t: number;
}

export interface GameState {
  width: number;
  height: number;
  floorY: number;
  time: number;
  timeScale: number; // 시간 정지 연출용 (다음 단계)
  hitstop: number;
  // 노선 진행
  station: number;
  phase: Phase;
  phaseTimer: number;
  toBoard: number; // 이번 역에서 아직 안 탄 인원
  spawnTimer: number;
  banner: Banner | null;
  doorOpen: number; // 0~1 문 열림 정도
  // 객체
  passengers: Passenger[];
  shockwaves: Shockwave[];
  // 입력
  pressing: boolean;
  holdTime: number;
  charge: number; // 0~1
  whirl: number; // 남은 회오리 시간
  // 점수
  score: number;
  combo: number;
  squeeze: number;
  special: number;
  shake: number;
  flash: number;
  stats: Stats;
  over: boolean;
  reason: 'arrived' | 'squeezed' | null;
  nextId: number;
}

export interface GameResult {
  score: number;
  reason: 'arrived' | 'squeezed';
  station: string;
  stats: Stats;
}

export type Hit = { x: number; y: number; text: string; big?: boolean };
