// スコアの高さを、身近なもの1つと比べた言葉にする。
import { THINGS } from '../core/config.js';

const ALMOST = 0.92; // 相手の高さのこの割合より低いと「あと少しで」
const OVER = 1.08; // この割合より高いと「超えた」
const SHORT_PENALTY = 0.02; // 比率がほぼ同じ相手が2つあるときは、「あと少しで」になる方を避ける

export function compareHeight(cm) {
  const score = Math.round(cm); // 画面に出ている数字と合わせる
  const distance = ([height]) => {
    const ratio = Math.max(score, 0.01) / height;
    return Math.abs(Math.log(ratio)) + (ratio < ALMOST ? SHORT_PENALTY : 0);
  };
  const [height, name] = THINGS.reduce((best, thing) => (distance(thing) < distance(best) ? thing : best));
  const ratio = score / height;
  if (ratio < ALMOST) return `あと少しで${name}`;
  if (ratio > OVER) return `${name}を超えた`;
  return `ほぼ${name}くらい`;
}
