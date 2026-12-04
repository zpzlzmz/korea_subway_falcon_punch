# 출근 펀치 (뼈대 v0)

Expo SDK 58 + react-native-web. 웹 우선, 같은 코드로 iOS/Android 가능.

```bash
npm install
npx expo start --web     # 개발
npx expo export -p web   # 배포용 dist/ 생성 (정적 호스팅 아무 데나)
```

## 구조
- `src/game/config.ts` 밸런스 값 (스폰 간격, 속도, 압박, 점수)
- `src/game/engine.ts` 렌더링과 분리된 순수 로직 (update / tap)
- `src/game/feedback.ts` 타격감 훅 (햅틱/진동, 다음에 효과음)
- `src/screens/` 타이틀 → 게임 → 결과

## 다음 단계용으로 열어둔 자리
- `GameState.special` 필살 게이지 (휠윈드)
- `GameState.timeScale` 시간 정지 연출 (엘리베이터)
- `Stats` 눈치력/파괴력 계산용 (hits, misses, maxCombo)
