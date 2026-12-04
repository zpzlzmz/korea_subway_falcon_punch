import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameResult } from '../game/types';

// 다음 단계: 눈치력 / 파괴력 두 점수로 확장
export default function ResultScreen({ result, onRetry }: { result: GameResult; onRetry: () => void }) {
  const { score, reason, stats, station } = result;
  const total = stats.hits + stats.misses;
  const accuracy = total ? Math.round((stats.hits / total) * 100) : 0;
  return (
    <View style={styles.root}>
      <Text style={styles.reason}>{reason === 'arrived' ? '강남역 무사히 하차!' : `${station}역에서 끼여버렸다...`}</Text>
      <Text style={styles.score}>{score}</Text>
      <View style={styles.stats}>
        <Stat label="날려버린 사람" value={`${stats.hits}명`} />
        <Stat label="최대 콤보" value={`${stats.maxCombo}`} />
        <Stat label="한방 최다" value={`${stats.bestMulti}명`} />
        <Stat label="정확도" value={`${accuracy}%`} />
      </View>
      <Pressable style={styles.btn} onPress={onRetry}>
        <Text style={styles.btnText}>다시 출근하기</Text>
      </Pressable>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1b1f2a', padding: 24, gap: 12 },
  reason: { fontSize: 22, fontWeight: '800', color: '#e8eaed' },
  score: { fontSize: 72, fontWeight: '900', color: '#ff6b2c' },
  stats: { flexDirection: 'row', gap: 20, flexWrap: 'wrap', justifyContent: 'center', marginVertical: 12 },
  stat: { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', color: '#fff' },
  statLabel: { fontSize: 12, color: '#8a93a3' },
  btn: { backgroundColor: '#ff6b2c', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 16, marginTop: 12 },
  btnText: { fontSize: 18, fontWeight: '900', color: '#fff' },
});
