# 지하철, 오늘도 무사히 내릴 수 있을까 (Phaser 3)

```bash
npm install
npx vite          # 개발 서버
npx vite build --base ./   # dist/ 정적 배포
```

- `src/art.ts` 캐릭터/이펙트 SVG (부팅 때 텍스처로 구움, 외부 에셋 없음)
- `src/bg.ts` 객실 배경
- `src/sfx.ts` WebAudio 합성 효과음
- `src/game.ts` 게임 로직 + 손맛 (히트스톱, 슬로모션, 충격파, 회오리)
- `src/ui.ts` HUD, 역 배너, 컷인
- `src/config.ts` 노선/밸런스
