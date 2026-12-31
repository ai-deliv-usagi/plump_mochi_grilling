// 飛び散る餅のかけら、炎と煙、湯気。
import { THREE, addMesh, material, radialTexture, scene } from '../core/renderer.js';
import { clamp, rnd } from '../core/utils.js';

const softTexture = radialTexture(64, 2, [
  [0, 'rgba(255,255,255,.8)'],
  [1, 'rgba(255,255,255,0)'],
]);
const softMaterial = (hex, opacity = 1) =>
  new THREE.SpriteMaterial({ transparent: true, depthWrite: false, map: softTexture, color: hex, opacity });

// ---- 餅のかけら ----
let crumbs = [];
const crumbGeometry = new THREE.SphereGeometry(1, 10, 8);
const whiteCrumb = material('#fff6e4');
const burntCrumb = material('#4a2412');

export function scatterCrumbs(at, count, power, withBurnt) {
  for (let i = 0; i < count; i++) {
    const mat = withBurnt && i % 3 === 0 ? burntCrumb : whiteCrumb;
    const crumb = addMesh(crumbGeometry, mat, at.x, at.y, at.z);
    crumb.size = rnd(0.05, 0.17) * power;
    crumb.scale.setScalar(crumb.size);
    crumb.velocity = new THREE.Vector3(rnd(-1, 1) * 4 * power, rnd(3, 8) * Math.sqrt(power), rnd(-1, 1) * 4 * power);
    crumb.life = rnd(0.7, 1.3);
    crumbs.push(crumb);
  }
}

function updateCrumbs(dt) {
  crumbs = crumbs.filter((crumb) => {
    crumb.life -= dt;
    crumb.velocity.y -= 16 * dt;
    crumb.position.addScaledVector(crumb.velocity, dt);
    crumb.scale.setScalar(crumb.size * clamp(crumb.life * 3));
    if (crumb.life > 0) return true;
    scene.remove(crumb);
    return false;
  });
}

// ---- 炎と煙 ----
let puffs = [];
export function addPuff(at, hex, { size, life, rise, spread }) {
  const puff = new THREE.Sprite(softMaterial(hex));
  puff.position.set(
    at.x + rnd(-1, 1) * spread,
    at.y + rnd(0, 0.6) * spread,
    at.z + rnd(-1, 1) * spread,
  );
  puff.size = size * rnd(0.7, 1.3);
  puff.life = puff.maxLife = life * rnd(0.7, 1.2);
  puff.velocity = new THREE.Vector3(rnd(-1, 1) * spread * 1.5, rise * rnd(0.4, 1.2), rnd(-1, 1) * spread);
  scene.add(puff);
  puffs.push(puff);
}

function removePuff(puff) {
  scene.remove(puff);
  puff.material.dispose();
}

function updatePuffs(dt) {
  puffs = puffs.filter((puff) => {
    puff.life -= dt;
    puff.position.addScaledVector(puff.velocity, dt);
    puff.velocity.multiplyScalar(Math.exp(-dt * 1.5));
    const left = puff.life / puff.maxLife;
    puff.scale.setScalar(puff.size * (1.6 - left));
    puff.material.opacity = clamp(left * 1.6);
    if (left > 0) return true;
    removePuff(puff);
    return false;
  });
}

// ---- 湯気 ----
export const steam = Array.from({ length: 16 }, () => {
  const sprite = new THREE.Sprite(softMaterial(0xffffff, 0.4));
  sprite.age = rnd(0, 1);
  sprite.position.set(rnd(-2, 2), 1, rnd(-1, 1));
  scene.add(sprite);
  return sprite;
});

export function updateSteam(dt, visible) {
  for (const sprite of steam) {
    sprite.age += dt * 0.45;
    if (sprite.age > 1) {
      sprite.age = 0;
      sprite.position.set(rnd(-2.2, 2.2), 1.2, rnd(-1.2, 1.2));
    }
    sprite.position.y = 1.2 + sprite.age * 2.4;
    sprite.scale.setScalar(0.4 + sprite.age * 1.4);
    sprite.material.opacity = visible ? 0.22 * Math.sin(sprite.age * 3.14) : 0;
  }
}

export function updateParticles(dt) {
  updatePuffs(dt);
  updateCrumbs(dt);
}

export function clearParticles() {
  for (const crumb of crumbs) scene.remove(crumb);
  for (const puff of puffs) removePuff(puff);
  crumbs = [];
  puffs = [];
}
