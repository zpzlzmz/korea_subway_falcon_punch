import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { INK, Limb } from './parts';

export type PassengerPose = 'walk' | 'press' | 'fly';

type Look = {
  name: string;
  skin: string;
  hair: string;
  hairStyle: 'bald' | 'slick' | 'perm' | 'bob' | 'hood';
  top: string;
  shade: string;
  pants: string;
  shoes: string;
  item: 'briefcase' | 'backpack' | 'phone' | 'bag' | 'coffee';
  glasses?: boolean;
  tie?: string;
};

// 오리지널 출근길 인물 5종
export const LOOKS: Look[] = [
  { name: '부장님', skin: '#f1c39b', hair: '#3b3330', hairStyle: 'bald', top: '#5d6470', shade: '#474d58', pants: '#3f444d', shoes: '#2a2420', item: 'briefcase', glasses: true, tie: '#b8322f' },
  { name: '대학생', skin: '#f5cfa8', hair: '#22202a', hairStyle: 'hood', top: '#3e8f6e', shade: '#2f7257', pants: '#3a4a6b', shoes: '#f2f2f2', item: 'backpack' },
  { name: '폰 보는 대리', skin: '#ecbd94', hair: '#1c1a22', hairStyle: 'slick', top: '#2c3e66', shade: '#22314f', pants: '#2c3e66', shoes: '#1d1a1a', item: 'phone', tie: '#e0a43a' },
  { name: '등산복 아주머니', skin: '#e8b48c', hair: '#4a2e2a', hairStyle: 'perm', top: '#a03cc8', shade: '#822fa4', pants: '#2f2f3a', shoes: '#d8473f', item: 'bag' },
  { name: '커피 든 신입', skin: '#f6d2b0', hair: '#5b3a26', hairStyle: 'bob', top: '#d9b98a', shade: '#bf9d6d', pants: '#2b2b33', shoes: '#6b3d2a', item: 'coffee' },
];

function Hair({ l }: { l: Look }) {
  switch (l.hairStyle) {
    case 'bald':
      return (
        <G>
          <Path d="M29 44 Q27 30 34 26 L36 40 Z" fill={l.hair} stroke={INK} strokeWidth={2.5} />
          <Path d="M44 17 Q52 14 62 17" stroke="#fff" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'slick':
      return <Path d="M27 42 Q24 12 54 11 Q80 12 78 32 Q66 20 48 24 Q36 27 33 46 Z" fill={l.hair} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />;
    case 'perm':
      return (
        <G stroke={INK} strokeWidth={2.5} fill={l.hair}>
          {[
            [32, 22], [42, 15], [54, 13], [66, 17], [74, 26], [28, 34], [30, 46],
          ].map(([x, y], i) => (
            <Circle key={i} cx={x} cy={y} r={9} />
          ))}
          {/* 선캡 */}
          <Path d="M40 22 L84 22 Q90 24 84 28 L44 28 Z" fill="#f2e14c" />
        </G>
      );
    case 'bob':
      return <Path d="M26 50 Q20 12 52 11 Q82 11 79 36 Q70 26 56 26 Q46 26 40 34 L38 60 Q28 60 26 50 Z" fill={l.hair} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />;
    case 'hood':
      return (
        <G>
          <Path d="M27 34 Q30 12 54 12 Q76 12 77 28 Q64 20 46 24 Q36 28 33 40 Z" fill={l.hair} stroke={INK} strokeWidth={2.5} />
          {/* 헤드폰 */}
          <Path d="M34 30 Q50 4 74 22" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
          <Rect x={30} y={32} width={10} height={16} rx={4} fill="#e8473f" stroke={INK} strokeWidth={2.5} />
        </G>
      );
  }
}

function Face({ pose, l }: { pose: PassengerPose; l: Look }) {
  if (pose === 'fly') {
    return (
      <G stroke={INK} strokeWidth={3} strokeLinecap="round">
        <Path d="M55 33 l7 7 M62 33 l-7 7" />
        <Path d="M66 33 l7 7 M73 33 l-7 7" />
        <Ellipse cx={66} cy={52} rx={6} ry={7} fill="#7a2230" strokeWidth={2.5} />
        <Path d="M62 56 Q66 60 70 56" stroke="#e86a7a" strokeWidth={3} />
      </G>
    );
  }
  if (pose === 'press') {
    return (
      <G stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none">
        <Path d="M55 34 l7 4 l-7 4" />
        <Path d="M74 34 l-7 4 l7 4" />
        <Path d="M58 52 q3 -3 6 0 q3 3 6 0 q3 -3 6 0" />
        <Ellipse cx={57} cy={46} rx={4} ry={2.5} fill="#f08a8a" stroke="none" opacity={0.8} />
        <Path d="M80 22 q4 6 0 9 q-4 -3 0 -9" fill="#8fd3ff" strokeWidth={2} />
      </G>
    );
  }
  const phone = l.item === 'phone';
  return (
    <G>
      {phone ? (
        <G stroke={INK} strokeWidth={3} strokeLinecap="round">
          <Path d="M55 40 h7 M66 40 h7" />
        </G>
      ) : (
        <G fill={INK}>
          <Ellipse cx={59} cy={38} rx={2.6} ry={3.4} />
          <Ellipse cx={70} cy={38} rx={2.6} ry={3.4} />
        </G>
      )}
      {/* 피곤한 눈썹 */}
      <Path d="M55 30 l8 2 M66 32 l8 -2" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <Path d="M62 51 h8" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      {l.glasses && (
        <G stroke={INK} strokeWidth={2} fill="#ffffff" fillOpacity={0.25}>
          <Rect x={53} y={33} width={11} height={9} rx={3} />
          <Rect x={65} y={33} width={11} height={9} rx={3} />
        </G>
      )}
    </G>
  );
}

function PassengerArt({ look, pose, step, facing }: { look: number; pose: PassengerPose; step: number; facing: 1 | -1 }) {
  const l = LOOKS[look];
  const fly = pose === 'fly';
  const press = pose === 'press';
  // 다리: 걷기 단계(-1, 0, 1)에 따라 앞뒤로
  const sw = fly ? 0 : step * 9;
  const feet = fly
    ? [[26, 126], [76, 120]]
    : [[44 + sw, 134], [58 - sw, 134]];
  // 앞팔 손 위치
  const hand = fly ? [84, 14] : press ? [92, 74] : l.item === 'phone' ? [72, 58] : l.item === 'coffee' ? [76, 86] : [62 - sw * 0.6, 102];
  const backHand = fly ? [18, 20] : press ? [86, 66] : [38 + sw * 0.6, 100];

  return (
    <Svg width="100%" height="100%" viewBox="-15 -10 130 155">
      <G transform={facing === -1 ? 'translate(100 0) scale(-1 1)' : undefined}>
        {/* 그림자 */}
        {!fly && <Ellipse cx={51} cy={136} rx={28} ry={4} fill="#000" opacity={0.18} />}
        {l.item === 'backpack' && <Rect x={14} y={60} width={24} height={46} rx={8} fill="#f0a830" stroke={INK} strokeWidth={3} />}
        {/* 뒷팔 */}
        <Limb x1={40} y1={70} x2={backHand[0]} y2={backHand[1]} color={l.shade} />
        <Circle cx={backHand[0]} cy={backHand[1]} r={5.5} fill={l.skin} stroke={INK} strokeWidth={2.5} />
        {/* 다리 */}
        {feet.map(([fx, fy], i) => (
          <G key={i}>
            <Limb x1={i ? 58 : 44} y1={104} x2={fx} y2={fy - 4} color={l.pants} w={11} />
            <Ellipse cx={fx + 4} cy={fy - 1} rx={9} ry={4.5} fill={l.shoes} stroke={INK} strokeWidth={2.5} />
          </G>
        ))}
        {/* 몸통 */}
        <Path d="M30 66 Q30 58 40 58 L64 58 Q74 58 74 66 L76 108 Q52 114 28 108 Z" fill={l.top} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M30 66 Q30 60 36 59 L34 110 Q30 109 28 108 Z" fill={l.shade} />
        {l.tie && (
          <G>
            <Path d="M46 58 L52 66 L58 58 Z" fill="#f4f4f4" stroke={INK} strokeWidth={2} />
            <Path d="M50 64 L54 64 L56 86 L52 92 L48 86 Z" fill={l.tie} stroke={INK} strokeWidth={2} />
          </G>
        )}
        {l.hairStyle === 'hood' && <Path d="M40 60 Q52 70 64 60" stroke={INK} strokeWidth={2.5} fill="none" />}
        {l.hairStyle === 'perm' && <Path d="M52 58 L52 108" stroke={INK} strokeWidth={2} strokeDasharray="3 3" />}
        {/* 머리 */}
        <Circle cx={52} cy={38} r={24} fill={l.skin} stroke={INK} strokeWidth={3} />
        <Circle cx={36} cy={42} r={5} fill={l.skin} stroke={INK} strokeWidth={2.5} />
        <Hair l={l} />
        <Face pose={pose} l={l} />
        {/* 소지품 */}
        {l.item === 'briefcase' && !fly && <Rect x={hand[0] - 4} y={hand[1] + 2} width={26} height={18} rx={3} fill="#7a4a2a" stroke={INK} strokeWidth={3} />}
        {l.item === 'bag' && !fly && <Path d={`M${hand[0] - 6} ${hand[1] + 2} h22 l-3 22 h-16 Z`} fill="#fff" stroke={INK} strokeWidth={3} />}
        {/* 앞팔 */}
        <Limb x1={60} y1={70} x2={hand[0]} y2={hand[1]} color={l.top} />
        <Circle cx={hand[0]} cy={hand[1]} r={6} fill={l.skin} stroke={INK} strokeWidth={2.5} />
        {l.item === 'phone' && !fly && <Rect x={hand[0] - 2} y={hand[1] - 16} width={10} height={16} rx={2} fill="#22242c" stroke={INK} strokeWidth={2} />}
        {l.item === 'coffee' && !fly && (
          <G>
            <Path d={`M${hand[0] - 5} ${hand[1] - 18} h14 l-2 18 h-10 Z`} fill="#fff" stroke={INK} strokeWidth={2.5} />
            <Rect x={hand[0] - 5} y={hand[1] - 12} width={14} height={6} fill="#3d7a5a" />
          </G>
        )}
        {l.item === 'coffee' && fly && (
          <G>
            <Circle cx={92} cy={6} r={4} fill="#6b4226" />
            <Circle cx={80} cy={2} r={3} fill="#6b4226" />
          </G>
        )}
      </G>
    </Svg>
  );
}

export default memo(PassengerArt);
