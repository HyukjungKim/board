/** 소리도 모두 코드로 만든다. 오르골 선율은 이 게임을 위해 새로 지었다. */
const MUTE = 'upside-mansion:mute';
let context: AudioContext | null = null;
let master: GainNode;
let echo: GainNode;
let muted = false;
try {
  muted = localStorage.getItem(MUTE) === '1';
} catch {
  // 저장소를 못 쓰면 소리를 켠 채로 시작한다.
}

export const isMuted = () => muted;
export function toggleMute(): void {
  muted = !muted;
  try {
    localStorage.setItem(MUTE, muted ? '1' : '0');
  } catch {
    // 이번에만 적용한다.
  }
  if (context) master.gain.setTargetAtTime(muted ? 0 : 0.5, context.currentTime, 0.05);
}

/** 브라우저는 손가락이 닿은 뒤에만 소리를 허락한다. */
export function wake(): void {
  if (context) {
    if (context.state === 'suspended') void context.resume();
    return;
  }
  if (!('AudioContext' in window)) return;
  context = new AudioContext();
  master = context.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(context.destination);
  const delay = context.createDelay(1);
  delay.delayTime.value = 0.29;
  const back = context.createGain();
  back.gain.value = 0.34;
  echo = context.createGain();
  echo.gain.value = 0.32;
  echo.connect(delay).connect(back).connect(delay);
  delay.connect(master);
}

interface Tone {
  type?: OscillatorType;
  gain?: number;
  length?: number;
  to?: number;
  delay?: number;
  wet?: boolean;
}
function tone(hz: number, { type = 'sine', gain = 0.2, length = 0.3, to, delay = 0, wet = false }: Tone = {}): void {
  if (!context || muted) return;
  const t = context.currentTime + delay;
  const o = context.createOscillator();
  const g = context.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(master);
  if (wet) g.connect(echo);
  o.start(t);
  o.stop(t + length + 0.02);
}

function noise(hz: number, gain: number, length: number, delay = 0): void {
  if (!context || muted) return;
  const t = context.currentTime + delay;
  const buffer = context.createBuffer(1, context.sampleRate * length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = hz;
  const g = context.createGain();
  g.gain.value = gain;
  source.connect(filter).connect(g).connect(master);
  source.start(t);
}

const pluck = (hz: number, delay = 0, gain = 0.1) => {
  tone(hz, { gain, length: 1.1, delay, wet: true });
  tone(hz * 3.01, { gain: gain * 0.28, length: 0.32, delay });
};

export const play = {
  tap: () => tone(620, { type: 'triangle', gain: 0.07, length: 0.07 }),
  step: () => [0, 0.17, 0.34].forEach((d, i) => noise(i % 2 ? 420 : 340, 0.5, 0.07, d)),
  gear: () => [0, 0.05, 0.1, 0.15].forEach((d) => (noise(2300, 0.35, 0.03, d), tone(190, { type: 'square', gain: 0.03, length: 0.03, delay: d }))),
  bell: (id: number) => {
    const hz = [392, 494, 587, 330][id];
    for (const [m, g, l] of [[1, 0.2, 2.2], [2.01, 0.1, 1.5], [2.76, 0.07, 1], [5.4, 0.03, 0.5]]) tone(hz * m, { gain: g, length: l, wet: true });
  },
  trap: () => (noise(1500, 1.4, 0.16), tone(95, { type: 'sawtooth', gain: 0.3, length: 0.45, to: 38 })),
  caught: () => [0, 0.28, 0.56].forEach((d) => (tone(74, { type: 'sawtooth', gain: 0.24, length: 0.9, to: 50, delay: d }), tone(104.6, { gain: 0.24, length: 1.3, delay: d, wet: true }))),
  wrong: () => (tone(150, { type: 'square', gain: 0.09, length: 0.22, to: 88 }), noise(300, 0.6, 0.12)),
  door: () => (noise(180, 0.9, 0.7), [392, 494, 587, 784, 988].forEach((hz, i) => pluck(hz, 0.15 + i * 0.09, 0.15))),
  half: () => [587, 784].forEach((hz, i) => pluck(hz, i * 0.1, 0.16)),
  valve: () => (noise(700, 0.5, 0.5), noise(260, 0.8, 1.3, 0.25), [0, 0.09, 0.18].forEach((d) => tone(260 - d * 300, { type: 'triangle', gain: 0.06, length: 0.09, delay: d }))),
  swept: () => (noise(220, 2, 1.5), noise(900, 0.9, 1), [0, 0.2, 0.42, 0.6].forEach((d, i) => tone(520 - i * 70, { gain: 0.1, length: 0.16, to: 760 - i * 60, delay: 0.3 + d }))),
  paper: () => (noise(3400, 0.25, 0.09), noise(2600, 0.18, 0.07, 0.06)),
  win: () => [392, 494, 587, 784, 988, 1175, 1568].forEach((hz, i) => pluck(hz, i * 0.13, 0.17)),
  lose: () => [0, 1, 2].forEach((i) => tone(131, { gain: 0.3, length: 2, delay: i * 0.8, wet: true })),
  tick: (urgent: boolean) => noise(urgent ? 2900 : 1900, urgent ? 0.7 : 0.35, 0.028),
};

// 가단조 오르골. 0은 쉼표.
const TUNE = [440, 0, 523, 659, 0, 587, 523, 0, 494, 0, 587, 698, 659, 0, 0, 0, 440, 0, 523, 659, 0, 880, 784, 0, 698, 659, 587, 494, 440, 0, 0, 0];
const BASS = [220, 165, 147, 165, 220, 196, 175, 165];
let beat = 0;
let next = 0;
let tempo = 0;
/** 집주인이 가까울수록 빨라진다. null이면 멈춘다. */
export function music(danger: number | null): void {
  tempo = danger === null ? 0 : 0.4 - danger * 0.17;
}
setInterval(() => {
  if (!context || muted || !tempo || document.hidden) return;
  if (next < context.currentTime) next = context.currentTime + 0.05;
  while (next < context.currentTime + 0.25) {
    const delay = next - context.currentTime;
    const hz = TUNE[beat % TUNE.length];
    if (hz) pluck(hz * 2, delay, 0.036);
    if (beat % 4 === 0) tone(BASS[(beat / 4) % BASS.length], { gain: 0.05, length: 1.2, delay });
    beat++;
    next += tempo;
  }
}, 100);
