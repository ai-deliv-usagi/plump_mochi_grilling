// 難易度やバランスを変えるときは、まずここを触る。

// ---- 時間 ----
export const TIME_LIMIT = 60; // 制限時間（秒）
export const BOSS_AT = 50; // 大餅の準備に入る時刻（秒）

// ---- 普通の餅 ----
export const PLATES = [[0, 2], [7, 3], [20, 4]]; // [開始秒, 同時に焼く数]
export const COOK_TIME = 4.2; // 破裂するまでの基本の秒数
export const SPEED_UP = 1; // 終盤にどれだけ速くなるか（1で約2倍）
export const EASY_TIME = 18; // 開始からこの秒数までは、ゆっくり焼ける
export const EASY_SPEED = 0.2; // 開始直後の焼ける速さ（1でふつう）
export const MIN_PUFF = 0.35; // これよりふくらんでいない餅は取れない（0〜1）

// ---- 「ギリ！」を続けたときの巨大化 ----
export const GROWTH_STEP = 0.22; // 1回ごとに増える量
export const GROWTH_MAX = 7; // 上限（倍）

// ---- 大餅 ----
export const BOSS_GROW = 7.5; // ふくらむ速さ

// ---- ライフ ----
export const LIVES = 3; // 爆発するまでの破裂回数。コンロの壊れ方は3回前提
export const FREE_BURSTS = 1; // コンロが壊れずに済む、最初の破裂の回数

// ---- 結果画面 ----
export const RESULT_LOCK = 0.8; // 出てからボタンが効くまでの秒数（連打の誤タップよけ）
export const SHARE_URL = 'https://ai-deliv-usagi.github.io/plump_mochi_grilling/'; // Xシェアの文に付けるURL。空なら付かない
export const RIVALS = [ // [高さm, 名前]。低い順に並べる
  [0.3, '猫'],
  [1, 'ポスト'],
  [1.8, '冷蔵庫'],
  [3.05, 'バスケのゴール'],
  [5, 'キリン'],
  [8, '二階建ての家'],
  [12, '電柱'],
  [15, '奈良の大仏'],
  [25, '縦にした25mプール'],
  [46, '自由の女神'],
  [70, '太陽の塔'],
  [108, '通天閣'],
  [333, '東京タワー'],
];
