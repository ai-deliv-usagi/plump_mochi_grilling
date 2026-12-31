// 入口。ゲームを読み込み、操作とループをつなぐ。
import { $, clamp } from './core/utils.js';

const MAX_STEP = 0.05; // 処理が止まっていた後も、1フレームで進みすぎないようにする

async function boot() {
  if (!window.THREE) {
    $('start').textContent = '読み込めませんでした。再読み込みしてね';
    return;
  }
  // WebGLが使えないと、この読み込みで例外になる
  const { camera } = await import('./scene/camera.js');
  const { renderer, scene } = await import('./core/renderer.js');
  const session = await import('./game/session.js');
  const { startWobble } = await import('./game/wobble.js');

  $('canvas').addEventListener('pointerdown', (event) => session.handleTap(event.clientX, event.clientY));
  $('start').addEventListener('click', session.startPlay);
  $('again').addEventListener('click', session.startPlay);
  $('wobble').addEventListener('click', startWobble);

  session.showTitle();
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    session.update(clamp((now - last) / 1000, 0, MAX_STEP));
    last = now;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  });
  $('start').disabled = false;
  $('start').textContent = '焼く';
}

boot().catch((error) => {
  console.error(error);
  $('start').textContent = 'この端末では3Dが動きません';
});
