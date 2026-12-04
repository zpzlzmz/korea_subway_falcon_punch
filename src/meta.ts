// 영구 성장: 골드는 죽어도 남고, 상점에서 능력치를 올린 뒤 다시 탄다
export type UpKey = 'power' | 'crit' | 'splash' | 'greed' | 'grit';
export const UPS: Record<UpKey, { name: string; icon: string; color: number; max: number; base: number; desc: (l: number) => string }> = {
  power: { name: '공격력', icon: 'spark_01', color: 0xff5a3c, max: 10, base: 30, desc: (l) => `보스 피해 +${l * 15}%, 날리는 힘 +${l * 5}%` },
  crit: { name: '크리티컬', icon: 'star_07', color: 0xffd23a, max: 10, base: 40, desc: (l) => `${5 + l * 4}% 확률로 피해 2배, 골드 2배` },
  splash: { name: '스플래시', icon: 'circle_02', color: 0xff9a3c, max: 10, base: 50, desc: (l) => (l ? `맞은 사람 주변 ${60 + l * 20}px까지 같이 날아감` : '펀치가 주변 사람까지 날린다') },
  greed: { name: '골드 획득', icon: 'flare_01', color: 0xf5c542, max: 10, base: 35, desc: (l) => `골드 +${l * 15}%` },
  grit: { name: '맷집', icon: 'magic_02', color: 0x7be36a, max: 10, base: 35, desc: (l) => `압박이 ${l * 5}% 덜 찬다` },
};
export const UP_KEYS = Object.keys(UPS) as UpKey[];
export const cost = (k: UpKey, l: number) => Math.round(UPS[k].base * Math.pow(1.6, l));

type Save = { gold: number; up: Record<UpKey, number> };
const KEY = 'subway-punch-save-v1';
const blank = (): Save => ({ gold: 0, up: { power: 0, crit: 0, splash: 0, greed: 0, grit: 0 } });

function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s.gold === 'number') return { gold: s.gold, up: { ...blank().up, ...s.up } };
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
