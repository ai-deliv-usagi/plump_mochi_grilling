// 高さ比べの相手を、餅タワーの隣の台に立てる。絵を切り抜いた、厚みのある立て看板。
// 画面に見えているタワーをスコア全体とみなし、同じ比率の大きさにする。
import { THREE, addMesh, material, scene } from '../core/renderer.js';
import { approach, clamp } from '../core/utils.js';
import { STAND_TOP, tower, towerHeight } from '../game/tower.js';
import { projectAtResult, setTowerDrop } from './camera.js';
import { kadomatsu } from './garden.js';

const TEXTURE_HEIGHT = 1024;
const LAYERS = 10; // 重ねて厚みに見せる枚数
const TURN = 0.3; // タワーの方へ少し向ける角度
const FROM_TOWER = 2.6; // タワーの中心から看板の端まで
const MIN_HEIGHT = 1.2;
const EDGE_MARGIN = 14; // 画面の端に空けておく幅(px)

const group = new THREE.Group();
group.visible = false;
scene.add(group);

// 台。高いタワーでは画面の下に隠れるので、柱は長くしておく
const lacquer = material('#c8232c', { roughness: 0.3 });
const gold = material('#e9b93a', { roughness: 0.35 });
const stand = new THREE.Group();
group.add(stand);
addMesh(new THREE.BoxGeometry(0.3, 60, 1.6), lacquer, 0, -30.3, 0, stand);
addMesh(new THREE.BoxGeometry(1, 0.24, 2.4), lacquer, 0, -0.2, 0, stand);
addMesh(new THREE.BoxGeometry(1.03, 0.08, 2.5), gold, 0, -0.04, 0, stand);

const frontMaterial = new THREE.MeshStandardMaterial({
  roughness: 0.75, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide,
  emissive: 0xffffff, emissiveIntensity: 0.22, // 逆光でも暗くなりすぎないように
});
const edgeMaterial = new THREE.MeshStandardMaterial({
  color: 0xd9b27c, roughness: 0.9, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide,
});
const board = new THREE.Group();
board.rotation.y = TURN;
group.add(board);
const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); // 下端を原点にする
for (let i = 0; i < LAYERS; i++) {
  addMesh(plane, i ? edgeMaterial : frontMaterial, 0, 0, -i / LAYERS, board);
}

let current = null; // { ratio, towerHeight, aspect, panelTop }
let homeY = 0;

// ---- 絵の読み込み ----
const textures = new Map();
async function loadTexture(name) {
  const response = await fetch(`images/${name}.svg`);
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(await response.text())}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.height = TEXTURE_HEIGHT;
  canvas.width = Math.round((TEXTURE_HEIGHT * image.naturalWidth) / image.naturalHeight);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = 4;
  return { texture, aspect: canvas.width / canvas.height };
}

// panelTop: 結果パネルの上端(px)。そこから下は隠れる
export async function showExhibit(thing, score, panelTop) {
  const exhibit = { ratio: thing.cm / Math.max(score, 1), towerHeight: towerHeight(), panelTop };
  current = exhibit;
  if (!textures.has(thing.image)) textures.set(thing.image, loadTexture(thing.image));
  try {
    const { texture, aspect } = await textures.get(thing.image);
    if (current !== exhibit) return; // 読み込み中に次のプレイが始まった
    exhibit.aspect = aspect;
    frontMaterial.map = frontMaterial.emissiveMap = texture;
    edgeMaterial.map = texture;
    frontMaterial.needsUpdate = edgeMaterial.needsUpdate = true;
    place();
    group.visible = true;
    kadomatsu[0].visible = false; // 左の門松は看板の前に重なるので下げる
  } catch {
    textures.delete(thing.image); // 絵が読めなくても、結果はそのまま見せる
  }
}

export function hideExhibit() {
  current = null;
  group.visible = false;
  kadomatsu[0].visible = true;
  setTowerDrop(0);
}

export function setPanelTop(panelTop) {
  if (!current?.aspect) return;
  current.panelTop = panelTop;
  place();
}

// ---- 大きさと位置 ----
// 引き終わった画面で、タワーがどれだけ見えているか
function measure() {
  const { x, z } = tower.position;
  const topY = STAND_TOP + current.towerHeight;
  const top = projectAtResult(x, topY, z);
  const base = projectAtResult(x, STAND_TOP, z).y;
  const unit = projectAtResult(x, topY - 1, z).y - top.y; // 3Dの長さ1が何pxか
  const floor = clamp(base, 0, current.panelTop); // 高いタワーの根元はパネルに隠れている
  return {
    unit,
    visible: base <= current.panelTop ? current.towerHeight : (floor - top.y) / unit,
    room: (top.x - EDGE_MARGIN) / unit - FROM_TOWER, // 左に置ける幅
  };
}

function place() {
  let drop = 0;
  let view;
  let tallest;
  for (let i = 0; i < 8; i++) { // 下げると根元の見え方も変わるので、合うまで少しずつ直す
    setTowerDrop(drop);
    view = measure();
    tallest = view.room / (current.aspect * Math.cos(TURN)); // 幅に収まる一番の高さ
    const tooTall = view.visible - tallest / current.ratio;
    if (tooTall < 0.05) break;
    drop += tooTall; // 横長の絵は、タワーの方を下げて比率を合わせる
  }
  const height = Math.min(Math.max(view.visible * current.ratio, MIN_HEIGHT), tallest);
  const width = height * current.aspect;
  board.scale.set(width, height, Math.min(0.9, 0.15 + height * 0.05));
  stand.scale.x = width * Math.cos(TURN) + 0.7;
  homeY = STAND_TOP + current.towerHeight - view.visible;
  group.position.set(tower.position.x - FROM_TOWER - (width * Math.cos(TURN)) / 2, homeY, tower.position.z);
}

// タワーが崩れて低くなったら、カメラと一緒に地面まで降りる
export function updateExhibit(dt) {
  if (!current?.aspect) return;
  const goal = Math.max(STAND_TOP, homeY - (current.towerHeight - towerHeight()));
  group.position.y += (goal - group.position.y) * approach(4, dt);
}
