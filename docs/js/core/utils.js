export const $ = (id) => document.getElementById(id);

export const rnd = (min, max) => min + Math.random() * (max - min);
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);

// フレームレートに関係なく、同じ速さで目標へ近づけるための係数
export const approach = (speed, dt) => 1 - Math.exp(-dt * speed);

// 「視差効果を減らす」設定の人には、揺れや点滅を抑える
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

export function formatHeight(cm) {
  const n = Math.round(cm);
  return n < 100 ? `${n}cm` : `${Math.floor(n / 100)}m${String(n % 100).padStart(2, '0')}cm`;
}

// localStorageは使えない環境もあるので、失敗しても遊べるようにする
export const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* 保存できなくてもよい */ }
  },
};
