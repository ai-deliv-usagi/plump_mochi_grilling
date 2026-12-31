// 画面の文字とボタンの表示。ゲームの状態は変えない。
import { RESULT_LOCK, SHARE_URL } from '../core/config.js';
import { THREE } from '../core/renderer.js';
import { $, calm, clamp, formatHeight, storage } from '../core/utils.js';
import { compareHeight } from '../game/compare.js';
import { camera } from '../scene/camera.js';
import { hidePicture, showPicture } from './picture.js';

const BEST_KEY = 'mochi-best';
const KONRO_NAMES = ['爆発', '崩壊寸前', 'ヒビ', '無傷']; // 残りライフの順

// ---- 飛び出す文字 ----
function addPop(text, x, y, size, css, seconds) {
  const pop = document.createElement('div');
  const label = document.createElement('span');
  pop.className = 'pop big';
  pop.style.transform = `translate(${x}px,${y}px)`;
  label.textContent = text;
  label.style.cssText = `font-size:${size}px;color:${css};animation-duration:${seconds}s`;
  pop.append(label);
  document.body.append(pop);
  setTimeout(() => pop.remove(), seconds * 1000 + 20);
}

const projected = new THREE.Vector3();
export function popAt(text, worldPosition, size, css) {
  projected.copy(worldPosition).project(camera);
  const x = clamp(((projected.x + 1) / 2) * innerWidth, 70, innerWidth - 70);
  addPop(text, x, ((1 - projected.y) / 2) * innerHeight, size, css, 0.8);
}

// 画面中央の大きな文字。size は画面幅に対する割合と、その下限・上限(px)
export function popCenter(text, [ratio, min, max], css) {
  addPop(text, innerWidth / 2, innerHeight * 0.42, clamp(innerWidth * ratio, min, max), css, 1.3);
}

export const clearPops = () => document.querySelectorAll('.pop').forEach((pop) => pop.remove());

// ---- プレイ中 ----
export const showHeight = (cm) => { $('height').textContent = formatHeight(cm); };

export function showLives(lives) {
  $('konro').textContent = `コンロ ${KONRO_NAMES[lives]}`;
  $('konro').classList.toggle('hot', lives <= 1);
}

const FLASH = calm ? 0.3 : 1;
export function showFlash(seconds) {
  $('flash').style.opacity = Math.max(0, FLASH - seconds * 2.2);
}
export const hideFlash = () => { $('flash').style.opacity = 0; };

// ---- 画面の切り替え ----
export function showPlayScreen() {
  $('title').hidden = $('result').hidden = true;
  hidePicture();
  $('hud').hidden = $('mute').hidden = $('konro').hidden = false;
  $('start').blur();
  $('again').blur();
}

export function showEndScreen() {
  $('konro').hidden = true;
  clearPops();
}

export function showResultScreen(total) {
  const best = Number(storage.get(BEST_KEY) || 0);
  const isRecord = Math.round(total) > Math.round(best); // 表示が同じ高さなら更新とみなさない
  if (isRecord) storage.set(BEST_KEY, total);

  const thing = compareHeight(total);
  $('score').textContent = formatHeight(total);
  $('comparison').textContent = thing.text;
  $('best').textContent = isRecord ? '自己ベスト更新！' : `ベスト ${formatHeight(best)}`;

  const lines = [`餅を${formatHeight(total)}積みました。${thing.text}！ #プクプク餅焼き`];
  if (SHARE_URL) lines.push(SHARE_URL);
  $('share').href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(lines.join('\n'))}`;

  $('hud').hidden = $('mute').hidden = true;
  $('result').hidden = false;
  showPicture(thing, total);
  $('result').inert = true;
  setTimeout(() => { $('result').inert = false; }, RESULT_LOCK * 1000);
}
