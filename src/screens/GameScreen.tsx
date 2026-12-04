import { useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { CONFIG, ROUTE } from '../game/config';
import { createGame, pressEnd, pressStart, startWhirl, update } from '../game/engine';
import { onHit, onMiss, onShock } from '../game/feedback';
import { GameResult, GameState, Passenger } from '../game/types';
import Background from '../art/Background';
import PassengerArt from '../art/Passenger';
import PlayerArt, { PlayerPose } from '../art/Player';

function PassengerView({ p, t }: { p: Passenger; t: number }) {
  const s = p.size;
  const pose = p.state === 'flying' ? 'fly' : p.pressing ? 'press' : 'walk';
  // 걷기 3프레임으로 양자화 → SVG 재렌더 최소화
  const step = pose === 'walk' ? Math.round(Math.sin(t * 9 + p.id)) : 0;
  return (
    <View
      style={{
        position: 'absolute',
        // 그림이 viewBox 밖으로 나가도 안 잘리게 여백 포함
        left: p.x - s * 0.65,
        top: p.y - s * 1.5 - (pose === 'walk' ? Math.abs(step) * 2 : 0),
        width: s * 1.3,
        height: s * 1.55,
        transform: [{ rotate: `${p.rot}deg` }],
      }}
    >
      <PassengerArt look={p.look} pose={pose} step={step} facing={p.facing} />
    </View>
  );
}

function Player({ x, y, punch, charge, whirl, t }: { x: number; y: number; punch: { t: number; dir: number }; charge: number; whirl: number; t: number }) {
  const w = 120;
  const h = 150;
  const pose: PlayerPose = whirl > 0 ? 'whirl' : charge >= 1 ? 'charged' : charge > 0 ? 'charge' : punch.t > 0 ? 'punch' : 'idle';
  const jitter = charge > 0 ? (Math.random() - 0.5) * charge * 5 : 0;
  return (
    <View
      style={{
        position: 'absolute',
        left: x - w / 2 - 24 + jitter,
        top: y - h - 12,
        width: w + 48,
        height: h + 24,
        transform: [{ scaleX: whirl > 0 ? Math.cos(t * 30) : 1 }, { scale: 1 + charge * 0.08 }],
      }}
    >
      <PlayerArt pose={pose} dir={punch.dir > 0 ? 1 : -1} />
    </View>
  );
}




type Popup = { id: number; x: number; y: number; text: string; age: number; big?: boolean };

export default function GameScreen({ onEnd }: { onEnd: (r: GameResult) => void }) {
  const game = useRef<GameState | null>(null);
  const popups = useRef<Popup[]>([]);
  const popId = useRef(0);
  const punch = useRef({ t: 0, dir: 1 });
  const hadHit = useRef(false);
  const ended = useRef(false);
  const [, setFrame] = useState(0);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const addPopup = (x: number, y: number, text: string, big = false) => {
    popups.current.push({ id: popId.current++, x, y, text, age: 0, big });
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!game.current) {
      game.current = createGame(width, height);
      setSize({ w: width, h: height });
    }
  };

  useEffect(() => {
    if (!size) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const g = game.current!;
      const hits = update(g, dt);
      if (hits.length) onHit();
      hits.forEach((h) => addPopup(h.x, h.y, h.text));
      punch.current.t = Math.max(0, punch.current.t - dt);
      popups.current = popups.current
        .map((p) => ({ ...p, age: p.age + dt }))
        .filter((p) => p.age < (p.big ? 1 : 0.6));
      setFrame((f) => (f + 1) % 1_000_000);
      if (g.over && !ended.current) {
        ended.current = true;
        setTimeout(
          () =>
            onEnd({
              score: g.score,
              reason: g.reason ?? 'arrived',
              station: ROUTE[g.station].name,
              stats: { ...g.stats },
            }),
          700,
        );
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size, onEnd]);

  const onPressIn = (e: GestureResponderEvent) => {
    const g = game.current;
    if (!g) return;
    const { locationX, locationY } = e.nativeEvent;
    const r = pressStart(g, locationX, locationY);
    hadHit.current = r.kind === 'hit';
    if (r.kind === 'hit') {
      onHit();
      punch.current = { t: 0.12, dir: r.passenger.x >= g.width / 2 ? 1 : -1 };
      addPopup(
        r.passenger.x,
        r.passenger.y - r.passenger.size,
        g.combo > 1 ? `+${r.gained}  ${g.combo}콤보` : `+${r.gained}`,
      );
    }
  };

  const onPressOut = () => {
    const g = game.current;
    if (!g) return;
    const r = pressEnd(g, hadHit.current);
    if (r.kind === 'shock') {
      onShock(r.count);
      punch.current = { t: 0.25, dir: punch.current.dir * -1 };
      if (r.count > 0)
        addPopup(g.width / 2, g.floorY - 230, r.count > 1 ? `${r.count}명 한방!  +${r.gained}` : `+${r.gained}`, true);
    } else if (!hadHit.current) onMiss();
  };

  const g = game.current;
  const sx = g ? (Math.random() - 0.5) * 2 * g.shake : 0;
  const sy = g ? (Math.random() - 0.5) * 2 * g.shake : 0;
  const cx = g ? g.width / 2 : 0;
  const chargeR = g ? 50 + g.charge * (g.width * CONFIG.shockRadius[1] - 50) : 0;

  return (
    <View style={styles.root}>
      <View
        style={[styles.field, { transform: [{ translateX: sx }, { translateY: sy }] }]}
        onLayout={onLayout}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onPressIn}
        onResponderRelease={onPressOut}
        onResponderTerminate={onPressOut}
      >
        {g && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Background
              w={g.width}
              h={g.height}
              floorY={g.floorY}
              t={g.time}
              door={g.doorOpen}
              boss={!!ROUTE[g.station].boss && g.phase !== 'ride'}
              station={ROUTE[g.station].name}
              riding={g.phase === 'ride'}
            />
            {g.charge > 0 && (
              <View
                style={[
                  styles.chargeRing,
                  {
                    left: cx - chargeR,
                    top: g.floorY - 60 - chargeR * 0.35,
                    width: chargeR * 2,
                    height: chargeR * 0.7,
                    borderRadius: chargeR,
                    opacity: 0.35 + g.charge * 0.6,
                    borderColor: g.charge >= 1 ? '#ff2d2d' : '#ffb000',
                  },
                ]}
              />
            )}
            {g.passengers.map((p) => (
              <PassengerView key={p.id} p={p} t={g.time} />
            ))}
            <Player x={cx} y={g.floorY + 14} punch={punch.current} charge={g.charge} whirl={g.whirl} t={g.time} />
            {g.shockwaves.map((w, i) => {
              const r = w.r * (0.4 + (w.t / 0.35) * 0.8);
              return (
                <View
                  key={i}
                  style={[
                    styles.shock,
                    { left: cx - r, top: g.floorY - 60 - r * 0.35, width: r * 2, height: r * 0.7, borderRadius: r, opacity: 1 - w.t / 0.35 },
                  ]}
                />
              );
            })}
            {popups.current.map((p) => (
              <Text
                key={p.id}
                style={[
                  p.big ? styles.popupBig : styles.popup,
                  { left: p.x - (p.big ? 150 : 60), top: p.y - p.age * (p.big ? 40 : 80), opacity: 1 - p.age / (p.big ? 1 : 0.6) },
                ]}
              >
                {p.text}
              </Text>
            ))}
            {g.flash > 0 && <View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: g.flash * 0.5 }]} />}
          </View>
        )}
      </View>

      {/* HUD */}
      <View pointerEvents="none" style={styles.hud}>
        <View style={styles.hudRow}>
          <Text style={styles.score}>{g?.score ?? 0}</Text>
          {g && g.combo > 1 && <Text style={styles.combo}>{g.combo} 콤보</Text>}
        </View>
        {g && <RouteBar station={g.station} riding={g.phase === 'ride'} />}
        <Bar label="압박" value={g?.squeeze ?? 0} color="#e5484d" />
        <Bar label="필살 게이지" value={g?.special ?? 0} color="#f5a524" />
      </View>

      {g?.banner && (
        <View pointerEvents="none" style={[styles.banner, g.banner.boss && styles.bannerBoss]}>
          <Text style={[styles.bannerText, g.banner.boss && { color: '#fff' }]}>{g.banner.text}</Text>
          {g.banner.sub && <Text style={[styles.bannerSub, g.banner.boss && { color: '#ffd6d6' }]}>{g.banner.sub}</Text>}
        </View>
      )}

      {g && g.special >= 100 && g.whirl <= 0 && (
        <Pressable style={styles.whirlBtn} onPress={() => startWhirl(g) && onShock(8)}>
          <Text style={styles.whirlText}>회오리 펀치!</Text>
        </Pressable>
      )}

      {g && g.time < 6 && (
        <Text pointerEvents="none" style={styles.tip}>
          탭 = 펀치 · 꾹 눌렀다 떼면 = 주변 전부 날리기
        </Text>
      )}
    </View>
  );
}

function RouteBar({ station, riding }: { station: number; riding: boolean }) {
  return (
    <View style={styles.route}>
      {ROUTE.map((s, i) => {
        const done = i < station;
        const cur = i === station;
        return (
          <View key={s.name} style={styles.routeItem}>
            <View
              style={[
                styles.routeDot,
                s.boss && styles.routeDotBoss,
                done && { backgroundColor: '#2fa84f', borderColor: '#2fa84f' },
                cur && { transform: [{ scale: riding ? 1.2 : 1.5 }], backgroundColor: s.boss ? '#e5484d' : '#2fa84f' },
              ]}
            />
            <Text numberOfLines={1} style={[styles.routeName, cur && styles.routeNameCur, s.boss && styles.routeNameBoss]}>
              {s.name}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.barWrap}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${value}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1b1f2a', overflow: 'hidden' },
  field: { flex: 1, cursor: 'pointer' as any, userSelect: 'none' as any },
  wall: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: '#cfd6dc' },
  windowBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 110,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  window: { width: 100, height: 110, borderRadius: 14, backgroundColor: '#2c3a4f', borderWidth: 6, borderColor: '#9aa5ad' },
  rail: { position: 'absolute', left: 0, right: 0, height: 8, backgroundColor: '#9aa5ad' },
  pole: { position: 'absolute', width: 8, backgroundColor: '#b8c0c6' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#6d6a63' },
  playerHead: {
    position: 'absolute',
    top: 0,
    borderRadius: 100,
    backgroundColor: '#ffd9b3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#111',
  },
  playerBody: { position: 'absolute', borderRadius: 16, backgroundColor: '#ff6b2c', borderWidth: 3, borderColor: '#111' },
  fist: { position: 'absolute', width: 28, height: 28, borderRadius: 10, backgroundColor: '#ffd9b3', borderWidth: 3, borderColor: '#111' },
  popup: { position: 'absolute', width: 120, textAlign: 'center', fontSize: 20, fontWeight: '900', color: '#ff6b2c' },
  chargeRing: { position: 'absolute', borderWidth: 4, borderStyle: 'dashed' },
  shock: { position: 'absolute', borderWidth: 10, borderColor: '#fff', backgroundColor: 'rgba(255,200,0,0.25)' },
  popupBig: { position: 'absolute', width: 300, textAlign: 'center', fontSize: 30, fontWeight: '900', color: '#ff2d2d' },
  doorFrame: { position: 'absolute', backgroundColor: '#8d979e', overflow: 'hidden', borderRadius: 4 },
  doorGap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  doorPanel: { position: 'absolute', left: 3, right: 3, top: 0, backgroundColor: '#b9c2c8' },
  combo: { fontSize: 20, fontWeight: '900', color: '#ff6b2c' },
  route: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  routeItem: { flex: 1, alignItems: 'center', gap: 3 },
  routeDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff', borderWidth: 2, borderColor: '#2fa84f' },
  routeDotBoss: { borderColor: '#e5484d', width: 12, height: 12, borderRadius: 6 },
  routeName: { fontSize: 10, color: '#5b6470', fontWeight: '600' },
  routeNameCur: { color: '#1b1f2a', fontWeight: '900' },
  routeNameBoss: { color: '#c2272d' },
  banner: { position: 'absolute', left: 16, right: 16, top: '30%', alignItems: 'center', paddingVertical: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)' },
  bannerBoss: { backgroundColor: '#c2272d' },
  bannerText: { fontSize: 30, fontWeight: '900', color: '#1b1f2a' },
  bannerSub: { fontSize: 15, fontWeight: '700', color: '#5b6470', marginTop: 2 },
  whirlBtn: { position: 'absolute', bottom: 28, alignSelf: 'center', backgroundColor: '#f5a524', paddingHorizontal: 28, paddingVertical: 16, borderRadius: 40, borderWidth: 3, borderColor: '#111' },
  whirlText: { fontSize: 22, fontWeight: '900', color: '#111' },
  tip: { position: 'absolute', bottom: 40, left: 16, right: 16, textAlign: 'center', fontSize: 14, fontWeight: '700', color: '#fff', backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 8, borderRadius: 10 },
  hud: { position: 'absolute', top: 0, left: 0, right: 0, padding: 16, gap: 6 },
  hudRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  score: { fontSize: 36, fontWeight: '900', color: '#1b1f2a' },
  barWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 72, fontSize: 12, fontWeight: '700', color: '#1b1f2a' },
  barBg: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.15)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5 },
});
