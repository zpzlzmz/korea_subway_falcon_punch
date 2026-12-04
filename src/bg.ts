import { INK } from './art';

export const W = 720;
export const H = 1280;
export const FLOOR = 1010; // 발 위치
export const LINE2 = '#2fb24a';
const ADS = ['칼퇴 보험 가입 문의', '월요일 반품 받습니다', '점심 메뉴 결정 대행', '퇴사 학원 수강생 모집'];
export const WIN = { top: 440, h: 170, xs: [70, 390], w: 260 };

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
  p.push(`<rect y="230" width="${W}" height="${FLOOR + 40 - 230}" fill="url(#wall)"/>`);
  // 천장 조명
  p.push(`<rect y="230" width="${W}" height="22" fill="#fffef4"/><rect y="252" width="${W}" height="4" fill="#c9c5b8"/>`);
  // 광고판
  ADS.slice(0, 3).forEach((ad, i) => {
    const x = 24 + i * 228;
    p.push(`<rect x="${x}" y="276" width="216" height="62" rx="6" fill="#fff" stroke="#b9b4a6" stroke-width="3"/><rect x="${x}" y="276" width="12" height="62" rx="3" fill="${['#ff6b2c', '#2f6fd6', LINE2][i]}"/><text x="${x + 24}" y="315" font-family="Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif" font-size="20" font-weight="800" fill="#333">${ad}</text>`);
  });
  p.push(`<rect y="356" width="${W}" height="9" rx="4" fill="#b8bcc2" stroke="#8d9198"/>`);
  p.push(`<rect y="${WIN.top - 26}" width="${W}" height="12" fill="${LINE2}"/>`);
  // 창틀 (안쪽은 동적으로 그림)
  WIN.xs.forEach((x) => p.push(`<rect x="${x - 8}" y="${WIN.top - 8}" width="${WIN.w + 16}" height="${WIN.h + 16}" rx="22" fill="#9aa1a8"/>`));
  // 좌석 + 임산부 배려석
  const sy = WIN.top + WIN.h + 34;
  p.push(`<rect x="52" y="${sy}" width="${W - 104}" height="46" rx="12" fill="url(#seat)" stroke="${INK}" stroke-width="3"/><rect x="${W - 52 - 110}" y="${sy}" width="110" height="46" rx="12" fill="#f08cb0" stroke="${INK}" stroke-width="3"/><rect x="52" y="${sy + 46}" width="${W - 104}" height="${FLOOR + 40 - sy - 46}" fill="#bdb9af"/><rect x="52" y="${sy + 46}" width="${W - 104}" height="8" fill="#a29e94"/>`);
  // 바닥
  p.push(`<rect y="${FLOOR + 40}" width="${W}" height="${H - FLOOR - 40}" fill="url(#floor)"/>`);
  for (let i = -6; i <= 6; i++) p.push(`<line x1="${W / 2 + i * 60}" y1="${FLOOR + 40}" x2="${W / 2 + i * 220}" y2="${H}" stroke="#4f4b43" stroke-width="2" opacity=".45"/>`);
  p.push(`<rect y="${FLOOR + 40}" width="${W}" height="8" fill="#4f4b43"/>`);
  // 기둥
  [150, 570].forEach((x) => p.push(`<rect x="${x - 8}" y="365" width="16" height="${FLOOR + 40 - 365}" fill="url(#pole)" stroke="#8a6a1a" stroke-width="1.5"/>`));
  p.push(`<rect width="${W}" height="${H}" fill="url(#vig)"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${p.join('')}</svg>`;
}

export const strapSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="80"><rect x="16" y="0" width="8" height="44" fill="#e0dccf"/><path d="M6 44 h28 l-14 28 Z" fill="none" stroke="#f2a33a" stroke-width="6" stroke-linejoin="round"/></svg>`;
export const doorSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="330"><rect x="1" y="1" width="58" height="328" fill="#c4cad0" stroke="#7d848b" stroke-width="2"/><rect x="10" y="30" width="40" height="130" rx="8" fill="#2a3240"/><rect x="10" y="300" width="40" height="8" fill="#f2c94c"/></svg>`;
