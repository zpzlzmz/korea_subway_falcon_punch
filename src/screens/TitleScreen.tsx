import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <Pressable style={styles.root} onPress={onStart}>
      <Text style={styles.title}>출근 펀치</Text>
      <Text style={styles.sub}>2호선 신림 → 강남. 사당, 강남에선{'\n'}문 열리자마자 사람이 몰려온다.{'\n'}탭하면 펀치, 꾹 눌렀다 떼면 한 방에 싹.</Text>
      <View style={styles.btn}>
        <Text style={styles.btnText}>탭해서 탑승</Text>
      </View>
      <Text style={styles.hint}>압박 게이지가 꽉 차면 끼여서 하차 실패</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1b1f2a', padding: 24, gap: 16 },
  title: { fontSize: 48, fontWeight: '900', color: '#ff6b2c' },
  sub: { fontSize: 17, color: '#e8eaed', textAlign: 'center', lineHeight: 26 },
  btn: { marginTop: 12, backgroundColor: '#ff6b2c', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 16 },
  btnText: { fontSize: 20, fontWeight: '900', color: '#fff' },
  hint: { fontSize: 13, color: '#8a93a3' },
});
