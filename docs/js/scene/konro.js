// 餅を焼くコンロ。ライフが減ると壊れ、最後はバラバラに飛ぶ。
import { THREE, addMesh, color, material, radialTexture, scene } from '../core/renderer.js';
import { rnd } from '../core/utils.js';

const WIDTH = 5.4;
const DEPTH = 3.9;
export const NET_Y = 1.1; // 網の上の高さ

// 爆発で飛び散る部品。元の位置を覚えておいて戻せるようにする
const parts = [];
function addPart(mesh) {
  mesh.homePosition = mesh.position.clone();
  mesh.homeRotation = mesh.rotation.clone();
  mesh.velocity = new THREE.Vector3();
  mesh.spin = new THREE.Vector3();
  parts.push(mesh);
  return mesh;
}

// ---- 本体 ----
const clay = material('#d9bd92');
function createWall(width, depth, x, z) {
  const wall = addMesh(new THREE.BoxGeometry(width, 1.05, depth), clay, x, 0.53, z);
  wall.castShadow = wall.receiveShadow = true;
  return addPart(wall);
}
createWall(WIDTH + 0.35, 0.35, 0, -DEPTH / 2); // 奥
const frontWall = createWall(WIDTH + 0.35, 0.35, 0, DEPTH / 2);
const leftWall = createWall(0.35, DEPTH, -WIDTH / 2, 0);
const rightWall = createWall(0.35, DEPTH, WIDTH / 2, 0);
addPart(addMesh(new THREE.BoxGeometry(WIDTH, 0.1, DEPTH), material('#1c1210'), 0, 0.1, 0)); // 底
for (const x of [-1.4, 0, 1.4]) { // 空気穴
  addMesh(new THREE.BoxGeometry(0.9, 0.26, 0.05), material('#2a1712'), x, -0.13, 0.18, frontWall);
}

// ---- ヒビ（前面に貼り付け、ライフに合わせて表示する） ----
const crackMaterial = material('#24110b');
function createCracks(starts) { // starts は [始まりのx, 進む向き]
  const group = new THREE.Group();
  frontWall.add(group);
  for (const [startX, direction] of starts) {
    let x = startX;
    let y = 0.52;
    for (let i = 0; i < 5; i++) {
      const nextX = x + direction * (i % 2 ? -0.1 : 0.24);
      const nextY = y - 0.2;
      const line = addMesh(
        new THREE.BoxGeometry(0.05 + 0.015 * (5 - i), Math.hypot(nextX - x, 0.2) + 0.04, 0.04),
        crackMaterial, (x + nextX) / 2, (y + nextY) / 2, 0.18, group,
      );
      line.rotation.z = Math.atan2(nextX - x, 0.2);
      x = nextX;
      y = nextY;
    }
  }
  return group;
}
const smallCracks = createCracks([[-2, 1], [0.75, -1]]);
const bigCracks = createCracks([[-0.7, 1], [2, -1], [-2.5, -1], [1.3, 1]]);

// ---- 炭と火 ----
const coals = [];
for (let i = 0; i < 60; i++) {
  const mat = material('#2a1a18', { emissive: color('#ff4a12'), emissiveIntensity: 1 });
  const coal = addMesh(
    new THREE.IcosahedronGeometry(rnd(0.24, 0.4), 0), mat,
    rnd(-2.35, 2.35), rnd(0.2, 0.42), rnd(-1.6, 1.6),
  );
  coal.rotation.set(rnd(0, 3), rnd(0, 3), 0);
  coal.flicker = rnd(0, 6);
  coals.push(addPart(coal));
}
const fireLight = new THREE.PointLight(color('#ff6a1c'), 1.6, 9, 1.5);
fireLight.position.set(0, 0.75, 0.2);
scene.add(fireLight);

export function updateFire(clock, heat) {
  const flicker = 1 + Math.sin(clock * 9) * 0.06 + Math.sin(clock * 23) * 0.05;
  fireLight.intensity = 1.5 * flicker * heat;
  for (const coal of coals) {
    coal.material.emissiveIntensity = (0.75 + 0.35 * Math.sin(clock * 2.3 + coal.flicker)) * heat;
  }
}

// ---- 網 ----
const steel = material('#b9bcc4', { metalness: 0.6, roughness: 0.35 });
function createWires(count, length, spacing, alongDepth) {
  const wires = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, length, 6), steel, count);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(alongDepth ? Math.PI / 2 : 0, 0, alongDepth ? 0 : Math.PI / 2),
  );
  const scale = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spacing;
    const position = new THREE.Vector3(alongDepth ? offset : 0, 1.09, alongDepth ? 0 : offset);
    wires.setMatrixAt(i, matrix.compose(position, rotation, scale));
  }
  scene.add(wires);
  return addPart(wires);
}
const depthWires = createWires(17, DEPTH + 0.3, 0.33, true);
const widthWires = createWires(12, WIDTH + 0.3, 0.33, false);

// ---- 爆発の焦げ跡 ----
const scorch = addMesh(
  new THREE.CircleGeometry(6, 40),
  new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: radialTexture(128, 8, [
      [0, 'rgba(12,6,4,.95)'],
      [0.5, 'rgba(20,10,6,.7)'],
      [1, 'rgba(20,10,6,0)'],
    ]),
  }),
  0, 0.02, 0.5,
);
scorch.rotation.x = -Math.PI / 2;
scorch.scale.y = 0.8;
scorch.visible = false;

// ---- 壊れ方 ----
// burstCount: これまでの破裂回数。0なら新品に戻る
export function setDamage(burstCount) {
  scorch.visible = false;
  smallCracks.visible = burstCount >= 1;
  bigCracks.visible = burstCount >= 2;
  for (const part of parts) {
    part.position.copy(part.homePosition);
    part.rotation.copy(part.homeRotation);
    part.velocity.set(0, 0, 0);
    part.spin.set(0, 0, 0);
    part.visible = true;
  }
  if (burstCount >= 1) {
    rightWall.rotation.z = -0.13;
    rightWall.position.x += 0.12;
    frontWall.rotation.y = 0.02;
    depthWires.rotation.z = -0.012;
  }
  if (burstCount >= 2) {
    rightWall.rotation.z = -0.42;
    rightWall.position.x += 0.32;
    rightWall.position.y -= 0.1;
    leftWall.rotation.z = 0.2;
    leftWall.position.x -= 0.15;
    frontWall.rotation.set(0.16, 0.05, -0.035);
    frontWall.position.z += 0.16;
    depthWires.rotation.set(0.015, 0, -0.03);
    widthWires.rotation.z = 0.025;
    coals.forEach((coal, i) => { // 炭がこぼれる
      if (i % 6 === 0) coal.position.set(rnd(2.9, 4.2), 0.18, rnd(-1.6, 2.4));
    });
  }
}

export function launchKonro() {
  for (const part of parts) {
    const { x, z } = part.position;
    part.velocity.set(x * rnd(1.5, 3.5) + rnd(-2, 2), rnd(9, 20), z * rnd(1.5, 3) + rnd(-3, 2));
    part.spin.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9));
  }
  scorch.visible = true;
}

export function hideKonro() {
  for (const part of parts) part.visible = false;
}

export const konroParts = parts;
