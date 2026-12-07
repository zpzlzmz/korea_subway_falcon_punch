import { INK } from './art';

export const W = 720;
// 세로 길이는 화면 비율에 맞춘다 (19.5:9 폰에서 위아래 검은 띠 없이 꽉 차게)
export const H = Math.round(Math.min(1600, Math.max(1280, (W * window.innerHeight) / Math.max(1, window.innerWidth))));
export const FLOOR = H - 190; // 발 위치 (화면 구성 개편: 바닥 쪽으로 내림)
export const LINE2 = '#2fb24a';
// 객실 내부는 바닥 기준으로 배치하고, 화면이 길면 남는 위쪽은 천장으로 채운다
export const DY = FLOOR - 1010;
const ADS = ['칼퇴 보험 상담', '월요일 반품 접수', '점심 메뉴 대행', '퇴사 학원 모집'];
// AI 생성 배경(768x1376)을 가로 720에 맞춰 바닥 기준으로 붙인다
export const BG_S = 720 / 768;
export const BG_TOP = H - 1376 * BG_S; // 배경 이미지 윗변의 월드 y
export const WIN = { top: BG_TOP + 596 * BG_S, h: 196 * BG_S, xs: [186 * BG_S, 400 * BG_S], w: 182 * BG_S };
const AD_TEXT = ['칼퇴 보험 상담', '월요일 반품 접수', '점심 메뉴 대행'];
export function addBg(scene: any, depth = -100) {
  if (BG_TOP > 0) scene.add.rectangle(0, 0, W, BG_TOP + 4, 0xe9e2d2).setOrigin(0).setDepth(depth);
  scene.add.image(0, BG_TOP, 'bg').setOrigin(0).setScale(BG_S).setDepth(depth);
  [187, 383, 581].forEach((x, i) => scene.add.text(x * BG_S, BG_TOP + 443 * BG_S, AD_TEXT[i], { fontFamily: '"Noto Sans KR", sans-serif', fontSize: '19px', fontStyle: '900', color: '#3a3a44' }).setOrigin(0.5).setDepth(depth + 1));
}

export function bgSVG() {
  const p: string[] = [];
  p.push(`<defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5f2ea"/><stop offset="1" stop-color="#d9d5ca"/></linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#97907f"/><stop offset="1" stop-color="#5e594f"/></linearGradient>
    <linearGradient id="seat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5683d0"/><stop offset="1" stop-color="#3a5d9c"/></linearGradient>
    <linearGradient id="pole" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c79a2a"/><stop offset=".4" stop-color="#ffe9a0"/><stop offset="1" stop-color="#b8892a"/></linearGradient>
    <radialGradient id="vig" cx=".5" cy=".55" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
  </defs>`);
  p.push(`<rect width="${W}" height="${H}" fill="#2a2d35"/>`);
  // 천장 (화면이 길수록 넓어짐): 조명 띠 + 에어컨 그릴
  p.push(`<rect y="230" width="${W}" height="${DY + 40}" fill="#e7e3d8"/>`);
  for (let y = 250; y < 230 + DY - 10; y += 120) {
    p.push(`<rect x="60" y="${y}" width="${W - 120}" height="26" rx="13" fill="#fffef6" stroke="#cfcab9" stroke-width="3"/><rect x="60" y="${y + 26}" width="${W - 120}" height="30" fill="#fffde8" opacity=".35"/>`);
    p.push(`<rect x="250" y="${y + 64}" width="220" height="30" rx="6" fill="#d3cfc3"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${262 + i * 34}" y="${y + 70}" width="24" height="18" rx="3" fill="#bdb8aa"/>`).join('')}`);
  }
  p.push(`<g transform="translate(0 ${DY})">`);
  p.push(`<rect y="230" width="${W}" height="${1010 + 40 - 230}" fill="url(#wall)"/>`);
  p.push(`<rect y="230" width="${W}" height="22" fill="#fffef4"/><rect y="252" width="${W}" height="4" fill="#c9c5b8"/>`);
  // 광고판
  ADS.slice(0, 3).forEach((ad, i) => {
    const x = 24 + i * 228;
    p.push(`<rect x="${x}" y="276" width="216" height="62" rx="6" fill="#fff" stroke="#b9b4a6" stroke-width="3"/><rect x="${x}" y="276" width="12" height="62" rx="3" fill="${['#ff6b2c', '#2f6fd6', LINE2][i]}"/><text x="${x + 24}" y="315" font-family="Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif" font-size="21" font-weight="800" fill="#333">${ad}</text>`);
  });
  p.push(`<rect y="356" width="${W}" height="9" rx="4" fill="#b8bcc2" stroke="#8d9198"/>`);
  p.push(`<rect y="${440 - 26}" width="${W}" height="12" fill="${LINE2}"/>`);
  // 창틀 (안쪽은 동적으로 그림)
  WIN.xs.forEach((x) => p.push(`<rect x="${x - 8}" y="${440 - 8}" width="${WIN.w + 16}" height="${WIN.h + 16}" rx="22" fill="#9aa1a8"/>`));
  // 좌석 + 임산부 배려석
  const sy = 440 + WIN.h + 34;
  p.push(`<rect x="52" y="${sy}" width="${W - 104}" height="46" rx="12" fill="url(#seat)" stroke="${INK}" stroke-width="3"/><rect x="${W - 52 - 110}" y="${sy}" width="110" height="46" rx="12" fill="#f08cb0" stroke="${INK}" stroke-width="3"/><rect x="52" y="${sy + 46}" width="${W - 104}" height="${1010 + 40 - sy - 46}" fill="#bdb9af"/><rect x="52" y="${sy + 46}" width="${W - 104}" height="8" fill="#a29e94"/>`);
  p.push(`</g>`);
  // 바닥
  p.push(`<rect y="${FLOOR + 40}" width="${W}" height="${H - FLOOR - 40}" fill="url(#floor)"/>`);
  for (let i = -6; i <= 6; i++) p.push(`<line x1="${W / 2 + i * 60}" y1="${FLOOR + 40}" x2="${W / 2 + i * 220}" y2="${H}" stroke="#4f4b43" stroke-width="2" opacity=".45"/>`);
  p.push(`<rect y="${FLOOR + 40}" width="${W}" height="8" fill="#4f4b43"/>`);
  // 기둥
  [150, 570].forEach((x) => p.push(`<rect x="${x - 8}" y="${365 + DY}" width="16" height="${FLOOR + 40 - 365 - DY}" fill="url(#pole)" stroke="#8a6a1a" stroke-width="1.5"/>`));
  p.push(`<rect width="${W}" height="${H}" fill="url(#vig)"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${p.join('')}</svg>`;
}

export const strapSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="80"><rect x="16" y="0" width="8" height="44" fill="#e0dccf"/><path d="M6 44 h28 l-14 28 Z" fill="none" stroke="#f2a33a" stroke-width="6" stroke-linejoin="round"/></svg>`;
export const doorSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="330"><rect x="1" y="1" width="58" height="328" fill="#c4cad0" stroke="#7d848b" stroke-width="2"/><rect x="10" y="30" width="40" height="130" rx="8" fill="#2a3240"/><rect x="10" y="300" width="40" height="8" fill="#f2c94c"/></svg>`;
