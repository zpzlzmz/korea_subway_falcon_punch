import { memo } from 'react';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { INK } from './parts';

const LINE2 = '#2fb24a'; // 2호선 초록
const ADS = ['칼퇴 보험 가입 문의', '월요일 반품 받습니다', '점심 메뉴 결정 대행', '퇴사 학원 수강생 모집', '야근 없는 회사 구함'];

// 움직이지 않는 객실 부분
const Static = memo(function Static({ w, h, floorY }: { w: number; h: number; floorY: number }) {
  const adY = floorY - 340;
  const winTop = floorY - 250;
  const winH = 110;
  const adCount = Math.max(2, Math.floor(w / 130));
  const adW = (w - 40) / adCount - 10;
  const seatY = winTop + winH + 26;
  return (
    <G>
      <Defs>
        <LinearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#f3f1ea" />
          <Stop offset="1" stopColor="#dcd9cf" />
        </LinearGradient>
        <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8f8a7e" />
          <Stop offset="1" stopColor="#6c675d" />
        </LinearGradient>
        <LinearGradient id="seat" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4f79c4" />
          <Stop offset="1" stopColor="#3a5d9c" />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={floorY + 40} fill="url(#wall)" />
      {/* 천장 조명 */}
      <Rect x={0} y={adY - 40} width={w} height={14} fill="#fffef6" />
      <Rect x={0} y={adY - 26} width={w} height={3} fill="#c9c5b8" />
      {/* 광고판 */}
      {Array.from({ length: adCount }).map((_, i) => {
        const x = 20 + i * (adW + 10) + 5;
        const ad = ADS[i % ADS.length];
        return (
          <G key={i}>
            <Rect x={x} y={adY} width={adW} height={40} rx={4} fill="#fff" stroke="#b9b4a6" strokeWidth={2} />
            <Rect x={x} y={adY} width={8} height={40} fill={['#ff6b2c', '#2f6fd6', LINE2, '#d6332c', '#a03cc8'][i % 5]} />
            <SvgText x={x + 14} y={adY + 25} fontSize={Math.min(13, (adW - 22) / ad.length)} fontWeight="700" fill="#333">
              {ad}
            </SvgText>
          </G>
        );
      })}
      {/* 선반 + 손잡이 봉 */}
      <Rect x={0} y={adY + 52} width={w} height={6} rx={3} fill="#b8bcc2" stroke="#8d9198" strokeWidth={1} />
      {/* 2호선 띠 */}
      <Rect x={0} y={winTop - 18} width={w} height={8} fill={LINE2} />
      {/* 좌석 */}
      <Rect x={36} y={seatY} width={w - 72} height={30} rx={8} fill="url(#seat)" stroke={INK} strokeWidth={2} />
      <Rect x={w - 36 - 70} y={seatY} width={70} height={30} rx={8} fill="#f08cb0" stroke={INK} strokeWidth={2} />
      <Rect x={36} y={seatY + 30} width={w - 72} height={24} fill="#b9b6ad" />
      {/* 바닥 */}
      <Rect x={0} y={floorY + 40} width={w} height={h - floorY - 40} fill="url(#floor)" />
      {Array.from({ length: 9 }).map((_, i) => (
        <Line key={i} x1={w / 2 + (i - 4) * 40} y1={floorY + 40} x2={w / 2 + (i - 4) * 140} y2={h} stroke="#5d5950" strokeWidth={1.5} opacity={0.5} />
      ))}
      <Rect x={0} y={floorY + 40} width={w} height={5} fill="#5d5950" />
    </G>
  );
});

function Background({
  w,
  h,
  floorY,
  t,
  door,
  boss,
  station,
  riding,
}: {
  w: number;
  h: number;
  floorY: number;
  t: number;
  door: number;
  boss: boolean;
  station: string;
  riding: boolean;
}) {
  const winTop = floorY - 250;
  const winH = 110;
  const windows = Math.max(2, Math.floor((w - 80) / 140));
  const winW = Math.min(120, (w - 80) / windows - 20);
  const strapTop = floorY - 282;
  const sway = Math.sin(t * 3) * (riding ? 6 : 2);
  const doorW = 34;
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Static w={w} h={h} floorY={floorY} />
      {/* 창문: 달릴 땐 터널, 정차 중엔 승강장 + 역 이름 */}
      {Array.from({ length: windows }).map((_, i) => {
        const x = 40 + i * ((w - 80) / windows) + 10;
        return (
          <G key={i}>
            <Rect x={x} y={winTop} width={winW} height={winH} rx={14} fill={riding ? '#1d2532' : boss ? '#f4d2c8' : '#e9e4d2'} stroke="#9aa1a8" strokeWidth={6} />
            {riding ? (
              [0, 1, 2].map((k) => {
                const lx = x + 8 + ((((t * 520 + k * 70 + i * 40) % (winW + 60)) + winW + 60) % (winW + 60)) - 30;
                return lx > x + 6 && lx < x + winW - 30 ? <Rect key={k} x={lx} y={winTop + 20 + k * 28} width={26} height={4} rx={2} fill="#ffd77a" opacity={0.8} /> : null;
              })
            ) : (
              <G>
                <Rect x={x + 6} y={winTop + 60} width={winW - 12} height={44} fill={boss ? '#d9a99c' : '#cfc8b0'} />
                {i === 0 || i === windows - 1 ? (
                  <G>
                    <Rect x={x + winW / 2 - 40} y={winTop + 18} width={80} height={26} rx={13} fill="#fff" stroke={LINE2} strokeWidth={3} />
                    <Circle cx={x + winW / 2 - 28} cy={winTop + 31} r={9} fill={LINE2} />
                    <SvgText x={x + winW / 2 - 28} y={winTop + 35} fontSize={11} fontWeight="900" fill="#fff" textAnchor="middle">
                      2
                    </SvgText>
                    <SvgText x={x + winW / 2 + 6} y={winTop + 36} fontSize={13} fontWeight="900" fill="#222" textAnchor="middle">
                      {station}
                    </SvgText>
                  </G>
                ) : (
                  // 승강장에서 기다리는 사람들 실루엣
                  [0, 1, 2, 3].map((k) => (
                    <G key={k} opacity={0.55}>
                      <Circle cx={x + 18 + k * (winW - 30) / 3} cy={winTop + 58} r={8} fill="#3b3f4a" />
                      <Rect x={x + 10 + k * (winW - 30) / 3} y={winTop + 66} width={16} height={30} rx={6} fill="#3b3f4a" />
                    </G>
                  ))
                )}
              </G>
            )}
          </G>
        );
      })}
      {/* 손잡이 */}
      {Array.from({ length: Math.floor(w / 48) }).map((_, i) => {
        const x = 24 + i * 48;
        return (
          <G key={i} transform={`rotate(${sway * (i % 2 ? 1 : 0.7)} ${x} ${strapTop})`}>
            <Line x1={x} y1={strapTop} x2={x} y2={strapTop + 26} stroke="#d8d4c8" strokeWidth={5} />
            <Path d={`M${x - 9} ${strapTop + 26} h18 l-9 18 Z`} fill="none" stroke="#f2a33a" strokeWidth={4} strokeLinejoin="round" />
          </G>
        );
      })}
      {/* 기둥 */}
      {[0.22, 0.78].map((f) => (
        <G key={f}>
          <Rect x={w * f - 5} y={floorY - 300} width={10} height={340} fill="#e8c34a" stroke="#b8932a" strokeWidth={1.5} />
          <Rect x={w * f - 2} y={floorY - 300} width={3} height={340} fill="#fff3b8" opacity={0.7} />
        </G>
      ))}
      {/* 양쪽 문 */}
      {[0, w - doorW].map((x, i) => (
        <G key={x}>
          <Rect x={x} y={floorY - 250} width={doorW} height={290} fill={boss ? '#ffb3a0' : '#fff2b8'} opacity={door} />
          <Rect
            x={i === 0 ? x - doorW * door * 0.9 : x + doorW * door * 0.9}
            y={floorY - 250}
            width={doorW}
            height={290}
            fill="#c4cad0"
            stroke="#8d949b"
            strokeWidth={2}
          />
          <Rect x={(i === 0 ? x - doorW * door * 0.9 : x + doorW * door * 0.9) + 7} y={floorY - 220} width={doorW - 14} height={90} rx={6} fill="#2a3240" opacity={0.85} />
        </G>
      ))}
    </Svg>
  );
}

export default Background;
