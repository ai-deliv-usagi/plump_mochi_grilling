// 結果画面で餅タワーを揺らして崩す遊び。スコアには影響しない。
// 端末の傾き、ドラッグ、マウス移動のどれかを -1（左）〜 1（右）の入力にして、タワーのしなりに変える。
import { game } from '../core/state.js';
import { $, clamp, rnd } from '../core/utils.js';
import { tone } from '../ui/audio.js';
import { bendTower, dropTopPiece, towerHeight } from './tower.js';

const FULL_TILT = 35; // 端末をこの角度まで傾けると入力が最大になる
const FALL_LEAN = 0.3; // しなりがこれを超えている間、上から崩れる
const FALL_INTERVAL = 0.09; // 1個ずつ落ちる間隔（秒）

let input = 0;
let lean = 0;
let leanSpeed = 0;
let nextFall = 0;
let enabled = false; // 「グラグラさせる」を押したか
let dragFrom = null; // ドラッグを始めたx座標
let levelAngle = null; // ボタンを押したときの端末の角度。ここを水平とみなす

// ---- 端末の傾き ----
// 左右の傾きを、画面の向きに合わせて取り出す
function sideAngle({ beta, gamma }) {
  const rotation = screen.orientation?.angle ?? window.orientation ?? 0;
  if (rotation === 90) return beta;
  if (rotation === 270 || rotation === -90) return -beta;
  return rotation === 180 ? -gamma : gamma;
}

function onTilt(event) {
  if (event.gamma === null || dragFrom !== null) return; // センサーのない端末と、ドラッグ中
  const angle = sideAngle(event);
  levelAngle ??= angle;
  input = clamp((angle - levelAngle) / FULL_TILT, -1, 1);
}

// iPhoneはボタンを押した処理の中でしか許可を求められない。断られてもドラッグで遊べる
async function startSensor() {
  const Sensor = window.DeviceOrientationEvent;
  if (!Sensor) return;
  try {
    if (Sensor.requestPermission && (await Sensor.requestPermission()) !== 'granted') return;
  } catch {
    return;
  }
  if (enabled) addEventListener('deviceorientation', onTilt); // 許可を待つ間に次のプレイが始まることもある
}

export function startWobble() {
  enabled = true;
  levelAngle = null;
  leanSpeed += 0.8; // 押した手応えとして、一度だけ軽く揺らす
  startSensor();
}

// ---- ドラッグとマウス ----
$('canvas').addEventListener('pointerdown', (event) => {
  if (game.screen === 'result') dragFrom = event.clientX;
});
addEventListener('pointermove', (event) => {
  if (game.screen !== 'result') return;
  if (dragFrom !== null) {
    input = clamp((event.clientX - dragFrom) / Math.min(innerWidth * 0.35, 260), -1, 1);
  } else if (enabled && event.pointerType === 'mouse') {
    input = clamp((event.clientX / innerWidth) * 2 - 1, -1, 1);
  }
});
function endDrag() {
  if (dragFrom === null) return;
  dragFrom = null;
  input = 0;
}
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

// ---- 毎フレーム ----
export function updateWobble(dt) {
  const height = towerHeight();
  const strength = 0.34 + 0.5 * clamp(height / 80); // 高いタワーほど大きく揺れる
  leanSpeed += ((input * strength - lean) * 30 - leanSpeed * 3) * dt;
  lean += leanSpeed * dt;
  bendTower(lean);

  nextFall -= dt;
  if (Math.abs(lean) > FALL_LEAN && nextFall <= 0 && dropTopPiece(Math.sign(lean))) {
    nextFall = FALL_INTERVAL;
    tone(rnd(240, 340), 120, 0.12, 0.3, 'triangle');
  }
}

export function resetWobble() {
  removeEventListener('deviceorientation', onTilt);
  enabled = false;
  dragFrom = null;
  input = lean = leanSpeed = nextFall = 0;
  bendTower(0);
}
