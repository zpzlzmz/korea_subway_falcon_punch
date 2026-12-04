// 렌더링과 분리된 순수 게임 로직. 웹/앱 공통.
import { CONFIG as C, ROUTE } from './config';
import { GameState, Hit, Passenger } from './types';

export const LOOK_COUNT = 5;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => lerp(a, b, Math.random());

export function createGame(width: number, height: number): GameState {
  const g: GameState = {
    width,
    height,
    floorY: height * 0.72,
    time: 0,
    timeScale: 1,
    hitstop: 0,
    station: 0,
    phase: 'ride',
    phaseTimer: C.rideSeconds,
    toBoard: 0,
    spawnTimer: 0.8,
    banner: null,
    doorOpen: 0,
    passengers: [],
    shockwaves: [],
    pressing: false,
    holdTime: 0,
    charge: 0,
    whirl: 0,
    score: 0,
    combo: 0,
    squeeze: 0,
    special: 0,
    shake: 0,
    flash: 0,
    stats: { hits: 0, misses: 0, maxCombo: 0, bestMulti: 0 },
    over: false,
    reason: null,
    nextId: 1,
  };
  announceNext(g);
  return g;
}

const routeProgress = (g: GameState) => g.station / (ROUTE.length - 1);

function announceNext(g: GameState) {
  const st = ROUTE[g.station];
  g.banner = {
    text: `이번 역은 ${st.name}`,
    sub: st.boss ? '많은 승객이 탑승합니다' : undefined,
    boss: !!st.boss,
    t: 2,
  };
}

function openDoors(g: GameState) {
  const st = ROUTE[g.station];
  const p = routeProgress(g);
  const range = st.boss ? C.bossBoard : C.normalBoard;
  g.toBoard = Math.round(lerp(range[0], range[1], p));
  g.phase = g.station === ROUTE.length - 1 ? 'final' : 'doors';
  g.phaseTimer = (st.boss ? C.bossDoorSeconds : C.doorSeconds) + (g.phase === 'final' ? C.finalHoldSeconds : 0);
  g.spawnTimer = 0.15;
  g.banner = st.boss
    ? { text: `${st.name}역`, sub: '문이 열립니다. 몰려온다!', boss: true, t: 1.6 }
    : { text: `${st.name}역`, sub: '문이 열립니다', boss: false, t: 1.1 };
  if (st.boss) g.shake = 12;
}

function spawn(g: GameState, boss: boolean) {
  const fromLeft = Math.random() < 0.5;
  const depth = Math.random();
  const size = lerp(70, 104, depth);
  const speed =
    lerp(C.walkSpeed[0], C.walkSpeed[1], routeProgress(g)) * rand(0.8, 1.2) * (boss ? C.bossSpeedBoost : 1);
  g.passengers.push({
    id: g.nextId++,
    x: fromLeft ? -size * rand(0.5, 1.5) : g.width + size * rand(0.5, 1.5),
    y: g.floorY + lerp(-30, 40, depth),
    vx: fromLeft ? speed : -speed,
    vy: 0,
    rot: 0,
    vrot: 0,
    size,
    look: Math.floor(Math.random() * LOOK_COUNT),
    state: 'walking',
    facing: fromLeft ? 1 : -1,
  });
  g.passengers.sort((a, b) => a.y - b.y);
}

function launch(g: GameState, p: Passenger, power = 1) {
  const dir = p.x >= g.width / 2 ? 1 : -1;
  p.state = 'flying';
  p.pressing = false;
  p.vx = dir * C.flySpeed * rand(0.8, 1.2) * power;
  p.vy = -C.flySpeed * rand(0.55, 1) * power;
  p.vrot = dir * C.flySpin * rand(0.7, 1.3) * power;
}

function award(g: GameState, n: number, mul: number) {
  g.combo += n;
  g.stats.hits += n;
  g.stats.maxCombo = Math.max(g.stats.maxCombo, g.combo);
  g.stats.bestMulti = Math.max(g.stats.bestMulti, n);
  // 여러 명 한 방이면 인원수만큼 보너스
  const gained = Math.round((C.baseScore * n + (g.combo - 1) * C.comboBonus) * mul * (1 + (n - 1) * 0.15));
  g.score += gained;
  g.special = Math.min(100, g.special + C.specialPerHit * n);
  return gained;
}

export function update(g: GameState, rawDt: number): Hit[] {
  const hits: Hit[] = [];
  if (g.over) return hits;
  rawDt = Math.min(rawDt, 0.05);

  // 연출 타이머는 실시간
  g.shake = Math.max(0, g.shake - C.shakeDecay * rawDt);
  g.flash = Math.max(0, g.flash - rawDt * 4);
  if (g.banner) {
    g.banner.t -= rawDt;
    if (g.banner.t <= 0) g.banner = null;
  }
  g.shockwaves = g.shockwaves
    .map((s) => ({ ...s, t: s.t + rawDt }))
    .filter((s) => s.t < 0.35);
  if (g.pressing) {
    g.holdTime += rawDt;
    g.charge = Math.max(0, Math.min(1, (g.holdTime - C.chargeDelay) / (C.fullCharge - C.chargeDelay)));
  }

  // 히트스톱: 세상만 멈춘다
  if (g.hitstop > 0) {
    g.hitstop -= rawDt;
    return hits;
  }
  const dt = rawDt * g.timeScale;
  const cx = g.width / 2;
  g.time += dt;

  // 노선 진행
  g.phaseTimer -= dt;
  const st = ROUTE[g.station];
  if (g.phase === 'ride') {
    g.doorOpen = Math.max(0, g.doorOpen - dt * 3);
    g.spawnTimer -= dt;
    if (g.spawnTimer <= 0) {
      spawn(g, false);
      g.spawnTimer = C.rideSpawnGap * rand(0.7, 1.3);
    }
    if (g.phaseTimer <= 0) openDoors(g);
  } else {
    g.doorOpen = Math.min(1, g.doorOpen + dt * 4);
    g.spawnTimer -= dt;
    if (g.toBoard > 0 && g.spawnTimer <= 0 && g.doorOpen > 0.6) {
      spawn(g, !!st.boss);
      g.toBoard--;
      g.spawnTimer = st.boss ? C.bossSpawnGap * rand(0.5, 1.5) : rand(0.35, 0.6);
    }
    if (g.phaseTimer <= 0) {
      if (g.phase === 'final') {
        g.over = true;
        g.reason = 'arrived';
        return hits;
      }
      g.station++;
      g.phase = 'ride';
      g.phaseTimer = C.rideSeconds;
      g.spawnTimer = 1;
      announceNext(g);
    }
  }

  // 회오리 펀치: 가까이 오는 승객 자동으로 날림
  if (g.whirl > 0) {
    g.whirl -= dt;
    const caught = g.passengers.filter(
      (p) => p.state === 'walking' && Math.abs(p.x - cx) < C.whirlRadius + p.size * 0.3,
    );
    if (caught.length) {
      caught.forEach((p) => launch(g, p, 1.2));
      const gained = award(g, caught.length, 1.5);
      g.shake = Math.max(g.shake, 10);
      hits.push({ x: cx, y: g.floorY - 170, text: `+${gained}` });
    }
  }

  // 이동: 양쪽으로 줄을 서서 밀어붙인다
  const sides: Passenger[][] = [[], []];
  for (const p of g.passengers) {
    if (p.state === 'walking') sides[p.x < cx ? 0 : 1].push(p);
    else {
      p.vy += C.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }
  }
  let squeezeRate = 0;
  sides.forEach((list, side) => {
    const sign = side === 0 ? -1 : 1;
    list.sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx));
    let stop = C.playerZoneHalf;
    let queued = 0;
    list.forEach((p, i) => {
      const myStop = stop + p.size * 0.3;
      const dist = Math.abs(p.x - cx);
      const next = dist - Math.abs(p.vx) * dt;
      if (next <= myStop) {
        p.x = cx + sign * myStop;
        p.pressing = i === 0;
        queued++;
      } else {
        p.x += p.vx * dt;
        p.pressing = false;
      }
      stop = Math.max(stop, Math.abs(p.x - cx)) + p.size * 0.15;
    });
    if (queued > 0) squeezeRate += C.squeezePerSec * (1 + C.squeezeQueueBonus * (queued - 1));
  });

  g.passengers = g.passengers.filter(
    (p) => p.state === 'walking' || (p.y < g.height + 200 && p.x > -300 && p.x < g.width + 300),
  );

  if (squeezeRate > 0) g.squeeze += squeezeRate * dt;
  else g.squeeze -= C.squeezeRecoverPerSec * dt;
  g.squeeze = Math.max(0, Math.min(100, g.squeeze));
  if (g.squeeze >= 100) {
    g.over = true;
    g.reason = 'squeezed';
  }
  return hits;
}

// 누르는 순간: 승객 위면 바로 펀치. 빈 곳이면 모아치기 준비.
export type PressOutcome = { kind: 'hit'; passenger: Passenger; gained: number } | { kind: 'none' };

export function pressStart(g: GameState, x: number, y: number): PressOutcome {
  if (g.over) return { kind: 'none' };
  g.pressing = true;
  g.holdTime = 0;
  g.charge = 0;
  let target: Passenger | null = null;
  let best = Infinity;
  for (const p of g.passengers) {
    if (p.state !== 'walking') continue;
    const d = Math.hypot(p.x - x, p.y - p.size * 0.7 - y);
    const score = d - p.y * 0.01; // 앞줄 우선
    if (d <= p.size * C.hitRadiusScale && score < best) {
      best = score;
      target = p;
    }
  }
  if (!target) return { kind: 'none' };
  launch(g, target);
  const gained = award(g, 1, 1);
  g.shake = Math.max(g.shake, C.shakeOnHit);
  g.hitstop = C.hitstopHit;
  return { kind: 'hit', passenger: target, gained };
}

// 떼는 순간: 충전됐으면 충격파로 범위 안 전원 날리기
export type ReleaseOutcome = { kind: 'shock'; count: number; gained: number; radius: number } | { kind: 'tap' };

export function pressEnd(g: GameState, hadHit: boolean): ReleaseOutcome {
  const charge = g.charge;
  g.pressing = false;
  g.holdTime = 0;
  g.charge = 0;
  if (g.over) return { kind: 'tap' };
  if (charge < C.chargeMinToFire) {
    if (!hadHit) {
      g.combo = 0;
      g.stats.misses++;
    }
    return { kind: 'tap' };
  }
  const cx = g.width / 2;
  const radius = lerp(C.shockRadius[0], g.width * C.shockRadius[1], charge);
  const caught = g.passengers.filter((p) => p.state === 'walking' && Math.abs(p.x - cx) <= radius + p.size * 0.3);
  caught.forEach((p) => launch(g, p, 0.9 + charge * 0.5));
  g.shockwaves.push({ r: radius, t: 0 });
  g.shake = C.shakeOnShock * (0.5 + charge * 0.5);
  g.flash = caught.length >= 4 ? 0.8 : 0.4;
  g.hitstop = caught.length ? C.hitstopShock : 0;
  const gained = caught.length ? award(g, caught.length, C.shockScoreMul) : 0;
  return { kind: 'shock', count: caught.length, gained, radius };
}

export function startWhirl(g: GameState) {
  if (g.special < 100 || g.whirl > 0 || g.over) return false;
  g.special = 0;
  g.whirl = C.whirlSeconds;
  g.flash = 0.6;
  g.shake = 14;
  return true;
}
