// 破裂のダメージと、ライフがなくなったときの大爆発。
import { FREE_BURSTS, LIVES } from '../core/config.js';
import { THREE } from '../core/renderer.js';
import { game } from '../core/state.js';
import { calm, rnd } from '../core/utils.js';
import { addPuff, scatterCrumbs } from '../scene/effects.js';
import { kadomatsu, launchKadomatsu } from '../scene/garden.js';
import { konroParts, launchKonro, setDamage } from '../scene/konro.js';
import { playBurst, playExplosion, tone } from '../ui/audio.js';
import { popCenter, showFlash, showLives } from '../ui/hud.js';
import { disposeMochi } from './mochi.js';

const EXPLOSION_TIME = 1.1; // 爆発を見せる秒数
const SKIP_AFTER = 0.35; // 連打の勢いで飛ばさないための間
let explosionTime = 0;

export function showKonro() {
  setDamage(LIVES - game.lives);
  showLives(game.lives);
}

export function restoreLives() {
  game.lives = LIVES;
  game.freeBursts = FREE_BURSTS;
  game.slowTime = 0;
  showKonro();
}

// 「セーフ！」で済んだら true を返す
export function loseLife(at) {
  const isSafe = game.freeBursts > 0;
  if (isSafe) game.freeBursts--;
  else game.lives--;
  game.streak = Math.floor(game.streak / 2);
  game.slowTime = 1.1;
  game.shake = 0.5;
  try { navigator.vibrate?.(80); } catch { /* 振動できない端末 */ }
  for (let i = 0; i < 8; i++) {
    addPuff(at, i % 2 ? 0xff7a2a : 0x5a4a48, { size: 2.2, life: 0.8, rise: 2.5, spread: 1 });
  }
  if (isSafe) {
    playBurst();
    popCenter('セーフ！', [0.16, 56, 110], '#fff');
    tone(520, 780, 0.25, 0.4, 'triangle', 0.15);
    return true;
  }
  if (game.lives <= 0) {
    explode();
    return false;
  }
  showKonro();
  playBurst();
  return false;
}

function explode() {
  game.screen = 'boom';
  game.shake = calm ? 0 : 1.3;
  explosionTime = 0;
  playExplosion();
  showFlash(0);
  showKonro();
  launchKonro();
  launchKadomatsu();
  for (const slot of game.slots) {
    if (!slot.mochi) continue;
    scatterCrumbs(slot.mochi.group.position, 14, 1.6, true);
    disposeMochi(slot.mochi);
    slot.mochi = null;
  }
  if (game.boss) {
    scatterCrumbs(game.boss.group.position, 20, 2.5, true);
    disposeMochi(game.boss);
    game.boss = null;
  }
  const center = new THREE.Vector3(0, 0.6, 0);
  scatterCrumbs(center, 60, 2.6, true);
  for (let i = 0; i < 26; i++) { // 炎
    addPuff(center, [0xffe08a, 0xff8a2a, 0xff4a1a][i % 3], { size: 6, life: 1.1, rise: 7, spread: 2.4 });
  }
  for (let i = 0; i < 22; i++) { // 煙
    addPuff(center, [0x3a2f30, 0x5a4a48][i % 2], { size: 6.5, life: 3, rise: 8, spread: 1.8 });
  }
}

export const canSkipExplosion = () => explosionTime > SKIP_AFTER;

// 爆発が終わったら true を返す
export function updateExplosion(dt) {
  explosionTime += dt;
  showFlash(explosionTime);
  const step = dt * (explosionTime < 0.7 ? 0.35 : 1); // 最初だけスロー
  for (const part of [...konroParts, ...kadomatsu]) {
    part.velocity.y -= 15 * step;
    part.position.addScaledVector(part.velocity, step);
    part.rotation.x += part.spin.x * step;
    part.rotation.y += part.spin.y * step;
    part.rotation.z += part.spin.z * step;
  }
  return explosionTime > EXPLOSION_TIME;
}

const smokeAt = new THREE.Vector3();
// 壊れたコンロから出る煙。残り1なら火の粉も混ざる
export function updateSmoke(dt) {
  if (game.lives >= LIVES) return;
  const lastLife = game.lives === 1;
  if (Math.random() >= dt * (lastLife ? 9 : 3)) return;
  smokeAt.set(rnd(1.5, 2.8), 1, rnd(-1, 1.4));
  const hex = lastLife && Math.random() < 0.4 ? 0xff6a1a : 0x4a4042;
  addPuff(smokeAt, hex, { size: 1.1, life: 1.3, rise: 2.4, spread: 0.2 });
}
