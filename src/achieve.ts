import { save, persist, bestPassed } from './meta';
import { C } from './config';

// ── 평생 기록 (업적·도감용). 저장은 save.life
export type Life = {
  kills: number; bosses: number; whirls: number; crits: number; stations: number; runs: number; gold: number;
  events: number; shields: number; merges: number; bestCombo: number; mob: number[]; boss: number[]; claimed: string[];
};
export function life(): Life {
  const s = save as any;
  if (!s.life) s.life = {};
  const l = s.life as Life;
  const z: Life = { kills: 0, bosses: 0, whirls: 0, crits: 0, stations: 0, runs: 0, gold: 0, events: 0, shields: 0, merges: 0, bestCombo: 0, mob: [], boss: [], claimed: [] };
  for (const k of Object.keys(z) as (keyof Life)[]) if (l[k] === undefined) (l as any)[k] = z[k];
  while (l.mob.length < 11) l.mob.push(0);
  while (l.boss.length < C.chiefs.length) l.boss.push(0);
  return l;
}
type NumKey = 'kills' | 'bosses' | 'whirls' | 'crits' | 'stations' | 'runs' | 'gold' | 'events' | 'shields' | 'merges';
export function lifeAdd(k: NumKey, n = 1) { life()[k] += n; }
export function lifeMax(k: 'bestCombo', n: number) { const l = life(); l[k] = Math.max(l[k], n); }
export function lifeMob(i: number) { const l = life(); l.mob[i] = (l.mob[i] ?? 0) + 1; l.kills++; }
export function lifeBoss(i: number) { const l = life(); l.boss[i] = (l.boss[i] ?? 0) + 1; l.bosses++; }

// ── 도감: 지하철 빌런 11종 + 보스 6종
export const MOB_INFO: { name: string; desc: string }[] = [
  { name: '꼰대 부장님', desc: '"나 때는 말이야" 출근길에도 훈계를 멈추지 않는다' },
  { name: '헤드폰 대학생', desc: '음악 소리가 밖까지 다 들린다. 본인만 모른다' },
  { name: '폰만 보는 신입', desc: '앞을 안 보고 걷는다. 부딪혀도 화면에서 눈을 안 뗀다' },
  { name: '선캡 아주머니', desc: '빈자리를 3칸 밖에서도 감지한다. 가방 투척 능력 보유' },
  { name: '좀비 직장인', desc: '커피 없이는 움직이지 않는다. 눈이 반쯤 감겨 있다' },
  { name: '쩍벌 아저씨', desc: '혼자 두 자리를 차지한다. 느리지만 단단하다' },
  { name: '백팩 거북이', desc: '등에 짐을 산처럼 메고 탄다. 돌아설 때마다 누군가 맞는다' },
  { name: '스피커폰 아재', desc: '영상 통화를 스피커로. 객실 전체가 통화 내용을 안다' },
  { name: '풍선껌 빌런', desc: '빠르고 약하다. 터진 껌이 어디 붙을지 아무도 모른다' },
  { name: '캐리어 여행객', desc: '출근 시간에 대형 캐리어. 바퀴가 발등을 노린다' },
  { name: '셀카봉 인플루언서', desc: '가장 빠르다. "구독 좋아요"를 외치며 돌진한다' },
];
export const BOSS_INFO: string[] = [
  '배로 밀고 들어온다. 문이 닫혀도 배는 들어온다',
  '가방 하나로 세 자리를 맡는 전설의 존재',
  '전동 킥보드를 타고 객실까지 들어온 민폐 청년',
  '손잡이로 턱걸이를 한다. 땀이 비처럼 내린다',
  '블루투스 스피커로 출근길 콘서트를 연다',
  '닫히는 문을 몸으로 막는다. 막고 나서 당당하다',
];

// ── 업적: 단계별로 목표가 커지고 보상도 커진다
export type Ach = { id: string; name: string; desc: string; cur: () => number; need: number; gold: number; box: number };
const A: Ach[] = [];
const tiers = (key: string, name: string, desc: (n: string) => string, cur: () => number, needs: number[], fmt = (n: number) => n.toLocaleString()) =>
  needs.forEach((n, i) => A.push({ id: `${key}${i}`, name: `${name} ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}`, desc: desc(fmt(n)), cur, need: n, gold: 300 * Math.pow(4, i), box: i >= 2 ? i - 1 : 0 }));
const man = (n: number) => (n >= 1e8 ? `${n / 1e8}억` : n >= 1e4 ? `${n / 1e4}만` : n.toLocaleString());
tiers('kill', '출근길 해결사', (n) => `승객 ${n}명 날리기`, () => life().kills, [100, 1000, 5000, 20000, 100000]);
tiers('boss', '보스 사냥꾼', (n) => `보스 ${n}번 쓰러뜨리기`, () => life().bosses, [1, 10, 50, 200, 1000]);
tiers('st', '프로 출근러', (n) => `역 ${n}개 통과 (누적)`, () => life().stations, [10, 100, 500, 2000, 10000]);
tiers('best', '종점 정복', (n) => `한 판에 ${n}역 통과`, () => bestPassed(), [5, 10, 23, 46, 69]);
tiers('combo', '콤보 장인', (n) => `콤보 ${n} 달성`, () => life().bestCombo, [25, 50, 100, 200, 400]);
tiers('whirl', '회오리 마스터', (n) => `회오리 펀치 ${n}번`, () => life().whirls, [10, 100, 500, 2000]);
tiers('crit', '급소 전문가', (n) => `치명타 ${n}번`, () => life().crits, [100, 1000, 10000, 50000]);
tiers('run', '개근상', (n) => `${n}판 플레이`, () => life().runs, [5, 25, 100, 500]);
tiers('gold', '연봉 협상', (n) => `골드 ${n} 벌기 (누적)`, () => life().gold, [1e4, 1e6, 1e8, 1e10], man);
tiers('ev', '돌발 상황 전문가', (n) => `돌발 상황 ${n}번 겪기`, () => life().events, [5, 50, 200]);
tiers('sh', '백팩 방패', (n) => `방패로 ${n}번 버티기`, () => life().shields, [1, 20, 100]);
tiers('mg', '합성 장인', (n) => `장비 ${n}번 합성`, () => life().merges, [5, 50, 300]);
MOB_INFO.forEach((m, i) => A.push({ id: `mob${i}`, name: `${m.name} 처단`, desc: `${m.name} 100명 날리기`, cur: () => life().mob[i] ?? 0, need: 100, gold: 2000, box: 1 }));
C.chiefs.forEach((b, i) => A.push({ id: `bs${i}`, name: `${b.name} 격파`, desc: `${b.name} 10번 쓰러뜨리기`, cur: () => life().boss[i] ?? 0, need: 10, gold: 5000, box: 2 }));
export const ACHS = A;

// 보상 배율: 최고 기록이 높을수록 (골드 인플레이션 따라가기)
export const achMul = () => 1 + bestPassed() * 0.25;
export const achDone = (a: Ach) => a.cur() >= a.need;
export const achClaimed = (a: Ach) => life().claimed.includes(a.id);
export const achReady = () => ACHS.filter((a) => achDone(a) && !achClaimed(a)).length;
export function claimAch(a: Ach) {
  if (!achDone(a) || achClaimed(a)) return false;
  life().claimed.push(a.id); persist();
  return true;
}
export const codexSeen = () => life().mob.filter((n) => n > 0).length + life().boss.filter((n) => n > 0).length;
