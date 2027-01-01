/**
 * 효과음은 위키미디어 공용의 공개 녹음을 잘라 쓴다. 출처는 README에 있다.
 * 아직 못 받았거나 풀지 못하면 코드로 만든 소리가 대신 난다. 오르골 선율은 이 게임을 위해 새로 지었다.
 */
const FILES = {
  bell: new URL('./sounds/bell.mp3', import.meta.url),
  tick: new URL('./sounds/tick.mp3', import.meta.url),
  gear: new URL('./sounds/gear.mp3', import.meta.url),
  paper: new URL('./sounds/paper.mp3', import.meta.url),
  trap: new URL('./sounds/trap.mp3', import.meta.url),
  unlock: new URL('./sounds/unlock.mp3', import.meta.url),
  rattle: new URL('./sounds/rattle.mp3', import.meta.url),
  open: new URL('./sounds/open.mp3', import.meta.url),
  slam: new URL('./sounds/slam.mp3', import.meta.url),
  hinge: new URL('./sounds/hinge.mp3', import.meta.url),
  splash: new URL('./sounds/splash.mp3', import.meta.url),
  thud: new URL('./sounds/thud.mp3', import.meta.url),
  water: new URL('./sounds/water.mp3', import.meta.url),
};
type Sample = keyof typeof FILES;
const samples = new Map<Sample, AudioBuffer>();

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
  void load(context);
}

async function load(c: AudioContext): Promise<void> {
  await Promise.all(
    Object.entries(FILES).map(async ([name, url]) => {
      try {
        const answer = await fetch(url);
        if (answer.ok) samples.set(name as Sample, await c.decodeAudioData(await answer.arrayBuffer()));
      } catch {
        // 코드로 만든 소리가 대신 난다.
      }
    }),
  );
}

/** 녹음을 튼다. 아직 준비되지 않았으면 false. */
function hit(name: Sample, { gain = 0.5, rate = 1, delay = 0, wet = false } = {}): boolean {
  const buffer = samples.get(name);
  if (!context || !buffer) return false;
  if (muted) return true;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const g = context.createGain();
  g.gain.value = gain;
  source.connect(g).connect(master);
  if (wet) g.connect(echo);
  source.start(context.currentTime + delay);
  return true;
}
const near = (x: number, spread: number) => x * (1 - spread / 2 + Math.random() * spread);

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

/** 녹음이 없을 때 대신 나는 소리. */
const made = {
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

/** 녹음된 종은 1133Hz다. 느리게 틀면 크고 낮은 종이 된다. */
const BELL_HZ = 1133;
const toll = (times: number, apart: number) => Array.from({ length: times }, (_, i) => hit('bell', { rate: 0.27, gain: 0.95, delay: i * apart })).every(Boolean);

export const play = {
  ...made,
  step: () => void ([0, 0.19, 0.38].map((delay) => hit('thud', { rate: near(1.9, 0.3), gain: near(0.3, 0.3), delay })).every(Boolean) || made.step()),
  gear: () => void (hit('gear', { rate: near(1, 0.1), gain: 0.7 }) || made.gear()),
  bell: (id: number) => void (hit('bell', { rate: ([392, 494, 587, 330][id] * 2) / BELL_HZ, gain: 0.6, wet: true }) || made.bell(id)),
  trap: () => void ((hit('trap', { gain: 1.1 }) && hit('thud', { rate: 0.8, gain: 0.8, delay: 0.02 })) || made.trap()),
  caught: () => void ((toll(3, 0.75) && [0, 0.75, 1.5].every((delay) => hit('thud', { rate: 0.62, gain: 1, delay }))) || made.caught()),
  wrong: () => void (hit('rattle', { gain: 1 }) || made.wrong()),
  door: () => {
    if (!hit('unlock', { gain: 0.8, rate: 1.4 }) || !hit('open', { gain: 0.55, delay: 0.9 })) return made.door();
    [392, 494, 587, 784, 988].forEach((hz, i) => pluck(hz, 1.5 + i * 0.09, 0.15));
  },
  unlock: () => void ((hit('unlock', { gain: 0.9, rate: 1.15 }) && hit('trap', { gain: 0.5, rate: 0.8, delay: 1.1 })) || made.valve()),
  valve: () => void ((hit('hinge', { gain: 0.45, rate: 0.85 }) && hit('splash', { gain: 0.5, rate: 0.8, delay: 0.8 })) || made.valve()),
  swept: () => void ((hit('splash', { gain: 1.2, rate: 0.75 }) && hit('splash', { gain: 0.9, rate: 1, delay: 0.5 })) || made.swept()),
  paper: () => void (hit('paper', { gain: 0.5, rate: near(1.2, 0.15) }) || made.paper()),
  win: () => {
    hit('open', { gain: 0.5 });
    made.win();
    hit('bell', { rate: 784 / BELL_HZ, gain: 0.35, delay: 0.95, wet: true });
  },
  lose: () => void ((hit('slam', { gain: 1 }) && toll(3, 1.1)) || made.lose()),
  tick: (urgent: boolean) => void (hit('tick', { rate: urgent ? 1.35 : 1, gain: urgent ? 1.1 : 0.6 }) || made.tick(urgent)),
};

// 가단조 오르골. 0은 쉼표.
const TUNE = [440, 0, 523, 659, 0, 587, 523, 0, 494, 0, 587, 698, 659, 0, 0, 0, 440, 0, 523, 659, 0, 880, 784, 0, 698, 659, 587, 494, 440, 0, 0, 0];
const BASS = [220, 165, 147, 165, 220, 196, 175, 165];
let beat = 0;
let next = 0;
let tempo = 0;
let flooded = false;
/** 집주인이 가까울수록 오르골과 시계가 함께 빨라진다. null이면 멈춘다. 온실에서는 물 흐르는 소리가 깔린다. */
export function music(danger: number | null, water = false): void {
  tempo = danger === null ? 0 : 0.4 - danger * 0.17;
  flooded = danger !== null && water;
}
let stream: GainNode | null = null;
function flow(): void {
  const buffer = samples.get('water');
  if (!context || !buffer || (!stream && !flooded)) return;
  if (!stream) {
    stream = context.createGain();
    stream.gain.value = 0;
    const source = context.createBufferSource();
    source.buffer = buffer;
    // 파일 끝 0.3초는 처음과 같아서, 압축이 더한 빈 곳을 피해 그 안쪽에서 이어 붙인다.
    source.loop = true;
    source.loopStart = 0.15;
    source.loopEnd = 6.15;
    source.connect(stream).connect(master);
    source.start();
  }
  stream.gain.setTargetAtTime(flooded && !document.hidden ? 0.1 : 0, context.currentTime, 0.4);
}
setInterval(() => {
  flow();
  if (!context || muted || !tempo || document.hidden) return;
  if (next < context.currentTime) next = context.currentTime + 0.05;
  while (next < context.currentTime + 0.25) {
    const delay = next - context.currentTime;
    const hz = TUNE[beat % TUNE.length];
    if (hz) pluck(hz * 2, delay, 0.036);
    if (!flooded && beat % 2 === 0) hit('tick', { gain: beat % 4 ? 0.14 : 0.2, rate: beat % 4 ? 0.92 : 1, delay });
    if (beat % 4 === 0) tone(BASS[(beat / 4) % BASS.length], { gain: 0.05, length: 1.2, delay });
    beat++;
    next += tempo;
  }
}, 100);
