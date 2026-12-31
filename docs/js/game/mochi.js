// 餅1個の見た目。普通の餅、大餅、タワーの餅で共通に使う。
import { THREE, addMesh, canvasTexture, color, scene } from '../core/renderer.js';
import { clamp, rnd } from '../core/utils.js';

export const FLAT_CM = 2.8; // ふくらんでいない餅の厚み。3Dの中では1cm = 0.1

// 球を変形して作る。power が大きいほど四角く、lump が大きいほどでこぼこになる
function blobGeometry(power, sizeX, sizeY, sizeZ, lump) {
  const geometry = new THREE.SphereGeometry(1, 36, 26);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const square = Math.pow(Math.abs(x) ** power + Math.abs(y) ** power + Math.abs(z) ** power, -1 / power);
    const bump = 1 + lump * (Math.sin(x * 4 + 1) * Math.sin(z * 5) + 0.6 * Math.sin(y * 5 + x * 3));
    position.setXYZ(i, x * square * bump * sizeX, y * square * bump * sizeY, z * square * bump * sizeZ);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const slabGeometry = blobGeometry(5, 0.56, 0.14, 0.44, 0);
const bubbleGeometry = blobGeometry(2, 1, 1, 1, 0.03);

// 焼き目の模様
const toastTexture = (spots) => canvasTexture(512, 256, (ctx, w, h) => {
  for (let i = 0; i < spots; i++) {
    const x = rnd(0, w);
    const y = Math.pow(Math.random(), 1.5) * h * 0.5;
    const r = rnd(8, 36);
    for (const shift of [0, -w, w]) { // 左右の端をつなげる
      const rgb = Math.random() < 0.3 ? '105,48,14' : '201,122,44';
      const gradient = ctx.createRadialGradient(x + shift, y, 0, x + shift, y, r);
      gradient.addColorStop(0, `rgba(${rgb},.75)`);
      gradient.addColorStop(0.6, `rgba(${rgb},.45)`);
      gradient.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(x + shift - r, y - r, r * 2, r * 2);
    }
  }
});
const slabToast = toastTexture(70);
const bubbleToast = toastTexture(46);

const WHITE = color('#fffaf0');
const CREAM = color('#ffe6b8');
const ANGRY = color('#ff9a70');
const TOAST_SCALE = 1.012; // 焼き目は本体より少しだけ大きくして重ねる

export function createMochi() {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({
    color: WHITE.clone(),
    roughness: 0.55,
    emissive: color('#fff0d8'),
    emissiveIntensity: 0.12,
  });
  const toastMaterial = (map) =>
    new THREE.MeshStandardMaterial({ map, transparent: true, opacity: 0, roughness: 0.7, depthWrite: false });

  const slab = addMesh(slabGeometry, body, 0, 0.14, 0, group);
  const slabSkin = addMesh(slabGeometry, toastMaterial(slabToast), 0, 0.142, 0, group);
  const bubble = addMesh(bubbleGeometry, body, 0, 0.2, 0, group);
  const bubbleSkin = addMesh(bubbleGeometry, toastMaterial(bubbleToast), 0, 0.2, 0, group);
  slabSkin.scale.setScalar(TOAST_SCALE);
  slab.castShadow = bubble.castShadow = slab.receiveShadow = true;
  group.rotation.y = rnd(-0.25, 0.25);
  bubble.rotation.y = bubbleSkin.rotation.y = rnd(0, 6);

  return { group, body, slab, slabSkin, bubble, bubbleSkin, cm: FLAT_CM };
}

// 大餅は台も大きい
export function enlargeSlab(mochi) {
  mochi.slab.scale.set(3.2, 2, 3.4);
  mochi.slabSkin.scale.copy(mochi.slab.scale).multiplyScalar(TOAST_SCALE);
  mochi.slab.position.y = 0.28;
  mochi.slabSkin.position.y = 0.285;
}

// toast: 焼き目の濃さ(0〜1)、anger: 赤み(0〜1)、wobble: 震え、minRadius: ふくらみの最小の太さ
export function poseMochi(mochi, cm, { toast, anger = 0, wobble = 0, minRadius = 0 }) {
  const height = Math.max(0.02, cm * 0.1 - 0.28);
  const radius = height < 0.05
    ? 0.05
    : 0.24 + 0.3 * Math.min(height, 0.7) + 0.22 * Math.max(0, height - 0.7);
  for (const mesh of [mochi.bubble, mochi.bubbleSkin]) {
    const k = mesh === mochi.bubbleSkin ? TOAST_SCALE : 1;
    mesh.scale.set(
      radius * (1 + wobble) * k,
      (height / 2 + 0.09) * (1 - wobble) * k,
      radius * (1 - wobble * 0.4) * k,
    );
    if (minRadius) mesh.scale.x = mesh.scale.z = Math.max(mesh.scale.x, minRadius);
    mesh.position.y = 0.15 + height / 2;
    mesh.visible = height > 0.04;
  }
  mochi.body.color.copy(WHITE).lerp(CREAM, toast * 0.7).lerp(ANGRY, anger);
  mochi.slabSkin.material.opacity = toast;
  mochi.bubbleSkin.material.opacity = clamp(toast * 1.3 - 0.3);
}

function setClipping(mochi, clippingPlanes) {
  for (const mat of [mochi.body, mochi.slabSkin.material, mochi.bubbleSkin.material]) {
    mat.clippingPlanes = clippingPlanes;
    mat.needsUpdate = true;
  }
}
export const letMochiFall = (mochi) => setClipping(mochi, null);

// タワーに積んだ餅は、赤みを消して落ち着いた色にする。clippingPlanes より下は描かない
export function coolMochi(mochi, clippingPlanes) {
  setClipping(mochi, clippingPlanes);
  mochi.body.color.copy(WHITE).lerp(CREAM, 0.6);
  mochi.group.traverse((mesh) => { mesh.castShadow = false; });
}

// 位置はワールド座標。ratio は餅の高さのどのあたりか
export function pointOn(mochi, ratio) {
  const point = mochi.group.position.clone();
  point.y += mochi.cm * 0.1 * ratio;
  return point;
}

export function disposeMochi(mochi) {
  scene.remove(mochi.group);
  mochi.body.dispose();
  mochi.slabSkin.material.dispose();
  mochi.bubbleSkin.material.dispose();
}
