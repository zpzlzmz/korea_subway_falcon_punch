import Phaser from 'phaser';
import { Boot } from './boot';
import { Game } from './game';
import { UI } from './ui';
import { Title, Result, Shop, Chars, Gear, Pets, Cos, Dungeon, Missions, Codex } from './scenes';
import { Augment } from './augment';
import { Trans } from './trans';
import { W, H } from './bg';
import { RES } from './res';

(window as any).__game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: Math.round(W * RES),
  height: Math.round(H * RES),
  backgroundColor: '#101425',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 },
  render: { antialias: true },
  scene: [Boot, Title, Game, UI, Augment, Result, Shop, Chars, Gear, Pets, Cos, Dungeon, Missions, Codex, Trans],
});
