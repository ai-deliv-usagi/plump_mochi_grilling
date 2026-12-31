import { $ } from './utils.js';

// Three.js は index.html のscriptタグで読み込む
export const THREE = window.THREE;

// WebGLが使えない端末ではここで例外になり、main.js が案内を出す
export const renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true });
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

export const scene = new THREE.Scene();

// ---- 物を作るときの共通部品 ----
export const color = (hex) => new THREE.Color(hex).convertSRGBToLinear();

export const material = (hex, options = {}) =>
  new THREE.MeshStandardMaterial({ color: color(hex), roughness: 0.8, ...options });

export function addMesh(geometry, mat, x = 0, y = 0, z = 0, parent = scene) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  return texture;
}

// 中心から外へぼける円。stops は [位置, 色] の並び
export const radialTexture = (size, innerRadius, stops) =>
  canvasTexture(size, size, (ctx) => {
    const c = size / 2;
    const gradient = ctx.createRadialGradient(c, c, innerRadius, c, c, c);
    for (const [at, css] of stops) gradient.addColorStop(at, css);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });
