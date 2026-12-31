// 効果音。音声ファイルは使わず、Web Audioで鳴らす。
import { $, storage } from '../core/utils.js';

const MUTE_KEY = 'mochi-mute';
const VOLUME = 0.5;

let context = null;
let master = null;
let sizzleGain = null;
let muted = storage.get(MUTE_KEY) === '1';

function noiseBuffer(seconds, sample) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = sample(i / data.length);
  return buffer;
}

function startSizzle() {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(2, () => (Math.random() * 2 - 1) * (Math.random() < 0.004 ? 1 : 0.12));
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 2500;
  sizzleGain = context.createGain();
  sizzleGain.gain.value = 0.16;
  source.connect(filter).connect(sizzleGain).connect(master);
  source.start();
}

// ブラウザの決まりで、最初のタップの中から呼ぶ必要がある
export function unlockAudio() {
  if (context) {
    context.resume();
    return;
  }
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
    master = context.createGain();
    master.gain.value = muted ? 0 : VOLUME;
    master.connect(context.destination);
    startSizzle();
  } catch {
    context = null;
  }
}

// 高さが from から to へ変わる音
export function tone(from, to, seconds, volume = 0.4, type = 'sine', delay = 0) {
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

function bang(seconds) {
  if (!context) return;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(seconds, (at) => (Math.random() * 2 - 1) * Math.pow(1 - at, 4));
  const gain = context.createGain();
  gain.gain.value = 1.1;
  source.connect(gain).connect(master);
  source.start();
  tone(180, 40, 0.3, 0.8);
}

export const playBurst = () => bang(0.35);

export function playExplosion() {
  bang(2.2);
  tone(90, 22, 2, 1);
  tone(60, 25, 2.4, 0.9, 'triangle', 0.05);
}

export function playBell() {
  for (const [frequency, volume] of [[110, 0.5], [221, 0.25], [293, 0.16], [467, 0.08]]) {
    tone(frequency, frequency * 0.99, 3.5, volume);
  }
}

// 炭火のパチパチ音
export function setSizzle(loud) {
  if (sizzleGain) sizzleGain.gain.value = loud ? 0.16 : 0.03;
}

// ---- 音のオン・オフ ----
function showMute() {
  $('mute').textContent = muted ? '音 オフ' : '音 オン';
  $('mute').setAttribute('aria-pressed', muted);
}
$('mute').addEventListener('click', () => {
  muted = !muted;
  storage.set(MUTE_KEY, muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : VOLUME;
  showMute();
});
showMute();
