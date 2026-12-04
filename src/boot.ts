import Phaser from 'phaser';
import { LOOKS, P_POSES, H_POSES, passengerSVG, heroSVG, sparkSVG, dotSVG, ringSVG, streakSVG, starSVG, arcSVG } from './art';
import { bgSVG, strapSVG, doorSVG } from './bg';

const svgs = (): Record<string, string> => {
  const out: Record<string, string> = {};
  LOOKS.forEach((_, i) => P_POSES.forEach((p) => (out[`p${i}_${p}`] = passengerSVG(i, p))));
  H_POSES.forEach((p) => (out[`h_${p}`] = heroSVG(p)));
  Object.assign(out, {
    bg: bgSVG(), strap: strapSVG(), door: doorSVG(), spark: sparkSVG(), ring: ringSVG(), streak: streakSVG(), star: starSVG(), arc: arcSVG(),
    dot_w: dotSVG('#ffffff'), dot_y: dotSVG('#ffd23a'), dot_o: dotSVG('#ff7a2c'), dust: dotSVG('#e9e4d6', 24), dot_c: dotSVG('#9fe8ff'),
  });
  return out;
};

export class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height / 2, '출근 준비 중...', { fontFamily: 'sans-serif', fontSize: '32px', color: '#fff' }).setOrigin(0.5);
    const all = Object.entries(svgs());
    let done = 0;
    const finish = () => {
      done++;
      t.setText(`출근 준비 중... ${Math.round((done / all.length) * 100)}%`);
      if (done === all.length) {
        const go = () => this.scene.start('title');
        // 폰트가 늦게 오면 기다리지 않는다
        Promise.race([
          (document as any).fonts?.load?.('48px "Black Han Sans"') ?? Promise.resolve(),
          new Promise((r) => setTimeout(r, 1500)),
        ]).then(go, go);
      }
    };
    all.forEach(([key, svg]) => {
      const img = new Image();
      img.onload = () => { this.textures.addImage(key, img); finish(); };
      img.onerror = () => { console.error('texture fail', key); finish(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
}
