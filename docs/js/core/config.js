// 難易度やバランスを変えるときは、まずここを触る。

// ---- 難しさの上がり方 ----
// 秒数は普通の餅を焼いている時間（大餅の間は止まる）。画面には出さない。
export const PLATES = [[0, 2], [7, 3], [20, 4], [44, 5], [54, 6]]; // [秒, 同時に焼く数]。最大6
export const SPEED = [ // [秒, 焼ける速さ]。間はなめらかにつなぎ、最後の後も同じ勢いで上がり続ける
  [0, 0.2], [6, 0.52], [12, 0.91], [18, 1.36], // 序盤の猶予
  [40, 1.8],
  [50, 3], [60, 5], // ここから一気に速くなり、いずれ爆発する
];
export const BOSS_AT = 40; // 大餅が1回だけ出る秒数
export const DAWN_AT = 55; // 日の出の景色になる秒数

// ---- 普通の餅 ----
export const COOK_TIME = 4.2; // 速さ1のとき、破裂するまでの秒数
export const WARNING_HEAT = 0.42; // 「ギリ！」になるのは、焼け具合の最後のこの割合だけ（0〜1）
export const MIN_PUFF = 0.35; // これよりふくらんでいない餅は取れない（0〜1）

// ---- 「ギリ！」を続けたときの巨大化 ----
export const GROWTH_STEP = 0.22; // 1回ごとに増える量
export const GROWTH_MAX = 7; // 上限（倍）

// ---- 大餅 ----
export const BOSS_GROW = 8.7; // ふくらむ速さ

// ---- ライフ ----
export const LIVES = 3; // 爆発するまでの破裂回数。コンロの壊れ方は3回前提
export const FREE_BURSTS = 1; // コンロが壊れずに済む、最初の破裂の回数

// ---- 結果画面 ----
export const RESULT_LOCK = 0.8; // 出てからボタンが効くまでの秒数（連打の誤タップよけ）
export const SHARE_URL = 'https://ai-deliv-usagi.github.io/plump_mochi_grilling/'; // Xシェアの文に付けるURL。空なら付かない
// 高さ比べの相手 [高さcm, 名前, images/ の絵の名前]。低い順に並べる。
// 絵は上下に余白を付けず、viewBoxの高さを物の高さにぴったり合わせる
export const THINGS = [
  [6, 'みかん', 'mikan'],
  [10, 'りんご', 'apple'],
  [15, '文庫本', 'book'],
  [21, '500mlペットボトル', 'bottle'],
  [30, '座った猫', 'cat'],
  [40, '柴犬', 'shiba'],
  [50, '低いテーブル', 'table'],
  [75, '1歳児', 'baby'],
  [85, '大人の腰', 'waist'],
  [100, '2歳児', 'toddler'],
  [120, '小学2年生', 'kid'],
  [150, '小さめの冷蔵庫', 'fridge'],
  [170, '大人', 'adult'],
  [200, 'ドア', 'door'],
  [250, '天井', 'ceiling'],
  [500, '2階建ての屋根', 'house'],
  [1000, '電柱', 'pole'],
  [1500, '奈良の大仏', 'daibutsu'],
  [2000, '6階建てのビル', 'building6'],
  [3000, '10階建てのビル', 'building10'],
  [4600, '自由の女神', 'liberty'],
  [5500, '東寺の五重塔', 'pagoda'],
  [11700, '大観覧車', 'wheel'],
  [33300, '東京タワー', 'tokyo-tower'],
];
