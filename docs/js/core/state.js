import { FREE_BURSTS, LIVES } from './config.js';

// 複数のファイルから読み書きするゲームの状態。
// 1つのファイルでしか使わない値は、そのファイルの中に置く。
export const game = {
  screen: 'title', // title → play → (boom) → end → result
  phase: 'normal', // プレイ中の流れ: normal → calm → boss → after → normal
  phaseTime: 0, // 今のphaseに入ってからの秒数
  time: 0, // 普通の餅を焼いた秒数。難しさはこれで決まる
  endTime: 0, // 終わりの演出に入ってからの秒数
  clock: 0, // ページを開いてからの秒数（揺れなどの演出用）

  total: 0, // 積んだ高さ（cm）
  shownTotal: 0, // 画面に出している高さ（totalを追いかける）
  streak: 0, // 「ギリ！」の連続数
  growth: 1, // 巨大化の倍率
  lives: LIVES,
  freeBursts: FREE_BURSTS, // 「セーフ！」で済む残り回数
  round: 1, // 時間とともに上がる難しさ

  slots: [], // 網の上の6か所。slot.mochi に焼いている餅が入る
  boss: null, // 大餅
  bossDone: false, // 大餅がもう出たか
  flying: [], // タワーへ飛んでいる餅

  slowTime: 0, // 破裂直後のスローの残り秒数
  shake: 0, // 画面の揺れの残り秒数
  tallest: 0, // 網の上で一番高い餅（カメラを引く量に使う）
};

// 網の上の位置。heat は火の強さ（大きいほど速く焼ける）
const HEAT = [0.92, 1.12, 0.86, 1, 1.2, 0.95];
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 3; col++) {
    game.slots.push({
      x: (col - 1) * 1.62,
      z: row ? 0.93 : -0.87,
      heat: HEAT[row * 3 + col],
      mochi: null,
    });
  }
}

export const isEnding = () => game.screen === 'end' || game.screen === 'result';
