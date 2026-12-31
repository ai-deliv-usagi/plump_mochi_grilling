// 空、初日の出、富士山、光。updateDaylight(0〜1) で夜から朝へ変わる。
import { THREE, addMesh, color, material, radialTexture, scene } from '../core/renderer.js';
import { clamp, lerp, rnd } from '../core/utils.js';

const ambient = new THREE.HemisphereLight(0xffffff, 0x6b4a3a, 0.5);
const sunlight = new THREE.DirectionalLight(0xffffff, 0.6);
sunlight.position.set(-5, 11, 5);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
Object.assign(sunlight.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
scene.add(ambient, sunlight);

// ---- 空 ----
const skyColors = {
  top: { value: new THREE.Color() },
  middle: { value: new THREE.Color() },
  bottom: { value: new THREE.Color() },
};
const sky = addMesh(
  new THREE.SphereGeometry(600, 32, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyColors,
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 top, middle, bottom;
      varying vec3 dir;
      void main() {
        float y = max(normalize(dir).y, 0.);
        vec3 low = mix(bottom, middle, smoothstep(0., .13, y));
        gl_FragColor = vec4(mix(low, top, smoothstep(.1, .6, y)), 1.);
      }`,
  }),
);
// 夜、夜明け、朝の [上, 中, 下] の色
const SKY_STEPS = [
  ['#0b1034', '#1c2560', '#3a3f86'],
  ['#2b3b86', '#c2607c', '#ffa05a'],
  ['#4aa3e0', '#a9dcf2', '#ffe9b8'],
].map((row) => row.map((hex) => new THREE.Color(hex)));

function createStars() {
  const points = [];
  for (let i = 0; i < 350; i++) {
    const around = rnd(-1.5, 1.5);
    const up = rnd(0.08, 1.2);
    points.push(
      Math.sin(around) * Math.cos(up) * 500,
      Math.sin(up) * 500,
      -Math.cos(around) * Math.cos(up) * 500,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const stars = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true }),
  );
  scene.add(stars);
  return stars;
}
const stars = createStars();

// ---- 初日の出 ----
const glow = new THREE.Sprite(new THREE.SpriteMaterial({
  depthWrite: false,
  transparent: true,
  map: radialTexture(256, 20, [
    [0, 'rgba(255,220,150,.95)'],
    [0.3, 'rgba(255,150,80,.4)'],
    [1, 'rgba(255,120,60,0)'],
  ]),
}));
glow.scale.set(160, 160, 1);
scene.add(glow);
const sun = addMesh(new THREE.CircleGeometry(8.5, 48), new THREE.MeshBasicMaterial({ color: color('#ff5a2c') }));

// ---- 富士山と山並み ----
const fujiMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
function createFuji() {
  const geometry = new THREE.CylinderGeometry(5, 62, 26, 72, 24, true);
  const position = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const height = (position.getY(i) + 13) / 26;
    const angle = Math.atan2(position.getX(i), position.getZ(i));
    const radius = 5 + 57 * Math.pow(1 - height, 1.5); // 裾が広がる形
    position.setX(i, Math.sin(angle) * radius);
    position.setZ(i, Math.cos(angle) * radius);
    const snowLine = 0.62 + 0.09 * Math.sin(angle * 17) + 0.05 * Math.sin(angle * 41);
    const c = color(height > snowLine ? '#ffffff' : '#5b6fb0');
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  addMesh(geometry, fujiMaterial, -14, 11, -190);
}
createFuji();

const hillMaterial = new THREE.MeshBasicMaterial();
for (const [x, width] of [[-70, 30], [-30, 22], [18, 26], [60, 34], [100, 30]]) {
  addMesh(new THREE.SphereGeometry(1, 24, 12), hillMaterial, x, -3, -125).scale.set(width, rnd(7, 10), 10);
}

// ---- 雪の地面 ----
const snowMaterial = material('#e6ecff');
const ground = addMesh(new THREE.PlaneGeometry(1200, 700), snowMaterial, 0, -1.5, 0);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

const HILL_NIGHT = color('#141a40');
const HILL_DAY = color('#5d7fa6');
const SNOW_NIGHT = color('#5a66a8');
const SNOW_DAY = color('#dccfd2');

export function updateDaylight(day) {
  const step = day < 0.5 ? 0 : 1;
  const blend = day < 0.5 ? day * 2 : day * 2 - 1;
  ['top', 'middle', 'bottom'].forEach((name, i) => {
    skyColors[name].value.copy(SKY_STEPS[step][i]).lerp(SKY_STEPS[step + 1][i], blend);
  });
  stars.material.opacity = clamp(1 - day * 1.8);

  const sunY = lerp(-14, 30, day);
  sun.position.set(-14, sunY, -215);
  glow.position.set(-17, sunY * 1.22, -262);
  glow.material.opacity = clamp(day * 1.5);

  fujiMaterial.color.setRGB(lerp(0.16, 1, day), lerp(0.18, 0.86, day), lerp(0.42, 0.9, day));
  hillMaterial.color.copy(HILL_NIGHT).lerp(HILL_DAY, day);
  snowMaterial.color.copy(SNOW_NIGHT).lerp(SNOW_DAY, day);
  ambient.intensity = lerp(0.42, 0.72, day);
  sunlight.intensity = lerp(0.4, 0.85, day);
  sunlight.color.setRGB(lerp(0.75, 1, day), lerp(0.8, 0.86, day), lerp(1, 0.66, day));
}

// 空と星はカメラについていく（どこまで引いても端が見えない）
export function followCamera(position) {
  sky.position.copy(position);
  stars.position.copy(position);
}
