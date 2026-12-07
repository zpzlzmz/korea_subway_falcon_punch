import Phaser from 'phaser';
import { sparkSVG, dotSVG, ringSVG, streakSVG, starSVG, arcSVG, paperSVG } from './art';
import { strapSVG, doorSVG } from './bg';
import { RES, baseCam } from './res';
import META from './sprites.json';
import { GLYPHS } from './glyphs';

// AI 생성 스프라이트(크로마키로 배경 제거한 webp). 빌드 때 base64로 번들에 들어간다.
const SPRITES = {
  ...(import.meta.glob('./sprites/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>),
  // 이펙트: Kenney Particle Pack (CC0) 흰색 텍스처 → 게임에서 색을 입혀 ADD로 겹친다
  ...(import.meta.glob('./fx/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>),
};
const META_: Record<string, { ox: number; oy: number }> = META as any;
// 텍스처를 바꿀 때마다 그 스프라이트의 발 위치를 기준점으로 맞춘다
const origSetTexture = Phaser.GameObjects.Image.prototype.setTexture;
Phaser.GameObjects.Image.prototype.setTexture = function (this: Phaser.GameObjects.Image, key: any, frame?: any) {
  origSetTexture.call(this, key, frame);
  const m = META_[key as string];
  if (m) this.setOrigin(m.ox, m.oy);
  return this;
};

// SVG를 화면 해상도에 맞게 크게 래스터라이즈한 뒤, 프레임 크기는 원래 논리 크기로 되돌린다(GL 텍스처는 고해상도, 프레임은 논리 크기).
function upscale(svg: string, f: number) {
  const m = svg.match(/<svg[^>]*?width="([\d.]+)"[^>]*?height="([\d.]+)"/);
  if (!m) return { svg, w: 0, h: 0 };
  const w = +m[1], h = +m[2];
  let head = svg.slice(0, svg.indexOf('>') + 1);
  const rest = svg.slice(head.length);
  if (!/viewBox=/.test(head)) head = head.replace('<svg', `<svg viewBox="0 0 ${w} ${h}"`);
  head = head.replace(/width="[\d.]+"/, `width="${Math.round(w * f)}"`).replace(/height="[\d.]+"/, `height="${Math.round(h * f)}"`);
  return { svg: head + rest, w, h };
}

const svgs = (): Record<string, string> => {
  const out: Record<string, string> = {};
  Object.assign(out, {
    strap: strapSVG(), door: doorSVG(), spark: sparkSVG(), ring: ringSVG(), streak: streakSVG(), star: starSVG(), arc: arcSVG(), paper: paperSVG(),
    dot_w: dotSVG('#ffffff'), dot_y: dotSVG('#ffd23a'), dot_o: dotSVG('#ff7a2c'), dust: dotSVG('#e9e4d6', 24), dot_c: dotSVG('#9fe8ff'),
  });
  return out;
};

export class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    baseCam(this);
    const t = this.add.text(360, 640, '출근 준비 중...', { fontFamily: 'sans-serif', fontSize: '32px', color: '#fff' }).setOrigin(0.5);
    const sprites = Object.entries(SPRITES).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url] as [string, string]);
    // 정지 포즈는 걷기 A 포즈와 같다
    const all: [string, string][] = Object.entries(svgs());
    const total = all.length + sprites.length + 5;
    let done = 0;
    const finish = () => {
      done++;
      t.setText(`출근 준비 중... ${Math.round((done / total) * 100)}%`);
      if (done === total) {
        const go = () => { this.scene.start('title'); this.scene.launch('trans'); };
        // 폰트가 늦게 오면 기다리지 않는다
        Promise.race([
          // 한글 웹폰트는 글자 범위별로 쪼개져 있어서, 실제로 쓰는 글자를 넘겨야 그 조각까지 받는다
          Promise.all([
            (document as any).fonts?.load?.('48px "Black Han Sans"', GLYPHS),
            (document as any).fonts?.load?.('700 24px "Noto Sans KR"', GLYPHS),
            (document as any).fonts?.load?.('900 24px "Noto Sans KR"', GLYPHS),
          ]),
          new Promise((r) => setTimeout(r, 4000)),
        ]).then(go, go);
      }
    };
    sprites.forEach(([key, url]) => {
      const img = new Image();
      img.onload = () => {
        this.textures.addImage(key, img);
        const m = /^p(\d+)_walkA$/.exec(key);
        if (m) { this.textures.addImage(`p${m[1]}_stand`, img); META_[`p${m[1]}_stand`] = META_[key]; finish(); }
        finish();
      };
      img.onerror = () => { console.error('sprite fail', key); finish(); };
      img.src = url;
    });
    all.forEach(([key, svg]) => {
      const char = /^(p\d|h_)/.test(key);
      const f = Math.min(char ? 1.5 : 2, Math.max(1, RES));
      const up = upscale(svg, f);
      const img = new Image();
      img.onload = () => {
        const tex = this.textures.addImage(key, img);
        if (tex && up.w && f !== 1) {
          // GL 텍스처는 고해상도 그대로, UV 계산용 크기만 논리 크기로 바꾼다 → 원래 크기로 선명하게 그려짐
          tex.source[0].width = up.w; tex.source[0].height = up.h;
          tex.get().setSize(up.w, up.h, 0, 0);
        }
        finish();
      };
      img.onerror = () => { console.error('texture fail', key); finish(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(up.svg);
    });
  }
}
