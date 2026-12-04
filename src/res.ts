import Phaser from 'phaser';
import { W, H } from './bg';

// 화면 선명도: 캔버스를 실제 물리 픽셀에 맞춰 크게 만들고, 카메라 줌으로 논리 좌표(720x1280)를 유지한다.
// (기존엔 720x1280 캔버스를 폰에서 1.6배 늘려서 글자와 그림이 뿌옇게 보였다)
const fit = Math.min(window.innerWidth / W, window.innerHeight / H) || 1;
export const RES = Phaser.Math.Clamp((window.devicePixelRatio || 1) * fit, 1, 2.5);

export function baseCam(scene: Phaser.Scene) {
  scene.cameras.main.setZoom(RES).setBounds(0, 0, W, H).centerOn(W / 2, H / 2);
}

// 모든 Text는 RES 해상도로 그린다
const GOF = Phaser.GameObjects.GameObjectFactory.prototype as any;
const origText = GOF.text;
GOF.text = function (x: number, y: number, text: string | string[], style: any = {}) {
  return origText.call(this, x, y, text, { resolution: RES, ...style });
};
