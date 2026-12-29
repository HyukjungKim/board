import '@fontsource/gowun-batang/korean-700.css';
import '@fontsource/gowun-batang/latin-700.css';
import './style.css';
import { DEFAULT_DIFFICULTY, FINAL_DOOR, type Difficulty } from '../shared/config';
import type { Dir, EventKind, GameView, Pulse } from '../shared/protocol';
import { isLit } from './blink';
import { connect, currentRoom, forgetCurrent, forgetLast, lastRoom, remember, type Link, type LinkState } from './net';
import * as screens from './screens';
import * as sound from './sound';
import { THEMES } from './three/room';
import { World } from './three/world';

const app = document.querySelector<HTMLElement>('#app')!;
const toastBox = document.querySelector<HTMLElement>('#toast')!;

const veil = document.querySelector<HTMLElement>('#veil')!;

/** 3D를 켤 수 없는 기기에서는 평면 그림으로 바꾼다. 주소 끝에 ?flat을 붙여도 된다. */
function openWorld(): World | null {
  if (!new URLSearchParams(location.search).has('flat')) {
    try {
      return new World(document.querySelector<HTMLCanvasElement>('#world')!);
    } catch (error) {
      console.warn('3D를 켤 수 없어 평면 화면을 씁니다.', error);
    }
  }
  document.documentElement.classList.add('flat');
  return null;
}
const world = openWorld();

const local: screens.LocalState = { difficulty: DEFAULT_DIFFICULTY, pin: null, hand: 'hour', flat: !world, muted: sound.isMuted() };
let link: Link | null = null;
let linkState: LinkState = 'connecting';
let view: GameView | null = null;
let deadline = 0;
let waiting = false;
let notice = '';

const TOASTS: Record<EventKind, string> = {
  trap: '함정이다! 하트 1개를 잃었다.',
  caught: '집주인에게 잡혔다! 하트 1개를 잃고 겨우 빠져나왔다.',
  wrong: '문은 꿈쩍도 하지 않는다. 집주인이 한 칸 다가왔다.',
  door: '문이 열렸다! 집주인을 멀리 따돌렸다.',
  timeout: '시간이 다 됐다. 하트 1개를 잃었다.',
  finalWrong: `틀렸다. ${FINAL_DOOR.wrongAnswerSeconds}초가 사라졌다.`,
  halfDone: '절반이 풀렸다. 나머지 절반을 서두르자!',
};

let toastTimer = 0;
function toast(text: string, bad = false): void {
  toastBox.textContent = text;
  toastBox.className = bad ? 'show bad' : 'show';
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toastBox.className = ''), 3200);
}

function render(): void {
  if (!link) {
    app.innerHTML = screens.home(local, lastRoom(), notice);
    world?.sync(null, null, app);
    return;
  }
  const leave = '<button data-act="leave">처음으로</button>';
  if (linkState === 'replaced') {
    app.innerHTML = screens.message('다른 창에서 이어서 하고 있다', '이 자리는 새로 연 창으로 옮겨 갔습니다.', leave);
  } else if (waiting) {
    app.innerHTML = screens.message('상대의 확인을 기다리는 중', '방에 남은 사람의 화면에서 “상대가 맞아요”를 눌러 주세요.', leave);
  } else if (!view) {
    app.innerHTML = screens.message('저택을 찾는 중', '잠시만 기다려 주세요.', leave);
  } else {
    const lost = linkState === 'lost' ? '<div class="offline" role="alert">연결이 끊겼다. 다시 잇는 중…</div>' : '';
    app.innerHTML = lost + screens.game(view, local);
    app.classList.toggle('is-offline', linkState === 'lost');
  }
  world?.sync(waiting || linkState === 'replaced' ? null : view, local.pin, app);
  tick();
}

/** 구역이나 단계가 바뀔 때 장면을 가렸다가 연다. */
function curtain(next: GameView): void {
  const titles: Partial<Record<GameView['phase'], [string, string]>> = {
    explore: [`${next.section + 1}번째 구역`, THEMES[next.section].name],
    door: ['잠긴 문', next.section === 0 ? '태엽 자물쇠' : '등대 신호'],
  };
  const [small, big] = titles[next.phase] ?? ['', ''];
  veil.querySelector('b')!.textContent = small;
  veil.querySelector('span')!.textContent = big;
  veil.className = '';
  void veil.offsetWidth;
  veil.className = big ? 'open titled' : 'open';
}

function onView(next: GameView): void {
  const before = view;
  const moved = !before || before.round !== next.round || before.phase !== next.phase || before.section !== next.section;
  if (moved) {
    local.pin = null;
    local.hand = 'hour';
    window.scrollTo(0, 0);
    if (before) curtain(next);
    if (before && next.phase === 'won') sound.play.win();
    if (before && next.phase === 'lost') sound.play.lose();
  }
  let heard: EventKind | null = null;
  if (before && next.event && next.event.id !== (before.round === next.round ? before.event?.id : undefined)) {
    const { kind } = next.event;
    heard = kind;
    const bad = kind !== 'door' && kind !== 'halfDone';
    toast(TOASTS[kind], bad);
    if (bad) navigator.vibrate?.(kind === 'wrong' || kind === 'finalWrong' ? 80 : [120, 60, 180]);
  }
  if (before?.phase === 'explore' && next.gap !== before.gap && next.role === 'mover' && !heard) sound.play.step();
  // 오르골은 이동 담당의 폰에서만 울려, 마주 앉은 두 폰이 겹쳐 울리지 않는다.
  const walking = next.phase === 'explore' || next.phase === 'door';
  sound.music(next.role === 'mover' && walking ? Math.max(0, 1 - next.gap / 12) : null);
  view = next;
  if (next.timer) deadline = performance.now() + next.timer.remainingMs;
  render();
  if (heard) {
    world?.effect(heard);
    ({ trap: sound.play.trap, caught: sound.play.caught, wrong: sound.play.wrong, finalWrong: sound.play.wrong, timeout: sound.play.lose, door: sound.play.door, halfDone: sound.play.half })[heard]();
  }
}

function enter(code: string): void {
  link?.close();
  view = null;
  waiting = false;
  notice = '';
  linkState = 'connecting';
  link = connect(
    code,
    (message) => {
      if (message.t === 'view') {
        waiting = false;
        onView(message.view);
      } else if (message.t === 'waiting') {
        waiting = true;
        render();
      } else if (message.t === 'refused') {
        if (message.reason === 'missing') forgetLast();
        goHome(
          { missing: '그 번호의 방이 없습니다. 번호를 확인해 주세요.', full: '이미 두 사람이 들어간 방입니다.', denied: '상대가 입장을 거절했습니다.' }[
            message.reason
          ],
        );
      }
    },
    (state) => {
      linkState = state;
      render();
    },
  );
  render();
  void keepAwake();
}

function goHome(text = ''): void {
  link?.close();
  link = null;
  view = null;
  waiting = false;
  notice = text;
  forgetCurrent();
  sound.music(null);
  render();
}

async function create(button: HTMLButtonElement): Promise<void> {
  button.disabled = true;
  try {
    const response = await fetch('/api/rooms', { method: 'POST', body: JSON.stringify({ difficulty: local.difficulty }) });
    if (!response.ok) throw new Error(String(response.status));
    const { code, token } = (await response.json()) as { code: string; token: string };
    remember(code, token);
    enter(code);
  } catch {
    notice = '방을 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.';
    render();
  }
}

/** 마주 앉아 이야기하는 동안 화면이 꺼지지 않게 한다. */
async function keepAwake(): Promise<void> {
  try {
    await navigator.wakeLock?.request('screen');
  } catch {
    // 지원하지 않거나 배터리 절약 중이면 그냥 둔다.
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && link) void keepAwake();
});

function move(dir: Dir): void {
  if (view?.phase !== 'explore' || !view.rooms?.find((r) => !r.dx && !r.dy)?.exits.includes(dir)) return;
  world?.expect(dir);
  link?.send({ t: 'move', dir });
}

function pin(cell: number): void {
  local.pin = local.pin === cell ? null : cell;
  render();
}
if (world) {
  world.onMove = move;
  world.onCell = (cell) => {
    if (view?.map && !view.map.live) pin(cell);
  };
}

function perform(el: HTMLElement): void {
  const { act, value, dir, index, code } = el.dataset;
  if (act === 'set') sound.play.gear();
  else if (act === 'bell') sound.play.bell(Number(value));
  else if (act !== 'move') sound.play.tap();
  switch (act) {
    case 'difficulty':
      local.difficulty = value as Difficulty;
      return render();
    case 'create':
      return void create(el as HTMLButtonElement);
    case 'enter':
      return enter(code!);
    case 'leave':
      if (view && ['explore', 'door', 'ready', 'final'].includes(view.phase) && !confirm('방에서 나갈까요? 처음 화면에서 다시 돌아올 수 있습니다.')) return;
      return goHome();
    case 'mute':
      sound.toggleMute();
      local.muted = sound.isMuted();
      return render();
    case 'pin':
      return pin(Number(el.dataset.cell));
    case 'pick':
      local.hand = value as 'hour' | 'minute';
      return render();
    case 'ready':
    case 'lever':
    case 'clock':
      return link?.send({ t: act });
    case 'move':
      return move(Number(dir) as Dir);
    case 'set':
      return link?.send({ t: 'set', index: Number(index), value: Number(value) });
    case 'hand':
      return link?.send({ t: 'hand', hand: local.hand, value: Number(value) });
    case 'bell':
      return link?.send({ t: 'bell', bell: Number(value) });
    case 'admit':
    case 'deny':
      return link?.send({ t: 'admit', ok: act === 'admit' });
  }
}

app.addEventListener('click', (event) => {
  const el = (event.target as Element).closest<HTMLElement>('[data-act]');
  if (el) {
    if (!(el as HTMLButtonElement).disabled) perform(el);
  } else if ((event.target as Element).closest('.viewport')) world?.tap(event.clientX, event.clientY);
});
document.addEventListener('pointerdown', () => sound.wake());
app.addEventListener('submit', (event) => {
  event.preventDefault();
  enter(String(new FormData(event.target as HTMLFormElement).get('code')));
});
document.addEventListener('keydown', (event) => {
  const el = event.target as HTMLElement;
  if ((event.key === 'Enter' || event.key === ' ') && el.getAttribute?.('role') === 'button') return perform(el);
  const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
  if (dir < 0) return;
  const button = app.querySelector<HTMLButtonElement>(`.dpad [data-dir="${dir}"]`);
  if (!button) return;
  event.preventDefault();
  button.click();
});

let lastSecond = 0;
/** 타이머와 등불은 화면을 다시 그려도 끊기지 않도록 시각만 보고 정한다. */
function tick(): void {
  const now = performance.now();
  for (const el of app.querySelectorAll<HTMLElement>('.flat .lamp-box')) {
    el.classList.toggle('lit', isLit([...el.dataset.signal!] as Pulse[], now));
  }
  const label = app.querySelector('#timer');
  if (!label || !view?.timer) return;
  const ms = view.timer.paused ? view.timer.remainingMs : Math.max(0, deadline - now);
  const seconds = Math.ceil(ms / 1000);
  if (seconds !== lastSecond && !view.timer.paused) sound.play.tick(seconds <= 15);
  lastSecond = seconds;
  label.textContent = String(seconds);
  label.parentElement!.classList.toggle('low', seconds <= 15);
  const total = (FINAL_DOOR.seconds + view.bonusSeconds) * 1000;
  app.querySelector<HTMLElement>('#timer-bar')!.style.width = `${(ms / total) * 100}%`;
}
(function loop() {
  tick();
  requestAnimationFrame(loop);
})();

const resume = currentRoom();
if (resume) enter(resume);
else render();
