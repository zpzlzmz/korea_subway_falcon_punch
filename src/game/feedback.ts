// 타격감 훅. 다음 단계에서 효과음을 여기에 붙인다.
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

function vibrate(ms: number | number[]) {
  (globalThis as any).navigator?.vibrate?.(ms); // 안드로이드 크롬 등. iOS 사파리는 무시됨
}

export function onHit() {
  if (Platform.OS === 'web') vibrate(15);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function onShock(count: number) {
  if (Platform.OS === 'web') vibrate(count >= 4 ? [40, 30, 60] : 35);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
}

export function onMiss() {}
