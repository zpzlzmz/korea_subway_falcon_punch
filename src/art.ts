// 모든 그래픽은 여기서 SVG 문자열로 생성 → 부팅 때 텍스처로 굽는다. (외부 에셋 0, 라이선스 걱정 없음)
export const INK = '#1d1a24';
// 색을 어둡게 (셀 음영용)
export const dark = (hex: string, k = 0.78) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v * k).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
};
// 머리: 빛은 앞쪽 위에서, 뒤통수 쪽에 셀 음영 + 볼터치
const head = (cx: number, cy: number, r: number, skin: string, lx: number) =>
  `<clipPath id="hc"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>` +
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${dark(skin, 0.86)}"/>` +
  `<g clip-path="url(#hc)"><circle cx="${cx + lx}" cy="${cy - 4}" r="${r - 1}" fill="${skin}"/><ellipse cx="${cx + lx * 1.6}" cy="${cy - r * 0.45}" rx="${r * 0.35}" ry="${r * 0.2}" fill="#fff" opacity=".35"/></g>` +
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
// 몸통 아래쪽 음영
const torsoShade = (d: string, color: string, y: number) =>
  `<clipPath id="tc"><path d="${d}"/></clipPath><g clip-path="url(#tc)"><rect x="0" y="${y}" width="160" height="60" fill="${dark(color, 0.8)}"/></g><path d="${d}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;

const limb = (x1: number, y1: number, x2: number, y2: number, c: string, w = 9) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${w + 6}" stroke-linecap="round"/>` +
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

export type Look = {
  skin: string; hair: string; hairStyle: 'bald' | 'slick' | 'perm' | 'bob' | 'hood';
  top: string; shade: string; pants: string; shoes: string;
  item: 'briefcase' | 'backpack' | 'phone' | 'bag' | 'coffee'; glasses?: boolean; tie?: string;
};

export const LOOKS: Look[] = [
  { skin: '#f1c39b', hair: '#3b3330', hairStyle: 'bald', top: '#5d6470', shade: '#474d58', pants: '#3f444d', shoes: '#2a2420', item: 'briefcase', glasses: true, tie: '#b8322f' },
  { skin: '#f5cfa8', hair: '#22202a', hairStyle: 'hood', top: '#3e8f6e', shade: '#2f7257', pants: '#3a4a6b', shoes: '#f2f2f2', item: 'backpack' },
  { skin: '#ecbd94', hair: '#1c1a22', hairStyle: 'slick', top: '#2c3e66', shade: '#22314f', pants: '#2c3e66', shoes: '#1d1a1a', item: 'phone', tie: '#e0a43a' },
  { skin: '#e8b48c', hair: '#4a2e2a', hairStyle: 'perm', top: '#a03cc8', shade: '#822fa4', pants: '#2f2f3a', shoes: '#d8473f', item: 'bag' },
  { skin: '#f6d2b0', hair: '#5b3a26', hairStyle: 'bob', top: '#d9b98a', shade: '#bf9d6d', pants: '#2b2b33', shoes: '#6b3d2a', item: 'coffee' },
];

export type PPose = 'walkA' | 'walkB' | 'stand' | 'press' | 'hit' | 'fly';
export const P_POSES: PPose[] = ['walkA', 'walkB', 'stand', 'press', 'hit', 'fly'];
export const P_VIEW = { x: -15, y: -10, w: 130, h: 155 };

function hair(l: Look) {
  switch (l.hairStyle) {
    case 'bald':
      return `<path d="M29 44 Q27 30 34 26 L36 40 Z" fill="${l.hair}" stroke="${INK}" stroke-width="2.5"/><path d="M44 17 Q52 14 62 17" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    case 'slick':
      return `<path d="M27 42 Q24 12 54 11 Q80 12 78 32 Q66 20 48 24 Q36 27 33 46 Z" fill="${l.hair}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case 'perm':
      return `<g stroke="${INK}" stroke-width="2.5" fill="${l.hair}">${[[32, 22], [42, 15], [54, 13], [66, 17], [74, 26], [28, 34], [30, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}<path d="M40 22 L84 22 Q90 24 84 28 L44 28 Z" fill="#f2e14c"/></g>`;
    case 'bob':
      return `<path d="M26 50 Q20 12 52 11 Q82 11 79 36 Q70 26 56 26 Q46 26 40 34 L38 60 Q28 60 26 50 Z" fill="${l.hair}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case 'hood':
      return `<path d="M27 34 Q30 12 54 12 Q76 12 77 28 Q64 20 46 24 Q36 28 33 40 Z" fill="${l.hair}" stroke="${INK}" stroke-width="2.5"/><path d="M34 30 Q50 4 74 22" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="30" y="32" width="10" height="16" rx="4" fill="#e8473f" stroke="${INK}" stroke-width="2.5"/>`;
  }
}

function face(pose: PPose, l: Look) {
  const s = `stroke="${INK}" stroke-width="3" stroke-linecap="round"`;
  if (pose === 'fly')
    // 날아갈 때: 소용돌이 눈 + 혀
    return `<g ${s} fill="none"><path d="M58 37 m-5 0 a5 5 0 1 0 5 -5 a3 3 0 1 0 3 3"/><path d="M71 37 m-5 0 a5 5 0 1 0 5 -5 a3 3 0 1 0 3 3"/></g><path d="M58 48 Q66 60 75 48 Z" fill="#7a2230" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M64 53 q4 9 9 2 l-2 -4 Z" fill="#ff7a8a" stroke="${INK}" stroke-width="2"/>`;
  if (pose === 'hit')
    // 맞는 순간: 눈알 튀어나옴, 입 크게 벌림, 이 보임, 침과 땀
    return `<g stroke="${INK}" stroke-width="2.5"><circle cx="58" cy="35" r="7" fill="#fff"/><circle cx="72" cy="35" r="7" fill="#fff"/><circle cx="60" cy="36" r="2" fill="${INK}"/><circle cx="70" cy="34" r="2" fill="${INK}"/><path d="M55 44 Q66 40 78 46 Q76 60 64 60 Q55 58 55 44 Z" fill="#7a2230" stroke-linejoin="round"/><path d="M57 45 Q66 42 76 47 L75 50 Q66 46 57 48 Z" fill="#fff" stroke-width="1.5"/></g><path d="M80 24 q5 7 0 11 q-5 -4 0 -11" fill="#8fd3ff" stroke="${INK}" stroke-width="2"/><circle cx="84" cy="52" r="2.8" fill="#bfe8ff" stroke="${INK}" stroke-width="1.2"/><circle cx="91" cy="47" r="2" fill="#bfe8ff"/>`;
  if (pose === 'press')
    return `<g ${s} fill="none"><path d="M55 34 l7 4 l-7 4 M74 34 l-7 4 l7 4"/><path d="M58 52 q3 -3 6 0 q3 3 6 0 q3 -3 6 0"/></g><ellipse cx="57" cy="46" rx="4" ry="2.5" fill="#f08a8a" opacity=".8"/><path d="M80 22 q4 6 0 9 q-4 -3 0 -9" fill="#8fd3ff" stroke="${INK}" stroke-width="2"/>`;
  const eyes = l.item === 'phone'
    ? `<path d="M55 40 h7 M66 40 h7" ${s}/>`
    : `<ellipse cx="59" cy="38" rx="2.6" ry="3.4" fill="${INK}"/><ellipse cx="70" cy="38" rx="2.6" ry="3.4" fill="${INK}"/>`;
  const glasses = l.glasses ? `<g stroke="${INK}" stroke-width="2" fill="#fff" fill-opacity=".25"><rect x="53" y="33" width="11" height="9" rx="3"/><rect x="65" y="33" width="11" height="9" rx="3"/></g>` : '';
  return `${eyes}<path d="M55 30 l8 2 M66 32 l8 -2" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M62 51 h8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>${glasses}`;
}

export function passengerSVG(look: number, pose: PPose, scale = 2) {
  const l = LOOKS[look];
  const fly = pose === 'fly', press = pose === 'press', hit = pose === 'hit';
  const step = pose === 'walkA' ? 1 : pose === 'walkB' ? -1 : 0;
  const sw = step * 9;
  const feet = fly ? [[26, 126], [76, 120]] : hit ? [[40, 134], [62, 132]] : [[44 + sw, 134], [58 - sw, 134]];
  const hand = fly ? [100, 52] : hit ? [20, 60] : press ? [92, 74] : l.item === 'phone' ? [72, 58] : l.item === 'coffee' ? [76, 86] : [62 - sw * 0.6, 102];
  const back = fly ? [8, 34] : hit ? [14, 76] : press ? [86, 66] : [38 + sw * 0.6, 100];
  // 맞는 순간엔 상체가 뒤로 꺾인다
  const lean = hit ? `transform="rotate(-14 52 104)"` : '';
  const parts: string[] = [];
  if (!fly) parts.push(`<ellipse cx="51" cy="136" rx="28" ry="4" fill="#000" opacity=".18"/>`);
  if (l.item === 'backpack') parts.push(`<rect x="14" y="60" width="24" height="46" rx="8" fill="#f0a830" stroke="${INK}" stroke-width="3"/>`);
  feet.forEach(([fx, fy], i) => parts.push(limb(i ? 58 : 44, 104, fx, fy - 4, l.pants, 11) + `<ellipse cx="${fx + 4}" cy="${fy - 1}" rx="9" ry="4.5" fill="${l.shoes}" stroke="${INK}" stroke-width="2.5"/>`));
  const upper: string[] = [];
  upper.push(limb(40, 70, back[0], back[1], l.shade) + `<circle cx="${back[0]}" cy="${back[1]}" r="5.5" fill="${l.skin}" stroke="${INK}" stroke-width="2.5"/>`);
  const TD = 'M30 66 Q30 58 40 58 L64 58 Q74 58 74 66 L76 108 Q52 114 28 108 Z';
  upper.push(`<path d="${TD}" fill="${l.top}"/><path d="M30 66 Q30 60 36 59 L34 110 Q30 109 28 108 Z" fill="${l.shade}"/>` + torsoShade(TD, l.top, 96));
  if (l.tie) upper.push(`<path d="M46 58 L52 66 L58 58 Z" fill="#f4f4f4" stroke="${INK}" stroke-width="2"/><path d="M50 64 L54 64 L56 86 L52 92 L48 86 Z" fill="${l.tie}" stroke="${INK}" stroke-width="2"/>`);
  if (l.hairStyle === 'hood') upper.push(`<path d="M40 60 Q52 70 64 60" stroke="${INK}" stroke-width="2.5" fill="none"/>`);
  if (l.hairStyle === 'perm') upper.push(`<path d="M52 58 L52 108" stroke="${INK}" stroke-width="2" stroke-dasharray="3 3"/>`);
  // 머리를 키워 표정이 작은 화면에서도 읽히게 (목 기준 1.18배)
  const hs = hit ? 'translate(52 60) scale(1.3 1.06) translate(-52 -60)' : 'translate(52 60) scale(1.18) translate(-52 -60)';
  upper.push(`<g transform="${hs}">`);
  upper.push(`<circle cx="36" cy="42" r="5" fill="${dark(l.skin, 0.9)}" stroke="${INK}" stroke-width="2.5"/>` + head(52, 38, 24, l.skin, 5) + `<ellipse cx="72" cy="47" rx="5" ry="3" fill="#ff8f8f" opacity=".45"/>`);
  upper.push(hair(l)!, face(pose, l));
  upper.push(`</g>`);
  const holding = !fly && !hit;
  if (l.item === 'briefcase' && holding) upper.push(`<rect x="${hand[0] - 4}" y="${hand[1] + 2}" width="26" height="18" rx="3" fill="#7a4a2a" stroke="${INK}" stroke-width="3"/>`);
  if (l.item === 'bag' && holding) upper.push(`<path d="M${hand[0] - 6} ${hand[1] + 2} h22 l-3 22 h-16 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>`);
  upper.push(limb(60, 70, hand[0], hand[1], l.top) + `<circle cx="${hand[0]}" cy="${hand[1]}" r="6" fill="${l.skin}" stroke="${INK}" stroke-width="2.5"/>`);
  if (l.item === 'phone' && holding) upper.push(`<rect x="${hand[0] - 2}" y="${hand[1] - 16}" width="10" height="16" rx="2" fill="#22242c" stroke="${INK}" stroke-width="2"/>`);
  if (l.item === 'coffee' && holding) upper.push(`<path d="M${hand[0] - 5} ${hand[1] - 18} h14 l-2 18 h-10 Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><rect x="${hand[0] - 5}" y="${hand[1] - 12}" width="14" height="6" fill="#3d7a5a"/>`);
  parts.push(`<g ${lean}>${upper.join('')}</g>`);
  const v = P_VIEW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${v.w * scale}" height="${v.h * scale}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}">${parts.join('')}</svg>`;
}

// ── 주인공 ──
export type HPose = 'idle' | 'windup' | 'punch' | 'charge' | 'spinF' | 'spinB' | 'finish';
export const H_POSES: HPose[] = ['idle', 'windup', 'punch', 'charge', 'spinF', 'spinB', 'finish'];
export const H_VIEW = { x: -30, y: -14, w: 180, h: 178 };
const SKIN = '#f6cfa6';

function fist(x: number, y: number, r = 9) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${SKIN}" stroke="${INK}" stroke-width="3"/><path d="M${x - r * 0.5} ${y - r * 0.3} h${r}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
}
function arm(sx: number, sy: number, hx: number, hy: number, r = 9) {
  const mx = (sx + hx) / 2, my = (sy + hy) / 2;
  return limb(sx, sy, mx, my, '#ffffff', 12) + limb(mx, my, hx, hy, SKIN, 9) + fist(hx, hy, r);
}

export function heroSVG(pose: HPose, scale = 2) {
  const crouch = pose === 'charge' || pose === 'windup' ? 6 : pose === 'finish' ? 3 : 0;
  const wide = pose === 'charge' || pose === 'finish';
  let front: [number, number] = [78, 72], back: [number, number] = [44, 74], fr = 10;
  if (pose === 'windup') { front = [70, 88]; back = [50, 70]; }
  if (pose === 'punch') { front = [128, 66]; back = [44, 84]; fr = 14; }
  if (pose === 'charge') { front = [72, 94]; back = [48, 94]; fr = 12; }
  if (pose === 'spinF' || pose === 'spinB') { front = [134, 68]; back = [-14, 68]; fr = 12; }
  if (pose === 'finish') { front = [96, 12]; back = [40, 84]; fr = 13; }
  const isBack = pose === 'spinB';
  const p: string[] = [];
  p.push(`<ellipse cx="60" cy="146" rx="36" ry="5" fill="#000" opacity=".22"/>`);
  p.push(`<g transform="translate(0 ${crouch})">`);
  p.push(limb(50, 108, wide ? 36 : 46, 138 - crouch, '#2d3550', 13) + limb(70, 108, wide ? 84 : 74, 138 - crouch, '#2d3550', 13));
  p.push(`<ellipse cx="${wide ? 34 : 44}" cy="${141 - crouch}" rx="10" ry="5" fill="#1a1a1f" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${wide ? 86 : 76}" cy="${141 - crouch}" rx="10" ry="5" fill="#1a1a1f" stroke="${INK}" stroke-width="2.5"/>`);
  if (!isBack) p.push(arm(42, 68, back[0], back[1], fr));
  p.push(`<path d="M36 66 Q36 56 48 56 L72 56 Q84 56 84 66 L86 110 Q60 116 34 110 Z" fill="#fff"/>${torsoShade('M36 66 Q36 56 48 56 L72 56 Q84 56 84 66 L86 110 Q60 116 34 110 Z', '#e9edf5', 92)}<path d="M36 66 Q36 58 42 57 L40 112 Q36 111 34 110 Z" fill="#d9dee8"/><path d="M34 104 Q60 110 86 104 L86 110 Q60 116 34 110 Z" fill="#3a3a44"/>`);
  if (!isBack) {
    p.push(`<path d="M54 58 L60 64 L66 58" fill="none" stroke="${INK}" stroke-width="2"/><path d="M58 64 L63 64 L68 84 L63 92 L57 82 Z" fill="#d6332c" stroke="${INK}" stroke-width="2" transform="rotate(10 60 64)"/>`);
    p.push(`<path d="M48 58 L54 86 M72 58 L66 86" stroke="#2f6fd6" stroke-width="2.5"/><rect x="52" y="84" width="16" height="12" rx="2" fill="#fff" stroke="${INK}" stroke-width="2"/><rect x="55" y="87" width="5" height="6" fill="#9ab"/>`);
  } else {
    p.push(`<path d="M60 58 L60 108" stroke="#c9ced8" stroke-width="2"/>`);
  }
  // 머리 (1.12배, 목 기준)
  p.push(`<g transform="translate(60 58) scale(1.12) translate(-60 -58)">`);
  p.push(head(60, 34, 25, SKIN, isBack ? 0 : 4));
  if (isBack) {
    p.push(`<path d="M35 36 Q34 6 60 8 Q86 8 85 36 Q84 52 60 56 Q36 52 35 36 Z" fill="#1f1b20" stroke="${INK}" stroke-width="2.5"/><path d="M35 26 Q60 16 85 26 L85 32 Q60 22 35 32 Z" fill="#d6332c" stroke="${INK}" stroke-width="2"/><path d="M58 28 l-8 16 l12 -6 Z" fill="#d6332c" stroke="${INK}" stroke-width="2"/>`);
  } else {
    p.push(`<path d="M35 30 Q36 6 60 8 Q86 8 85 30 Q76 18 62 20 Q54 14 46 22 Q40 24 35 30 Z" fill="#1f1b20" stroke="${INK}" stroke-width="2.5"/><path d="M35 26 Q60 16 85 26 L85 32 Q60 22 35 32 Z" fill="#d6332c" stroke="${INK}" stroke-width="2"/><path d="M85 28 l14 -8 l-2 12 Z" fill="#d6332c" stroke="${INK}" stroke-width="2"/>`);
    p.push(`<path d="M45 33 l10 5 M75 33 l-10 5" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`);
    if (pose === 'idle') {
      p.push(`<circle cx="51" cy="42" r="3" fill="${INK}"/><circle cx="69" cy="42" r="3" fill="${INK}"/><path d="M54 51 q6 -3 12 0" stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"/>`);
    } else {
      p.push(`<path d="M47 41 l7 2 M73 41 l-7 2" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M50 47 Q60 62 70 47 Z" fill="#7a2230" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M52 48 h16" stroke="#fff" stroke-width="2.5"/>`);
    }
  }
  p.push(`</g>`);
  if (isBack) p.push(arm(42, 68, back[0], back[1], fr));
  p.push(arm(78, 68, front[0], front[1], fr));
  p.push(`</g>`);
  const v = H_VIEW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${v.w * scale}" height="${v.h * scale}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}">${p.join('')}</svg>`;
}

// ── 이펙트 ──
export function sparkSVG() {
  // 만화식 타격 스파크
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 ? 34 : 96 - (i % 4) * 14;
    pts.push(`${100 + Math.cos(a) * r},${100 + Math.sin(a) * r}`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><polygon points="${pts.join(' ')}" fill="#fff6a8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="100" r="24" fill="#fff"/></svg>`;
}
export const dotSVG = (c: string, r = 16) => `<svg xmlns="http://www.w3.org/2000/svg" width="${r * 2}" height="${r * 2}"><circle cx="${r}" cy="${r}" r="${r - 1}" fill="${c}"/></svg>`;
export const ringSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><circle cx="200" cy="200" r="180" fill="none" stroke="#fff" stroke-width="22"/><circle cx="200" cy="200" r="180" fill="none" stroke="#ffd23a" stroke-width="8"/></svg>`;
export const streakSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="16"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect x="0" y="4" width="120" height="8" rx="4" fill="url(#g)"/></svg>`;
export const starSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><path d="M20 2 L25 15 L38 15 L27 23 L31 37 L20 29 L9 37 L13 23 L2 15 L15 15 Z" fill="#ffd23a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
export const arcSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><path d="M200 30 A170 170 0 0 1 370 200" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round" opacity=".9"/><path d="M200 60 A140 140 0 0 1 340 200" fill="none" stroke="#9fe8ff" stroke-width="10" stroke-linecap="round"/></svg>`;
export const paperSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="56"><path d="M3 3 h28 l10 10 v40 h-38 Z" fill="#ffffff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M31 3 v10 h10" fill="#e3e6ec" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 22 h22 M10 30 h24 M10 38 h18" stroke="#9aa3b2" stroke-width="3" stroke-linecap="round"/><rect x="24" y="42" width="12" height="7" rx="1" fill="none" stroke="#d6332c" stroke-width="2"/></svg>`;
