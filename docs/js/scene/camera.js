// カメラの位置決め。画面の向きと場面に合わせて、目標の位置へなめらかに動く。
import { THREE, renderer } from '../core/renderer.js';
import { game, isEnding } from '../core/state.js';
import { approach, calm, clamp, ease, lerp, rnd } from '../core/utils.js';
import { climbTime, isCollapsing, lastPiece, tower, towerHeight } from '../game/tower.js';
import { followCamera } from './sky.js';

export const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);

const position = new THREE.Vector3();
const lookAt = new THREE.Vector3();
const goalPosition = new THREE.Vector3();
const goalLookAt = new THREE.Vector3();
let towerDrop = 0; // 結果画面で、タワーを画面の下へずらす量
const lastBoss = { height: 1, radius: 1 }; // 大餅を取った直後も同じ構図を保つ

const isPortrait = () => camera.aspect < 1;
const halfViewHeight = () => Math.tan((camera.fov * Math.PI) / 360); // 距離1のときに見える高さの半分
const halfViewWidth = () => halfViewHeight() * camera.aspect;

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = isPortrait() ? 58 : 46;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// 終わりの演出: タワーを下から上へなぞり、結果画面では引いて見せる
function frameTower(
  climb = ease(clamp((game.endTime - 0.2) / climbTime())),
  pullBack = game.screen === 'result' ? ease(clamp((game.endTime - climbTime() - 0.7) / 1.1)) : 0,
) {
  const height = towerHeight() + 1.5;
  const top = lastPiece();
  let framed = Math.min(height + 3, top?.mochi.isBoss ? top.cm * 0.1 + 16 : 20); // 画面に入れる高さ
  let lowest = 0.5; // カメラの最低の高さ
  if (isCollapsing()) { // 散らばった餅が縁側に隠れないよう、引いて上から見る
    framed = Math.max(framed, 14);
    lowest = 7;
  }
  const distance = lerp(9.5, Math.max(9.5, (framed * 0.95) / halfViewHeight()), pullBack);
  // 左に高さ比べの絵を置くので、縦長の画面ではタワーを右に寄せる
  const side = isPortrait() ? 0.42 * halfViewWidth() * distance : 1;
  const x = tower.position.x - side * pullBack;
  const y = height * climb;
  const drop = towerDrop * pullBack;
  goalLookAt.set(x, lerp(y, height + 1.5 - framed * 0.75, pullBack) + drop, tower.position.z);
  goalPosition.set(x, lerp(y + 1, Math.max(lowest, height - framed * 0.6), pullBack) + drop, tower.position.z + distance);
}

// 絵の幅が足りないとき、タワーを下げて見える高さを減らす
export function setTowerDrop(units) {
  towerDrop = units;
}

// 引き終わった結果画面で、その場所が画面のどこ(px)に来るか
const restCamera = new THREE.PerspectiveCamera();
export function projectAtResult(x, y, z) {
  frameTower(1, 1);
  restCamera.copy(camera);
  restCamera.position.copy(goalPosition);
  restCamera.lookAt(goalLookAt);
  restCamera.updateMatrixWorld();
  const point = new THREE.Vector3(x, y, z).project(restCamera);
  return { x: ((point.x + 1) / 2) * innerWidth, y: ((1 - point.y) / 2) * innerHeight };
}

// 大餅: 全体が画面に入るまで引く
function frameBoss() {
  if (game.boss) {
    lastBoss.height = game.boss.cm * 0.1;
    lastBoss.radius = game.boss.bubble.scale.x;
  }
  const distance = Math.max(
    8.5,
    3 / halfViewWidth(),
    (lastBoss.height + 4) / (1.55 * halfViewHeight()),
    (lastBoss.radius * 1.25) / halfViewWidth(),
  );
  goalPosition.set(0, 2 + distance * 0.27, distance);
  goalLookAt.set(0, lastBoss.height * 0.47 + 0.6, 0);
}

// ふだん: コンロが画面の下、富士山が上に来る
function frameGrill() {
  const zoomOut = game.screen === 'boom' ? 1.35 : 1 + 0.075 * Math.max(0, game.tallest - 1);
  const distance = Math.max(9.6, 3.25 / halfViewWidth()) * zoomOut;
  const pitch = isPortrait() ? 0.27 : 0.215;
  goalPosition.set(0, 1.2 + Math.sin(0.5) * distance, Math.cos(0.5) * distance);
  goalLookAt.set(0, goalPosition.y - Math.sin(pitch) * 10, goalPosition.z - Math.cos(pitch) * 10);
}

function updateGoal() {
  const bossJustEnded = game.screen === 'play' && game.phase === 'after' && game.phaseTime < 0.5;
  if (isEnding()) frameTower();
  else if (game.boss || bossJustEnded) frameBoss();
  else frameGrill();
}

// 目標の位置へ一気に移る（最初の表示と、演出を飛ばしたとき）
export function snapCamera() {
  updateGoal();
  position.copy(goalPosition);
  lookAt.copy(goalLookAt);
}

export function updateCamera(dt) {
  updateGoal();
  const k = approach(game.screen === 'end' ? 6 : 4, dt);
  position.lerp(goalPosition, k);
  lookAt.lerp(goalLookAt, k);
  camera.position.copy(position);
  game.shake = Math.max(0, game.shake - dt);
  if (!calm) {
    camera.position.x += rnd(-1, 1) * game.shake * 0.5;
    camera.position.y += rnd(-1, 1) * game.shake * 0.5;
  }
  camera.lookAt(lookAt);
  followCamera(camera.position);
}
