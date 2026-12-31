// 途中で1回だけ出る大餅。いつ破裂するかは毎回変わり、途中でフェイントの震えも入る。
import { BOSS_GROW } from '../core/config.js';
import { scene } from '../core/renderer.js';
import { game } from '../core/state.js';
import { calm, clamp, formatHeight, rnd } from '../core/utils.js';
import { scatterCrumbs } from '../scene/effects.js';
import { pushKadomatsu } from '../scene/garden.js';
import { NET_Y } from '../scene/konro.js';
import { tone } from '../ui/audio.js';
import { popCenter } from '../ui/hud.js';
import { loseLife } from './lives.js';
import { createMochi, disposeMochi, enlargeSlab, pointOn, poseMochi } from './mochi.js';
import { throwToTower } from './tower.js';

const START_CM = 8;
const FAKE_TIME = 0.45; // フェイント1回の秒数
let nextBeat = 0; // 次の心音までの秒数

export function announceBoss() {
  popCenter('大餅', [0.24, 80, 170], '#fff');
  tone(98, 96, 1.6, 0.7);
  tone(196, 190, 1.2, 0.25);
}

export function spawnBoss() {
  const boss = createMochi();
  boss.isBoss = true;
  boss.cm = START_CM;
  boss.age = 0;
  boss.drop = 1;
  boss.burstAt = rnd(3.8, 7.4) / (1 + 0.05 * (game.round - 1));
  boss.warning = Math.max(0.5, 0.9 - 0.05 * game.round);
  boss.fakes = [];
  let at = rnd(1.5, 2.3);
  while (at < boss.burstAt - boss.warning - 0.8) {
    boss.fakes.push(at);
    at += rnd(1.1, 2.2);
  }
  enlargeSlab(boss);
  boss.group.rotation.y = 0;
  boss.group.position.set(0, 14, 0);
  scene.add(boss.group);
  game.boss = boss;
  nextBeat = 0;
}

function finishBoss() {
  game.boss = null;
  game.phase = 'after';
  game.phaseTime = 0;
}

export function takeBoss() {
  const { boss } = game;
  if (boss.drop > 0 || boss.age < 0.35) return; // 着地直後の誤タップは無視
  const isClose = boss.burstAt - boss.age <= boss.warning;
  if (isClose) {
    game.streak += 3;
    popCenter(`ギリギリ！ ${formatHeight(boss.cm)}`, [0.09, 32, 60], '#ffd23c');
    for (let i = 0; i < 5; i++) {
      const pitch = 2 ** ((i * 4) / 12);
      tone(440 * pitch, 460 * pitch, 0.3, 0.4, 'triangle', i * 0.07);
    }
  } else {
    popCenter(formatHeight(boss.cm), [0.1, 34, 64], '#fff');
    tone(300, 620, 0.2, 0.5, 'triangle');
  }
  throwToTower(boss);
  finishBoss();
}

function burstBoss() {
  const { boss } = game;
  const at = pointOn(boss, 0.4);
  scatterCrumbs(at, 70, 4, true);
  disposeMochi(boss);
  popCenter('パァァン！', [0.15, 50, 100], '#ff6a4a');
  finishBoss();
  game.freeBursts = 0; // 大餅の破裂に「セーフ！」はない
  loseLife(at);
}

export function removeBoss() {
  if (game.boss) disposeMochi(game.boss);
  game.boss = null;
}

export function updateBoss(dt) {
  const { boss, clock } = game;
  if (boss.drop > 0) {
    boss.drop = Math.max(0, boss.drop - dt * 2.6);
    boss.group.position.y = NET_Y + boss.drop ** 2 * 12;
    if (!boss.drop) {
      game.shake = 0.4;
      tone(90, 38, 0.35, 1);
    }
    return;
  }

  boss.age += dt;
  const timeLeft = boss.burstAt - boss.age;
  const hot = timeLeft <= boss.warning;
  const danger = hot ? 1 - timeLeft / boss.warning : 0;
  const faking = boss.fakes.some((at) => boss.age > at && boss.age < at + FAKE_TIME);
  boss.cm = START_CM + BOSS_GROW * (1 + 0.3 * (game.round - 1)) * boss.age ** 2;

  let wobble = calm ? 0 : Math.sin(clock * 3) * 0.012;
  let anger = 0;
  if (hot) {
    wobble = Math.sin(clock * 44) * (0.025 + 0.035 * danger);
    anger = 0.25 + danger * 0.75;
  } else if (faking) {
    wobble = Math.sin(clock * 36) * 0.018;
    anger = 0.22;
  }
  poseMochi(boss, boss.cm * (1 + danger * 0.06), { toast: clamp(boss.age / 4), anger, wobble, minRadius: 1.1 });
  pushKadomatsu(boss.bubble.scale.x);
  beat(dt, boss, hot, faking, danger);
  if (timeLeft <= 0) burstBoss();
}

// 心音。破裂が近いと警告音に変わる
function beat(dt, boss, hot, faking, danger) {
  nextBeat -= dt;
  if (nextBeat > 0) return;
  if (hot) {
    nextBeat = 0.11;
    tone(300 + danger * 500, 320 + danger * 520, 0.08, 0.35, 'square');
  } else {
    nextBeat = faking ? 0.14 : Math.max(0.32, 0.8 - boss.age * 0.07);
    tone(70, 42, 0.16, 0.9);
  }
}
