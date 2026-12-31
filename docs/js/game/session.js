// 1回のプレイの流れ。開始 → 普通の餅（途中で大餅が1回）→ 爆発 → 終わりの演出 → 結果。
// 終わるのはコンロが爆発したときだけ。
import { BOSS_AT, DAWN_AT, LIVES } from '../core/config.js';
import { game, isEnding } from '../core/state.js';
import { approach, clamp, ease } from '../core/utils.js';
import { camera, snapCamera, updateCamera } from '../scene/camera.js';
import { clearParticles, updateParticles, updateSteam } from '../scene/effects.js';
import { hideExhibit, setPanelTop, showExhibit, updateExhibit } from '../scene/exhibit.js';
import { resetKadomatsu, straightenKadomatsu } from '../scene/garden.js';
import { hideKonro, updateFire } from '../scene/konro.js';
import { updateDaylight } from '../scene/sky.js';
import { playBell, setSizzle, unlockAudio } from '../ui/audio.js';
import {
  hideFlash, prepareResult, resultPanelTop, showEndScreen, showHeight, showPlayScreen, showResultScreen,
} from '../ui/hud.js';
import { announceBoss, removeBoss, spawnBoss, takeBoss, updateBoss } from './boss.js';
import { compareHeight } from './compare.js';
import {
  clearGrillToTower, placeFirstMochi, resetGrill, slotAt, supplyMochi, takeMochi, updateGrill, updateGrowth,
} from './grill.js';
import { canSkipExplosion, restoreLives, updateExplosion, updateSmoke } from './lives.js';
import {
  climbTime, dropMikan, landAllFlying, raiseTower, resetTower, updateFlying, updateTower,
} from './tower.js';
import { resetWobble, updateWobble } from './wobble.js';

const TITLE_DAYLIGHT = 0.42;
let daylight = TITLE_DAYLIGHT; // 0が夜、1が朝

// ---- 画面の切り替え ----
function reset() {
  resetGrill();
  resetWobble();
  resetTower();
  removeBoss();
  clearParticles();
  restoreLives();
  resetKadomatsu();
  hideExhibit();
  Object.assign(game, {
    phase: 'normal', phaseTime: 0, time: 0, bossDone: false, endTime: 0, total: 0, shownTotal: 0, streak: 0, growth: 1, round: 1,
  });
}

export function showTitle() {
  reset();
  placeFirstMochi(0.2, 0.02);
  snapCamera();
}

export function startPlay() {
  unlockAudio();
  reset();
  game.screen = 'play';
  daylight = 0;
  placeFirstMochi(0.14, 0);
  showPlayScreen();
  playBell();
}

function finishPlay() {
  clearParticles();
  hideFlash();
  restoreLives(); // 傾きやヒビを残さない
  hideKonro();
  resetKadomatsu();
  landAllFlying();
  resetGrill();
  game.screen = 'end';
  game.endTime = 0;
  game.shownTotal = 0;
  game.shake = 0;
  showEndScreen();
  const thing = compareHeight(game.total);
  prepareResult(game.total, thing);
  showExhibit(thing, game.total, resultPanelTop());
  playBell();
}

function showResult() {
  game.screen = 'result';
  showResultScreen();
}
addEventListener('resize', () => {
  if (isEnding()) setPanelTop(resultPanelTop());
});

// 爆発と終わりの演出は、タップで結果画面まで飛ばせる
function skipToResult() {
  if (game.screen === 'boom' && canSkipExplosion()) finishPlay();
  if (game.screen !== 'end') return;
  game.endTime = climbTime() + 2.2;
  raiseTower();
  showResult();
  snapCamera();
}

export function handleTap(clientX, clientY) {
  if (game.screen !== 'play') {
    skipToResult();
  } else if (game.boss) {
    takeBoss(); // 大餅は画面のどこを押してもよい
  } else {
    const slot = slotAt(clientX, clientY, camera);
    if (slot) takeMochi(slot);
  }
}

// ---- 毎フレーム ----
function setPhase(phase) {
  game.phase = phase;
  game.phaseTime = 0;
}

function updatePhase(dt) {
  if (game.phase === 'normal') game.time += dt;
  game.phaseTime += dt;
  game.round = 1 + Math.floor(game.time / 12);
  if (game.phase === 'normal') {
    if (game.bossDone || game.time < BOSS_AT) {
      supplyMochi(dt);
    } else {
      clearGrillToTower();
      announceBoss();
      game.bossDone = true;
      setPhase('calm');
    }
  } else if (game.phase === 'calm' && game.phaseTime > 0.9) {
    spawnBoss();
    setPhase('boss');
  } else if (game.phase === 'after' && game.phaseTime > 1.3) {
    setPhase('normal');
  }
}

function updateEnding(dt) {
  game.endTime += dt;
  if (game.screen === 'result') updateWobble(dt);
  updateExhibit(dt);
  const mikanAt = climbTime() + 0.2;
  if (game.screen === 'end') game.shownTotal = game.total * ease(clamp((game.endTime - 0.2) / climbTime()));
  if (game.endTime > mikanAt) dropMikan(game.endTime - mikanAt, dt);
  if (game.screen === 'end' && game.endTime > mikanAt + 0.5) showResult();
}

function updateBackground(dt) {
  const { screen, time } = game;
  const playing = screen === 'play';
  let goal = 1;
  if (screen === 'title') goal = TITLE_DAYLIGHT;
  else if (playing || screen === 'boom') goal = Math.min(1, time / DAWN_AT) * 0.95;
  daylight += (goal - daylight) * approach(playing ? 3 : 0.7, dt);
  updateDaylight(daylight);

  const fireOut = isEnding() || screen === 'boom';
  updateFire(game.clock, fireOut ? 0.15 : 1 + (LIVES - game.lives) * 0.35);
  updateSteam(dt, !fireOut);
}

export function update(realDt) {
  game.clock += realDt;
  let dt = realDt; // 餅の時間。破裂直後だけスローになる
  if (game.slowTime > 0) {
    game.slowTime -= realDt;
    dt *= 0.3;
  }

  if (game.screen === 'boom' && updateExplosion(realDt)) finishPlay();
  if (game.screen === 'play') updatePhase(dt);
  setSizzle(game.screen === 'play' && game.phase === 'normal');
  if (game.screen === 'play') {
    if (game.boss) updateBoss(dt);
    else straightenKadomatsu(dt);
  }
  updateGrowth(dt);
  const tallest = game.screen === 'play' || game.screen === 'title' ? updateGrill(dt) : 0;
  game.tallest += (tallest - game.tallest) * approach(2.5, realDt);

  if (game.screen === 'play') updateSmoke(realDt);
  updateFlying(realDt);
  updateParticles(realDt);
  updateTower(realDt);
  if (isEnding()) updateEnding(realDt);
  if (game.screen === 'play') {
    game.shownTotal += (game.total - game.shownTotal) * approach(12, realDt);
  }
  showHeight(game.shownTotal);
  updateBackground(realDt);
  updateCamera(realDt);
}
