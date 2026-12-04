import { Line } from 'react-native-svg';

export const INK = '#1d1a24';

// 외곽선 있는 팔다리: 굵은 잉크 선 위에 색 선
export function Limb({ x1, y1, x2, y2, color, w = 9 }: { x1: number; y1: number; x2: number; y2: number; color: string; w?: number }) {
  return (
    <>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={w + 5} strokeLinecap="round" />
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeLinecap="round" />
    </>
  );
}
