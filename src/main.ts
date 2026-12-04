import Phaser from 'phaser';
import { Boot } from './boot';
import { Game } from './game';
import { UI } from './ui';
import { Title, Result } from './scenes';
import { W, H } from './bg';

(window as any).__game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: W,
  height: H,
  backgroundColor: '#101425',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 },
  render: { antialias: true },
  scene: [Boot, Title, Game, UI, Result],
});
