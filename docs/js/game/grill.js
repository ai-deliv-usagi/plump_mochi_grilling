// 網の上の普通の餅。並べる、ふくらませる、取る、破裂する。
import { BOSS_AT, COOK_TIME, GROWTH_MAX, GROWTH_STEP, MIN_PUFF, PLATES, SPEED, WARNING_HEAT } from '../core/config.js';
import { THREE, addMesh, scene } from '../core/renderer.js';
import { game } from '../core/state.js';
import { approach, calm, clamp, follow, lerp, rnd } from '../core/utils.js';
import { scatterCrumbs } from '../scene/effects.js';
import { NET_Y } from '../scene/konro.js';
import { tone } from '../ui/audio.js';
import { popAt } from '../ui/hud.js';
import { loseLife } from './lives.js';
import { FLAT_CM, createMochi, disposeMochi, pointOn, poseMochi } from './mochi.js';
import { throwToTower } from './tower.js';

// 指で押しやすいように、見た目より広い当たり判定を付ける
const hitGeometry = new THREE.BoxGeometry(1.45, 0.5, 1.4);
const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });

let nextIn = 0; // 次の餅を置くまでの秒数

export function resetGrill() {
  for (const slot of game.slots) {
    if (slot.mochi) disposeMochi(slot.mochi);
    slot.mochi = null;
  }
  nextIn = 0;
  game.tallest = 0;
}

// タイトルと開始直後は、同じ奥の2か所に置く
export function placeFirstMochi(firstHeat, secondHeat) {
  placeMochi(game.slots[0], firstHeat);
  placeMochi(game.slots[2], secondHeat);
}

// heat: 焼け具合。0で置いた直後、1で破裂
function placeMochi(slot, heat = 0) {
  const mochi = createMochi();
  mochi.heat = heat;
  mochi.drop = 1; // 上から落ちてくる残り
  mochi.phase = rnd(0, 9); // 揺れのずれ
  mochi.speed = (slot.heat * rnd(0.9, 1.1)) / COOK_TIME;
  mochi.warning = rnd(0.9, 1.2); // 破裂の何秒前から震えるか
  mochi.pushX = mochi.pushZ = 0; // 隣の餅に押された量
  const hitArea = addMesh(hitGeometry, hitMaterial, 0, 0.25, 0, mochi.group);
  hitArea.slot = mochi.slab.slot = mochi.bubble.slot = slot;
  mochi.group.position.set(slot.x, 4, slot.z);
  scene.add(mochi.group);
  slot.mochi = mochi;
}

// 空いている場所のうち、他の餅から遠いところに置く
export function supplyMochi(dt) {
  nextIn -= dt;
  const used = game.slots.filter((slot) => slot.mochi);
  const [, plates] = PLATES.filter(([from]) => from <= game.time).pop();
  if (used.length >= plates || nextIn > 0) return;
  const room = (slot) => Math.min(9, ...used.map((other) => Math.hypot(other.x - slot.x, other.z - slot.z)));
  const free = game.slots.filter((slot) => !slot.mochi);
  free.sort((a, b) => room(b) - room(a) + rnd(-1, 1));
  placeMochi(free[0]);
  nextIn = Math.max(0.1, lerp(0.5, 0.25, game.time / BOSS_AT));
}

// ---- 焼け具合 ----
const puffOf = (mochi) => clamp((mochi.heat - 0.28) / 0.72); // ふくらみ 0〜1
// 破裂の何秒前から「ギリ！」か。速いときも、ふくらみの終わりぎわだけにする
const warningOf = (mochi) =>
  Math.min(mochi.warning * Math.max(0.5, 1 - 0.06 * (game.round - 1)), WARNING_HEAT / mochi.nowSpeed);
const isWarning = (mochi) => mochi.timeLeft <= warningOf(mochi);

export function updateGrill(dt) {
  let tallest = 0;
  for (const slot of game.slots) {
    const { mochi } = slot;
    if (!mochi) continue;
    cook(slot, mochi, dt);
    tallest = Math.max(tallest, mochi.cm * 0.1);
    if (mochi.heat >= 1 && game.screen === 'play') {
      burst(slot);
      if (game.screen !== 'play') break;
    }
  }
  return tallest;
}

function cook(slot, mochi, dt) {
  const { clock, screen, time } = game;
  const playing = screen === 'play';
  if (mochi.drop > 0) {
    mochi.drop = Math.max(0, mochi.drop - dt * 4.5);
    mochi.group.position.set(slot.x, NET_Y + mochi.drop ** 2 * 3, slot.z);
  }

  const speed = mochi.speed * (playing ? follow(SPEED, time) : 1);
  mochi.heat += dt * speed;
  if (screen === 'title') mochi.heat = Math.min(mochi.heat, 0.8);
  // 破裂直後のスロー中は、続けて破裂しないように手前で待たせる
  const waitAt = 1 - speed * 0.35;
  if (game.slowTime > 0 && mochi.heat > waitAt) mochi.heat = Math.max(mochi.heat - dt * speed, waitAt);
  mochi.nowSpeed = speed;
  mochi.timeLeft = (1 - mochi.heat) / speed;

  const puff = puffOf(mochi);
  const hot = playing && isWarning(mochi);
  const danger = hot ? 1 - mochi.timeLeft / warningOf(mochi) : 0;
  mochi.cm = FLAT_CM + 9.5 * puff * puff * game.growth;
  const breathing = calm ? 0 : Math.sin(clock * 4 + mochi.phase) * 0.025 * puff;
  poseMochi(mochi, mochi.cm * (1 + danger * 0.08), {
    toast: clamp(mochi.heat * 1.25),
    anger: danger * 0.75,
    wobble: hot ? Math.sin(clock * 46) * 0.05 * (0.5 + danger) : breathing,
  });

  pushAway(slot, mochi, dt);
  const tremble = hot && !calm ? Math.sin(clock * 60 + mochi.phase) * 0.025 : 0;
  mochi.group.position.x = slot.x + clamp(mochi.pushX, -0.8, 0.8) + tremble;
  mochi.group.position.z = slot.z + clamp(mochi.pushZ, -0.5, 0.5);
}

// 大きくふくらんだ隣の餅に押される
function pushAway(slot, mochi, dt) {
  mochi.pushX *= Math.exp(-dt * 5);
  mochi.pushZ *= Math.exp(-dt * 5);
  for (const other of game.slots) {
    if (other === slot || !other.mochi) continue;
    const force = 0.12 * (other.mochi.cm * 0.1 - 1);
    if (force > 0) push(mochi, slot, other, force * dt * 7);
  }
}

function push(mochi, slot, from, force) {
  const x = slot.x - from.x;
  const z = slot.z - from.z;
  const distance = Math.hypot(x, z);
  mochi.pushX += (x / distance) * (force / distance);
  mochi.pushZ += (z / distance) * (force / distance);
}

export function updateGrowth(dt) {
  const goal = Math.min(GROWTH_MAX, 1 + game.streak * GROWTH_STEP);
  game.growth += (goal - game.growth) * approach(3, dt);
}

// ---- 取る・破裂する ----
export function takeMochi(slot) {
  const { mochi } = slot;
  if (!mochi || mochi.drop > 0) return;
  const puff = puffOf(mochi);
  if (puff < MIN_PUFF) { // まだ固い。跳ねるだけで取れない
    const at = pointOn(mochi, 0);
    at.y += 0.5;
    popAt('カチカチ', at, 24, '#b9c6ff');
    tone(200, 150, 0.08, 0.4, 'square');
    mochi.drop = calm ? 0 : 0.22;
    return;
  }

  slot.mochi = null;
  const at = pointOn(mochi, 1);
  if (isWarning(mochi)) {
    game.streak++;
    const { streak } = game;
    const pitch = 2 ** (Math.min(streak, 18) / 12); // 続けるほど高い音
    popAt(streak > 1 ? `ギリ！×${streak}` : 'ギリ！', at, clamp(30 + streak * 1.6, 30, 58), '#ffd23c');
    tone(420 * pitch, 900 * pitch, 0.16, 0.45, 'triangle');
  } else {
    popAt('ぷくっ', at, 26, '#fff');
    tone(330, 560, 0.12, 0.4, 'triangle');
  }
  throwToTower(mochi, { squash: puff }); // 早く取った餅ほど低くなる
}

function burst(slot) {
  const { mochi } = slot;
  slot.mochi = null;
  const at = pointOn(mochi, 0.5);
  scatterCrumbs(at, 26, clamp(mochi.cm / 11, 1, 2.6), true);
  disposeMochi(mochi);
  for (const other of game.slots) {
    if (other.mochi) push(other.mochi, other, slot, 0.5);
  }
  const isSafe = loseLife(at);
  if (!isSafe) popAt('パァン！', at, clamp(26 + mochi.cm, 34, 64), '#ff6a4a');
}

// 大餅の前に、残っている餅を全部タワーへ送る
export function clearGrillToTower() {
  for (const slot of game.slots) {
    if (!slot.mochi) continue;
    throwToTower(slot.mochi, { delay: rnd(0, 0.5) });
    slot.mochi = null;
  }
}

// ---- タップ ----
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
export function slotAt(clientX, clientY, camera) {
  pointer.set((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2);
  raycaster.setFromCamera(pointer, camera);
  const targets = [];
  for (const slot of game.slots) {
    slot.mochi?.group.traverse((mesh) => { if (mesh.slot) targets.push(mesh); });
  }
  return raycaster.intersectObjects(targets)[0]?.object.slot;
}
