import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import WorldScene from './scenes/WorldScene.js';
import UIScene from './scenes/UIScene.js';
import IntroScene from './scenes/IntroScene.js';
import EndingScene from './scenes/EndingScene.js';
import MiniGameScene from './scenes/MiniGameScene.js';
import RecruitScene from './scenes/RecruitScene.js';
import DateScene from './scenes/DateScene.js';
import DiscoverScene from './scenes/DiscoverScene.js';
import StoryScene from './scenes/StoryScene.js';
import SpaceScene from './scenes/SpaceScene.js';
import BossScene from './scenes/BossScene.js';
import RickrollScene from './scenes/RickrollScene.js';
import { state } from './state.js';
import { audio } from './audio.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#151823',
  pixelArt: true, // pixel art tetap tajam saat diperbesar
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.RESIZE, // mengikuti ukuran layar HP
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  input: { activePointers: 3 }, // joystick + tombol bisa ditekan bersamaan
  scene: [BootScene, TitleScene, IntroScene, WorldScene, UIScene, EndingScene, RecruitScene, DateScene, DiscoverScene, StoryScene, SpaceScene, BossScene, MiniGameScene, RickrollScene],
};

window.game = new Phaser.Game(config);

// Mode debug untuk latihan: buka http://localhost:5173/?debug lalu ketik __state di Console browser
if (location.search.includes('debug')) {
  window.__state = state;
  window.__audio = audio;
}
