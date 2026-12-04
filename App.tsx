import { useCallback, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import TitleScreen from './src/screens/TitleScreen';
import GameScreen from './src/screens/GameScreen';
import ResultScreen from './src/screens/ResultScreen';
import { GameResult } from './src/game/types';

type Scene = { name: 'title' } | { name: 'game'; key: number } | { name: 'result'; result: GameResult };

export default function App() {
  const [scene, setScene] = useState<Scene>({ name: 'title' });
  const start = useCallback(() => setScene({ name: 'game', key: Date.now() }), []);
  const end = useCallback((result: GameResult) => setScene({ name: 'result', result }), []);

  return (
    <View style={styles.outer}>
      {/* 데스크톱 웹에서는 세로 폰 비율로 가운데 고정 */}
      <View style={styles.frame}>
        {scene.name === 'title' && <TitleScreen onStart={start} />}
        {scene.name === 'game' && <GameScreen key={scene.key} onEnd={end} />}
        {scene.name === 'result' && <ResultScreen result={scene.result} onRetry={start} />}
      </View>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#0f1218', alignItems: 'center' },
  frame: { flex: 1, width: '100%', maxWidth: 480 },
});
