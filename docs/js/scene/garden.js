// 庭（木、鳥居）、縁側、門松。
import { THREE, addMesh, canvasTexture, material, scene } from '../core/renderer.js';
import { clamp, rnd } from '../core/utils.js';

const GROUND_Y = -1.5;
const red = material('#d8321f');
const snow = material('#f4f6ff');

// ---- 雪の積もった木 ----
const TREES = [ // [x, z, 大きさ]
  [-9, -20, 1.2], [-13, -27, 1.6], [-6, -34, 1.3], [9, -24, 1.5], [14, -31, 1.9], [5.5, -40, 1.4],
  [-20, -45, 2], [22, -48, 2.1], [-1, -62, 1.5], [12, -66, 1.8], [-13, -70, 1.8],
];
const treeMaterial = material('#2f5d50');
const trunkMaterial = material('#4a3022');
for (const [x, z, scale] of TREES) {
  const tree = new THREE.Group();
  tree.position.set(x, GROUND_Y, z);
  tree.scale.setScalar(scale);
  scene.add(tree);
  addMesh(new THREE.CylinderGeometry(0.18, 0.22, 1, 8), trunkMaterial, 0, 0.5, 0, tree);
  for (let i = 0; i < 3; i++) {
    addMesh(new THREE.ConeGeometry(1.3 - i * 0.3, 1.5, 12), treeMaterial, 0, 1.5 + i * 0.85, 0, tree);
    addMesh(new THREE.ConeGeometry(0.86 - i * 0.2, 1, 12), snow, 0, 1.79 + i * 0.85, 0, tree);
  }
}

// ---- 鳥居 ----
const torii = new THREE.Group();
torii.position.set(-3.4, GROUND_Y, -17);
scene.add(torii);
for (const x of [-1.5, 1.5]) addMesh(new THREE.CylinderGeometry(0.16, 0.2, 4, 14), red, x, 2, 0, torii);
addMesh(new THREE.BoxGeometry(4.6, 0.28, 0.4), red, 0, 4.05, 0, torii);
addMesh(new THREE.BoxGeometry(4.9, 0.14, 0.5), snow, 0, 4.26, 0, torii);
addMesh(new THREE.BoxGeometry(3.7, 0.2, 0.24), red, 0, 3.2, 0, torii);

// ---- 縁側 ----
const wood = canvasTexture(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#9a5f38';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) { // 木目
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '60,25,10' : '220,160,110'},${rnd(0.04, 0.14)})`;
    ctx.fillRect(rnd(0, w), 0, rnd(1, 5), h);
  }
  ctx.fillStyle = '#3d1f10';
  for (let i = 0; i < 4; i++) ctx.fillRect(i * 128, 0, 4, h); // 板の継ぎ目
});
wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
wood.repeat.set(5, 1);
const deck = addMesh(
  new THREE.BoxGeometry(34, 0.5, 16),
  new THREE.MeshStandardMaterial({ map: wood, roughness: 0.6 }),
  0, -0.25, 4.8,
);
deck.receiveShadow = true;

// ---- 門松 ----
const bamboo = material('#4f9a45');
const bambooCut = material('#f3e6a8');
const straw = material('#d6ab5c');
const rope = material('#8a5a22');
const pine = material('#1f6a3f');

function createKadomatsu(side) {
  const group = new THREE.Group();
  group.side = side; // -1が左、1が右
  group.velocity = new THREE.Vector3();
  group.spin = new THREE.Vector3();
  scene.add(group);

  for (const [x, height, z] of [[0, 4.4, 0.1], [-0.42, 3.6, -0.1], [0.42, 3, 0.1]]) {
    const geometry = new THREE.CylinderGeometry(0.24, 0.24, height, 20, 1);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) { // 竹の先を斜めに切る
      if (position.getY(i) > 0) position.setY(i, position.getY(i) - position.getZ(i) * 1.7);
    }
    geometry.computeVertexNormals();
    addMesh(geometry, [bamboo, bambooCut, bambooCut], x, height / 2, z, group);
    for (let y = 0.9; y < height - 0.5; y += 0.8) { // 節
      addMesh(new THREE.TorusGeometry(0.245, 0.025, 6, 20), bambooCut, x, y, z, group).rotation.x = Math.PI / 2;
    }
  }

  addMesh(new THREE.CylinderGeometry(0.85, 0.95, 1.5, 24), straw, 0, 0.75, 0, group);
  for (const y of [0.35, 1.15]) {
    addMesh(new THREE.TorusGeometry(0.92, 0.07, 8, 28), rope, 0, y, 0, group).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 16; i++) { // 松の葉
    const a = (i / 16) * 6.28;
    const leaf = addMesh(new THREE.ConeGeometry(0.12, 1.1, 5), pine, Math.cos(a) * 0.75, 1.75, Math.sin(a) * 0.6, group);
    leaf.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
  }
  for (let i = 0; i < 6; i++) { // 赤い実
    addMesh(new THREE.SphereGeometry(0.12, 10, 8), red, rnd(-0.7, 0.7), rnd(1.5, 1.9), 0.75, group);
  }
  return group;
}
export const kadomatsu = [createKadomatsu(-1), createKadomatsu(1)];

export function resetKadomatsu() {
  for (const k of kadomatsu) {
    k.position.set(k.side * 4.3, GROUND_Y, -4.6);
    k.rotation.set(0, 0, 0);
  }
}
resetKadomatsu();

// 大餅がふくらむと、門松が外側へなぎ倒される
export function pushKadomatsu(bossRadius) {
  for (const k of kadomatsu) k.rotation.z = -k.side * clamp((bossRadius - 2.2) / 3) * 1.25;
}

export function straightenKadomatsu(dt) {
  for (const k of kadomatsu) k.rotation.z *= Math.exp(-dt * 4);
}

export function launchKadomatsu() {
  for (const k of kadomatsu) {
    k.velocity.set(k.side * rnd(2, 4), rnd(19, 25), -3);
    k.spin.set(-2, rnd(-4, 4), -k.side * 4);
  }
}
