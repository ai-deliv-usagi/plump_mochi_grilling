// 取った餅を積むタワー。高さがそのままスコアになる。
import { THREE, addMesh, material, scene } from '../core/renderer.js';
import { game, isEnding } from '../core/state.js';
import { approach, clamp, lerp, rnd } from '../core/utils.js';
import { tone } from '../ui/audio.js';
import { coolMochi, disposeMochi, letMochiFall } from './mochi.js';

const BASE_Y = -1.5;
const PILE_Y = 1.62; // 台の上面
export const STAND_TOP = BASE_Y + PILE_Y; // 台の上面のワールド座標
const VISIBLE_HEIGHT = 4; // プレイ中に台の上へ出しておく高さ

export const tower = new THREE.Group();
tower.position.set(2.5, BASE_Y, -9);
scene.add(tower);
const lacquer = material('#c8232c', { roughness: 0.3 });
const gold = material('#e9b93a', { roughness: 0.35 });
const paper = material('#ffffff');
addMesh(new THREE.BoxGeometry(2.2, 1.3, 2.2), lacquer, 0, 0.65, 0, tower);
addMesh(new THREE.BoxGeometry(3.7, 0.24, 3), lacquer, 0, 1.4, 0, tower);
addMesh(new THREE.BoxGeometry(3.8, 0.08, 3.1), gold, 0, 1.54, 0, tower);
addMesh(new THREE.BoxGeometry(3.3, 0.04, 2.6), paper, 0, 1.6, 0, tower);
const pile = new THREE.Group();
pile.position.y = PILE_Y;
tower.add(pile);

function createMikan() {
  const group = new THREE.Group();
  addMesh(new THREE.SphereGeometry(0.62, 28, 20), material('#ff8a14', { roughness: 0.5 }), 0, 0.5, 0, group).scale.y = 0.82;
  const leaf = addMesh(new THREE.SphereGeometry(0.3, 12, 8), material('#2f8a3a'), 0.24, 1.06, 0, group);
  leaf.scale.set(1, 0.12, 0.5);
  leaf.rotation.z = 0.25;
  addMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6), material('#4c6b2a'), 0, 1.06, 0, group);
  group.visible = false;
  pile.add(group);
  return group;
}
const mikan = createMikan();

// 台の上面より下は描かない
const cutBelowStand = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -STAND_TOP)];

let stack = []; // { mochi, cm, y }
let sink = 0; // プレイ中は餅を台の中へ沈めて、てっぺんを画面に入れておく
let jolt = 0; // 積んだときの揺れ
let lean = 0; // 結果画面で揺らしたときのしなり
let fallen = []; // 崩れ落ちた餅とみかん

export const lastPiece = () => stack[stack.length - 1];
export const towerHeight = () => stack.reduce((sum, piece) => sum + piece.cm * 0.1, 0);
// 終わりの演出で、カメラが下から上まで登る秒数
export const climbTime = () => clamp(0.5 + towerHeight() * 0.006, 0.6, 1.5);

// ---- 餅を取ってから積むまで ----
// squash: 積んだときに高さを縮める割合。delay: 飛び始めるまでの間（0〜）
export function throwToTower(mochi, { squash = 1, delay = 0 } = {}) {
  mochi.squash = squash;
  mochi.from = mochi.group.position.clone();
  mochi.progress = -delay;
  game.flying.push(mochi);
}

function land(mochi) {
  scene.remove(mochi.group);
  const y = towerHeight();
  mochi.group.position.set(rnd(-0.1, 0.1), y, rnd(-0.08, 0.08));
  mochi.group.rotation.set(0, rnd(0, 6), 0);
  mochi.thin = Math.min(1, (mochi.isBoss ? 3 : 1.9) / mochi.bubble.scale.x); // 太すぎる餅は細くする
  mochi.bounce = 1;
  coolMochi(mochi, cutBelowStand);
  pile.add(mochi.group);
  const cm = mochi.cm * mochi.squash;
  stack.push({ mochi, cm, y });
  game.total += cm;
  jolt = mochi.isBoss ? 1.6 : 0.6;
  if (mochi.isBoss) {
    game.shake = 0.35;
    tone(120, 45, 0.35, 0.9);
  }
}

export function updateFlying(dt) {
  for (let i = game.flying.length; i--;) {
    const mochi = game.flying[i];
    const { from, group } = mochi;
    mochi.progress += dt * (mochi.isBoss ? 1.5 : 2.6);
    const t = clamp(mochi.progress);
    const arc = 1 - (1 - t) ** 2;
    const goalY = BASE_Y + pile.position.y + towerHeight();
    group.position.set(
      lerp(from.x, tower.position.x, arc),
      lerp(from.y, goalY, arc) + Math.sin(t * 3.14) * 2.6,
      lerp(from.z, tower.position.z, arc),
    );
    group.rotation.x = -t * 6.28;
    group.scale.setScalar(lerp(1, mochi.isBoss ? 0.35 : 1, t));
    if (t >= 1) {
      game.flying.splice(i, 1);
      land(mochi);
    }
  }
}

export function landAllFlying() {
  for (const mochi of game.flying) land(mochi);
  game.flying = [];
}

// ---- 毎フレーム ----
export function updateTower(dt) {
  const { clock } = game;
  updateFallen(dt);
  const height = towerHeight();
  jolt *= Math.exp(-dt * 3);
  sink += ((isEnding() || game.screen === 'title' ? 0 : Math.max(0, height - VISIBLE_HEIGHT)) - sink) * approach(5, dt);
  pile.position.y = PILE_Y - sink;
  for (const { mochi, cm, y } of stack) {
    mochi.bounce *= Math.exp(-dt * 6);
    const up = y / Math.max(height, 1); // 上の餅ほど大きく揺れる
    const bend = bendAt(y, height);
    mochi.group.rotation.z = -bend.angle;
    mochi.group.position.x = bend.x + Math.sin(clock * 1.5 + y * 0.35) * 0.12 * up + Math.sin(clock * 16 + y) * jolt * 0.1 * up;
    const wide = (1 + mochi.bounce * 0.3) * mochi.thin;
    mochi.group.scale.set(wide, (1 - mochi.bounce * 0.35) * mochi.squash, wide);
    mochi.group.visible = y + cm * 0.1 > sink; // 全部沈んだ餅は描かない
  }
}

// ---- 結果画面で揺らして崩す（操作は wobble.js） ----
const BEND_SPAN = 30; // しなるのは上のこの長さだけ。画面に映る範囲に合わせてある

export function bendTower(amount) {
  lean = amount;
}

function bendAt(y, height) {
  const span = Math.min(height, BEND_SPAN);
  const up = span ? clamp((y - (height - span)) / span) : 0;
  return { x: lean * span * 0.5 * up ** 1.6, angle: lean * 0.8 * up ** 0.6 };
}

// 地面と縁側の高さ。台の上面を0とした、落ちた餅の置き場所
const DECK_FRONT = 5.9; // 台からここまで手前に来ると縁側の上
const groundAt = (z) => -STAND_TOP + (z > DECK_FRONT ? 0.1 : BASE_Y + 0.2);
const GRAVITY = 22;

// 台の手前の、画面に映るところへ落とす
function startFall(object, direction) {
  const spread = 1 + Math.min(1, fallen.length / 60); // 数が多いほど広く散らばる
  const goalX = direction * rnd(-1.6, 2.4) * spread - 0.8;
  const goalZ = rnd(3, 9.5);
  const up = rnd(0.5, 2.5);
  const drop = object.position.y - groundAt(goalZ);
  const seconds = (up + Math.sqrt(up * up + 2 * GRAVITY * drop)) / GRAVITY;
  object.velocity = new THREE.Vector3((goalX - object.position.x) / seconds, up, (goalZ - object.position.z) / seconds);
  object.spin = -direction * rnd(2, 5);
  fallen.push(object);
}

export const isCollapsing = () => fallen.length > 0;

// 一番上の餅を落とす。みかんは最初の餅と一緒に落ちる。もう餅がなければ false
export function dropTopPiece(direction) {
  const piece = stack.pop();
  if (!piece) return false;
  if (mikan.visible && !mikan.velocity) startFall(mikan, direction);
  letMochiFall(piece.mochi); // 台より下の地面でも見えるようにする
  startFall(piece.mochi.group, direction);
  piece.mochi.group.userData.mochi = piece.mochi;
  return true;
}

function updateFallen(dt) {
  for (const object of fallen) {
    if (object.resting) continue;
    object.velocity.y -= GRAVITY * dt;
    object.position.addScaledVector(object.velocity, dt);
    object.rotation.z += object.spin * dt;
    const ground = groundAt(object.position.z);
    if (object.position.y > ground || object.velocity.y > 0) continue;
    object.position.y = ground;
    object.resting = object.velocity.y > -3;
    object.velocity.multiplyScalar(0.3);
    object.velocity.y = Math.min(-object.velocity.y, 5);
    object.spin *= 0.5;
  }
}

function clearFallen() {
  for (const object of fallen) {
    object.velocity = null;
    object.resting = false;
    object.rotation.set(0, 0, 0);
    if (object === mikan) continue;
    pile.remove(object);
    disposeMochi(object.userData.mochi);
  }
  fallen = [];
}

// 最後にみかんを乗せる。since は落ち始めてからの秒数
export function dropMikan(since, dt) {
  if (mikan.velocity) return; // もう崩れ落ちた
  const height = towerHeight();
  const fall = (seconds) => clamp(seconds / 0.35);
  mikan.visible = true;
  const bend = bendAt(height, height);
  mikan.rotation.z = -bend.angle;
  mikan.position.set(
    bend.x + Math.sin(game.clock * 1.5 + height * 0.35) * 0.12,
    height - 0.05 + (1 - fall(since) ** 2) * 6,
    0,
  );
  if (fall(since) >= 1 && fall(since - dt) < 1) {
    tone(500, 250, 0.18, 0.6);
    jolt = 0.8;
    game.shake = 0.15;
  }
}

export function raiseTower() {
  sink = 0;
  pile.position.y = PILE_Y;
}

export function resetTower() {
  for (const mochi of game.flying) disposeMochi(mochi);
  game.flying = [];
  for (const { mochi } of stack) {
    pile.remove(mochi.group);
    disposeMochi(mochi);
  }
  stack = [];
  clearFallen();
  mikan.visible = false;
  raiseTower();
}
