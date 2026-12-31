// 結果画面で、餅タワーの横に比べる相手の絵を立たせる。
// 画面に見えているタワーをスコア全体とみなし、同じ比率の大きさにする。
import { $, clamp } from '../core/utils.js';
import { projectAtResult, setTowerDrop } from '../scene/camera.js';
import { STAND_TOP, tower, towerHeight } from '../game/tower.js';

const GAP = 10; // タワーと絵の間(px)
const MIN_HEIGHT = 56; // 小さすぎて見えないのを防ぐ(px)
const TOP_MARGIN = 16;
let current = null;

export function showPicture(thing, score) {
  current = { ratio: thing.cm / Math.max(score, 1), towerHeight: towerHeight() };
  const picture = $('picture');
  picture.src = `images/${thing.image}.svg`;
  picture.alt = thing.name;
  picture.hidden = false;
  place(); // 同じ絵が続くと load は起きない
}

export function hidePicture() {
  current = null;
  setTowerDrop(0);
  $('picture').hidden = true;
}

// 引き終わったときの、タワーの上端と根元の画面上の位置
function measure() {
  const { x, z } = tower.position;
  const topY = STAND_TOP + current.towerHeight;
  const top = projectAtResult(x, topY, z);
  const panelTop = innerHeight - $('result').offsetHeight - parseFloat(getComputedStyle($('result')).bottom);
  return {
    top: top.y,
    floor: clamp(projectAtResult(x, STAND_TOP, z).y, 0, panelTop), // 高いタワーの根元はパネルに隠れている
    left: projectAtResult(x - 2, topY, z).x,
    unit: projectAtResult(x, topY - 1, z).y - top.y, // 3Dの長さ1が何pxか
  };
}

function place() {
  const picture = $('picture');
  if (!current || !picture.naturalWidth) return;
  let drop = 0;
  let view;
  let tallest;
  for (let i = 0; i < 8; i++) { // 下げると根元の見え方も変わるので、合うまで少しずつ直す
    setTowerDrop(drop);
    view = measure();
    const widest = view.left - GAP * 2;
    tallest = (widest * picture.naturalHeight) / picture.naturalWidth; // 幅に収まる一番の高さ
    const tooTall = view.floor - view.top - tallest / current.ratio;
    if (tooTall < 1) break;
    drop += tooTall / view.unit; // 横長の絵は、タワーの方を下げて比率を合わせる
  }
  const height = Math.max((view.floor - view.top) * current.ratio, MIN_HEIGHT);
  picture.style.height = `${Math.min(height, tallest, view.floor - TOP_MARGIN)}px`;
  picture.style.right = `${innerWidth - view.left + GAP}px`;
  picture.style.bottom = `${innerHeight - view.floor}px`;
}
$('picture').addEventListener('load', place);
addEventListener('resize', place);
