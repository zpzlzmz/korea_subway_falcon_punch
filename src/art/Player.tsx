import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { INK, Limb } from './parts';

export type PlayerPose = 'idle' | 'punch' | 'charge' | 'charged' | 'whirl';

const SKIN = '#f6cfa6';
const SHIRT = '#ffffff';
const SHIRT_SHADE = '#d9dee8';
const PANTS = '#2d3550';

function Fist({ x, y, r = 9, glow }: { x: number; y: number; r?: number; glow?: boolean }) {
  return (
    <G>
      {glow && <Circle cx={x} cy={y} r={r + 8} fill="#ffcf3a" opacity={0.55} />}
      <Circle cx={x} cy={y} r={r} fill={SKIN} stroke={INK} strokeWidth={3} />
      <Path d={`M${x - r * 0.5} ${y - r * 0.3} h${r}`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </G>
  );
}

// 주인공: 소매 걷은 와이셔츠, 풀어헤친 넥타이, 사원증. 정면.
function PlayerArt({ pose, dir }: { pose: PlayerPose; dir: 1 | -1 }) {
  const punching = pose === 'punch';
  const charging = pose === 'charge' || pose === 'charged';
  const whirl = pose === 'whirl';
  const crouch = charging ? 6 : 0;
  // 주먹 위치 (정면 기준, dir=1 오른쪽)
  let front: [number, number] = [78, 74];
  let back: [number, number] = [44, 76];
  if (punching) {
    front = [60 + dir * 56, 68];
    back = [60 - dir * 14, 80];
  } else if (charging) {
    front = [74, 92];
    back = [46, 92];
  } else if (whirl) {
    front = [116, 70];
    back = [4, 70];
  }
  const fistR = pose === 'charged' ? 12 : charging ? 10 : 9;

  return (
    <Svg width="100%" height="100%" viewBox="-24 -12 168 174">
      <Ellipse cx={60} cy={146} rx={34} ry={4.5} fill="#000" opacity={0.2} />
      {charging && (
        <G opacity={pose === 'charged' ? 0.9 : 0.5}>
          {[...Array(8)].map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <Path
                key={i}
                d={`M${60 + Math.cos(a) * 44} ${80 + Math.sin(a) * 56} L${60 + Math.cos(a) * 58} ${80 + Math.sin(a) * 72}`}
                stroke={pose === 'charged' ? '#ff3b2f' : '#ffb000'}
                strokeWidth={4}
                strokeLinecap="round"
              />
            );
          })}
        </G>
      )}
      <G transform={`translate(0 ${crouch})`}>
        {/* 다리 */}
        <Limb x1={50} y1={108} x2={charging ? 38 : 46} y2={138 - crouch} color={PANTS} w={13} />
        <Limb x1={70} y1={108} x2={charging ? 82 : 74} y2={138 - crouch} color={PANTS} w={13} />
        <Ellipse cx={charging ? 36 : 44} cy={141 - crouch} rx={10} ry={5} fill="#1a1a1f" stroke={INK} strokeWidth={2.5} />
        <Ellipse cx={charging ? 84 : 76} cy={141 - crouch} rx={10} ry={5} fill="#1a1a1f" stroke={INK} strokeWidth={2.5} />
        {/* 몸통 */}
        <Path d="M36 66 Q36 56 48 56 L72 56 Q84 56 84 66 L86 110 Q60 116 34 110 Z" fill={SHIRT} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M36 66 Q36 58 42 57 L40 112 Q36 111 34 110 Z" fill={SHIRT_SHADE} />
        <Path d="M34 104 Q60 110 86 104 L86 110 Q60 116 34 110 Z" fill="#3a3a44" />
        {/* 풀어헤친 넥타이 */}
        <Path d="M54 58 L60 64 L66 58" fill="none" stroke={INK} strokeWidth={2} />
        <Path d="M58 64 L63 64 L68 84 L63 92 L57 82 Z" fill="#d6332c" stroke={INK} strokeWidth={2} transform="rotate(10 60 64)" />
        {/* 사원증 */}
        <Path d="M48 58 L54 86 M72 58 L66 86" stroke="#2f6fd6" strokeWidth={2.5} />
        <Rect x={52} y={84} width={16} height={12} rx={2} fill="#fff" stroke={INK} strokeWidth={2} />
        <Rect x={55} y={87} width={5} height={6} fill="#9ab" />
        {/* 팔 (걷은 소매) */}
        <Limb x1={42} y1={68} x2={(42 + back[0]) / 2} y2={(68 + back[1]) / 2} color={SHIRT} w={12} />
        <Limb x1={(42 + back[0]) / 2} y1={(68 + back[1]) / 2} x2={back[0]} y2={back[1]} color={SKIN} w={9} />
        <Fist x={back[0]} y={back[1]} r={fistR} glow={pose === 'charged' || whirl} />
        {/* 머리 */}
        <Circle cx={60} cy={34} r={25} fill={SKIN} stroke={INK} strokeWidth={3} />
        <Path d="M35 30 Q36 6 60 8 Q86 8 85 30 Q76 18 62 20 Q54 14 46 22 Q40 24 35 30 Z" fill="#1f1b20" stroke={INK} strokeWidth={2.5} />
        {/* 머리띠 */}
        <Path d="M35 26 Q60 16 85 26 L85 32 Q60 22 35 32 Z" fill="#d6332c" stroke={INK} strokeWidth={2} />
        <Path d={`M85 28 l12 -6 l-2 10 Z`} fill="#d6332c" stroke={INK} strokeWidth={2} />
        {/* 얼굴 */}
        <Path d="M45 34 l10 4 M75 34 l-10 4" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        {charging || punching || whirl ? (
          <G>
            <Path d="M47 41 l7 2 M73 41 l-7 2" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
            <Path d="M51 48 Q60 60 69 48 Z" fill="#7a2230" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
            <Path d="M53 49 h14" stroke="#fff" strokeWidth={2.5} />
          </G>
        ) : (
          <G>
            <Circle cx={51} cy={42} r={3} fill={INK} />
            <Circle cx={69} cy={42} r={3} fill={INK} />
            <Path d="M54 51 h12" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          </G>
        )}
        {/* 앞팔 */}
        <Limb x1={78} y1={68} x2={(78 + front[0]) / 2} y2={(68 + front[1]) / 2} color={SHIRT} w={12} />
        <Limb x1={(78 + front[0]) / 2} y1={(68 + front[1]) / 2} x2={front[0]} y2={front[1]} color={SKIN} w={9} />
        <Fist x={front[0]} y={front[1]} r={punching ? 13 : fistR} glow={pose === 'charged' || whirl} />
        {punching && (
          <G stroke={INK} strokeWidth={2.5} strokeLinecap="round">
            <Path d={`M${front[0] - dir * 30} ${front[1] - 12} h${-dir * 16}`} />
            <Path d={`M${front[0] - dir * 34} ${front[1]} h${-dir * 20}`} />
            <Path d={`M${front[0] - dir * 30} ${front[1] + 12} h${-dir * 16}`} />
          </G>
        )}
      </G>
    </Svg>
  );
}

export default memo(PlayerArt);
