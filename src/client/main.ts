import '@fontsource/gowun-batang/korean-700.css';
import '@fontsource/gowun-batang/latin-700.css';
import './style.css';
import './wide.css';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, FINAL_DOOR, WRONG_KEY_TURNS, type Chapter, type Difficulty } from '../shared/config';
import type { Dir, EventKind, GameView, Pulse } from '../shared/protocol';
import { isLit } from './blink';
import { connect, currentRoom, forgetCurrent, forgetLast, isSolo, lastRoom, markSolo, remember, soloSeats, type Link, type LinkState } from './net';
import { GARDEN_NAMES } from './flood-screens';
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

const local: screens.LocalState = { difficulty: DEFAULT_DIFFICULTY, chapter: 1, sheet: false, piece: null, pin: null, ring: false, key: null, close: false, hand: 'hour', flat: !world, muted: sound.isMuted(), solo: false };

/** 이 창이 맡은 자리. 보통 하나이고, 혼자 해보기에서는 둘이다. */
interface Desk {
  link: Link | null;
  state: LinkState;
  view: GameView | null;
  deadline: number;
}
let desks: Desk[] = [];
let desk: Desk | null = null;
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
  swept: '물이 밀려왔다! 하트 1개를 잃었다.',
  valve: '',
  scrap: '',
  unlock: '열쇠가 맞았다! 쇠창살이 올라간다.',
  wrongKey: `맞지 않는 열쇠다. 집주인이 ${WRONG_KEY_TURNS}칸 다가왔다.`,
  noLock: '',
  halfDone: '절반이 풀렸다. 나머지 절반을 서두르자!',
};

/** 1장에서 두 역할에게 다르게 말하는 일들 */
function mansionToast(kind: EventKind, next: GameView): string {
  const mover = next.role === 'mover';
  if (kind === 'scrap') return mover ? '찢어진 지도 조각을 주워 상대에게 보냈다.' : '상대가 지도 조각을 보내왔다. 찢긴 곳이 채워졌다.';
  if (kind === 'noLock') return mover ? '' : '상대 앞에 자물쇠가 없다.';
  if (kind === 'door' && !DIFFICULTIES[next.difficulty].guideSeesPosition) return '문이 열렸다! 그런데 문 너머는 엉뚱한 방이다.';
  return TOASTS[kind];
}

/** 2장에서만 다르게 말하는 일들 */
function floodToast(kind: EventKind, mine: boolean): string {
  switch (kind) {
    case 'swept':
      return mine ? '물에 휩쓸렸다! 하트 1개를 잃고 처음 방으로 떠내려왔다.' : '상대가 물에 휩쓸렸다! 하트 1개를 잃었다.';
    case 'valve':
      return mine ? '' : '벽 속에서 물 흐르는 소리가 난다.';
    case 'wrong':
      return '이야기가 이어지지 않는다. 집주인이 한 칸 다가왔다.';
    case 'door':
      return '일기가 이어졌다! 집주인을 멀리 따돌렸다.';
    case 'finalWrong':
      return `물이 넘쳤다. ${FINAL_DOOR.wrongAnswerSeconds}초가 사라졌다.`;
    default:
      return TOASTS[kind];
  }
}

let toastTimer = 0;
function toast(text: string, bad = false): void {
  toastBox.textContent = text;
  toastBox.className = bad ? 'show bad' : 'show';
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toastBox.className = ''), 3200);
}

function render(): void {
  const linkState = desk?.state;
  if (!desk) {
    app.innerHTML = screens.home(local, lastRoom(), notice);
    world?.sync(null, local, app);
    return;
  }
  const leave = '<button data-act="leave">처음으로</button>';
  if (linkState === 'replaced') {
    app.innerHTML = screens.message('다른 창에서 이어서 하고 있다', '이 자리는 새로 연 창으로 옮겨 갔습니다.', leave);
  } else if (waiting) {
    app.innerHTML = screens.message('상대의 확인을 기다리는 중', '방에 남은 사람의 화면에서 “상대가 맞아요”를 눌러 주세요.', leave);
  } else if (!view || (local.solo && !view.partner.joined)) {
    app.innerHTML = screens.message('저택을 찾는 중', '잠시만 기다려 주세요.', leave);
  } else {
    const lost = linkState === 'lost' ? '<div class="offline" role="alert">연결이 끊겼다. 다시 잇는 중…</div>' : '';
    app.innerHTML = lost + screens.game(view, local);
    app.classList.toggle('is-offline', linkState === 'lost');
  }
  world?.sync(waiting || linkState === 'replaced' ? null : view, local, app);
  tick();
}

/** 구역이나 단계가 바뀔 때 장면을 가렸다가 연다. */
function curtain(next: GameView): void {
  const titles: Partial<Record<GameView['phase'], [string, string]>> = {
    explore: [`${next.section + 1}번째 구역`, THEMES[next.section].name],
    door: ['잠긴 문', next.section === 0 ? '태엽 자물쇠' : '등대 신호'],
  };
  if (next.chapter === 2) {
    titles.explore = [`${next.section + 1}번째 온실`, GARDEN_NAMES[next.section]];
    titles.door = ['잠긴 문', '찢어진 일기'];
  }
  const [small, big] = titles[next.phase] ?? ['', ''];
  veil.querySelector('b')!.textContent = small;
  veil.querySelector('span')!.textContent = big;
  veil.className = '';
  void veil.offsetWidth;
  veil.className = big ? 'open titled' : 'open';
}

function setMusic(): void {
  // 오르골은 이동 담당의 폰에서만 울려, 마주 앉은 두 폰이 겹쳐 울리지 않는다.
  const walking = view?.phase === 'explore' || view?.phase === 'door';
  sound.music(view && walking && (view.role === 'mover' || local.solo) ? Math.max(0, 1 - view.gap / 12) : null, view?.chapter === 2);
}

const sameButTime = (a: GameView, b: GameView) => {
  const still = (v: GameView) => JSON.stringify({ ...v, timer: v.timer && { ...v.timer, remainingMs: 0 } });
  return still(a) === still(b);
};

function onView(from: Desk, next: GameView): void {
  from.view = next;
  if (next.timer) from.deadline = performance.now() + next.timer.remainingMs;
  if (from !== desk) return;
  const before = view;
  // 마지막 문에서는 서버가 몇 초마다 다시 알려 온다. 남은 시간만 다르면 누르던 버튼을 새로 만들지 않는다.
  if (before && desk.state === 'open' && sameButTime(before, next)) {
    view = next;
    deadline = from.deadline;
    return;
  }
  const moved = !before || before.round !== next.round || before.phase !== next.phase || before.section !== next.section;
  // 방을 옮기면 가까이 보던 것을 멈춘다.
  const at = (v: GameView | null) => v?.at && `${v.at.x},${v.at.y}`;
  const stepped = next.chapter === 2 ? at(before) !== at(next) : next.role === 'mover' && before?.gap !== next.gap;
  if (moved || (stepped && !local.sheet)) local.close = false;
  if (moved) {
    local.pin = local.piece = local.key = null;
    local.sheet = local.ring = false;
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
    const bad = !['door', 'halfDone', 'valve', 'scrap', 'unlock', 'noLock'].includes(kind);
    if (kind === 'swept') local.sheet = local.close = false;
    // 열쇠를 꽂고 나면 다음 열쇠를 새로 고른다. 맞았으면 꾸러미를 접어 지도를 보인다.
    if (kind === 'unlock' || kind === 'wrongKey') local.key = null;
    if (kind === 'unlock') local.ring = false;
    const text = next.chapter === 2 ? floodToast(kind, next.event.mine ?? true) : mansionToast(kind, next);
    if (text) toast(text, bad);
    if (bad) navigator.vibrate?.(kind === 'wrong' || kind === 'wrongKey' || kind === 'finalWrong' ? 80 : [120, 60, 180]);
  }
  if (before?.phase === 'explore' && stepped && !heard) sound.play.step();
  view = next;
  deadline = from.deadline;
  setMusic();
  render();
  if (heard) {
    world?.effect(heard === 'swept' && !next.event!.mine ? 'valve' : heard);
    ({ trap: sound.play.trap, caught: sound.play.caught, wrong: sound.play.wrong, finalWrong: sound.play.wrong, timeout: sound.play.lose, door: sound.play.door, halfDone: sound.play.half, swept: sound.play.swept, valve: sound.play.valve, scrap: sound.play.paper, unlock: sound.play.unlock, wrongKey: sound.play.wrong, noLock: sound.play.tap })[heard]();
  }
}

function closeDesks(): void {
  for (const d of desks) d.link?.close();
  desks = [];
  desk = null;
  view = null;
  waiting = false;
}

const REFUSALS = {
  missing: '그 번호의 방이 없습니다. 번호를 확인해 주세요.',
  full: '이미 두 사람이 들어간 방입니다.',
  denied: '상대가 입장을 거절했습니다.',
};

function enter(code: string, solo: boolean): void {
  closeDesks();
  notice = '';
  local.solo = solo;
  markSolo(code, solo);
  desks = (solo ? soloSeats(code) : [undefined]).map((seat) => {
    const d: Desk = { link: null, state: 'connecting', view: null, deadline: 0 };
    d.link = connect(
      code,
      (message) => {
        if (message.t === 'view') {
          waiting = false;
          onView(d, message.view);
        } else if (message.t === 'waiting') {
          waiting = true;
          render();
        } else if (message.t === 'refused') {
          if (message.reason === 'missing') forgetLast();
          goHome(REFUSALS[message.reason]);
        }
      },
      (state) => {
        d.state = state;
        if (d === desk) render();
      },
      seat,
    );
    return d;
  });
  desk = desks[0];
  render();
  void keepAwake();
}

/** 혼자 해보기에서 다른 역할의 화면으로 바꾼다. */
function swap(role: string): void {
  const other = desks.find((d) => d.view?.role === role);
  if (!other || other === desk) return;
  desk = other;
  view = other.view;
  local.close = local.sheet = local.ring = false;
  local.pin = local.piece = local.key = null;
  deadline = other.deadline;
  setMusic();
  render();
}

function goHome(text = ''): void {
  closeDesks();
  local.solo = false;
  notice = text;
  forgetCurrent();
  sound.music(null);
  render();
}

async function create(button: HTMLButtonElement, solo = false): Promise<void> {
  button.disabled = true;
  try {
    const response = await fetch('/api/rooms', { method: 'POST', body: JSON.stringify({ difficulty: local.difficulty, chapter: local.chapter }) });
    if (!response.ok) throw new Error(String(response.status));
    const { code, token } = (await response.json()) as { code: string; token: string };
    remember(code, token);
    enter(code, solo);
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
  if (!document.hidden && desk) void keepAwake();
});

function move(dir: Dir): void {
  const here = view?.phase === 'explore' ? view.rooms?.find((r) => !r.dx && !r.dy) : null;
  if (!here?.exits.includes(dir) || here.wet?.includes(dir)) return;
  world?.expect(dir);
  desk?.link?.send({ t: 'move', dir });
}

function inspect(): void {
  local.close = !local.close;
  render();
}

function pin(cell: number): void {
  local.close = false;
  local.pin = local.pin === cell ? null : cell;
  render();
}
if (world) {
  world.onMove = move;
  world.onInspect = inspect;
  world.onValve = () => app.querySelector<HTMLButtonElement>('[data-act="valve"]')?.click();
  world.onCell = (cell) => {
    if (view?.map?.marker === null || view?.chart?.marker === null) pin(cell);
  };
}

function perform(el: HTMLElement): void {
  const { act, value, dir, index, code } = el.dataset;
  if (act === 'set' || act === 'pour') sound.play.gear();
  else if (act === 'paste' || act === 'piece') sound.play.paper();
  else if (act === 'bell') sound.play.bell(Number(value));
  else if (act !== 'move') sound.play.tap();
  switch (act) {
    case 'difficulty':
      local.difficulty = value as Difficulty;
      return render();
    case 'chapter':
      local.chapter = Number(value) as Chapter;
      return render();
    case 'sheet':
      local.sheet = value === '1';
      local.close = false;
      return render();
    case 'piece':
      local.piece = local.piece === Number(value) ? null : Number(value);
      return render();
    case 'paste': {
      const piece = local.piece;
      local.piece = null;
      if (piece !== null) desk?.link?.send({ t: 'set', index: Number(index), value: piece });
      return render();
    }
    case 'ring':
      local.ring = !local.ring;
      return render();
    case 'key':
      local.key = Number(value);
      return render();
    case 'turn':
      if (local.key !== null) desk?.link?.send({ t: 'key', index: local.key });
      return;
    case 'valve':
      return desk?.link?.send({ t: 'valve' });
    case 'pour':
      world?.pull(el.querySelector<HTMLElement>('.slot')!.dataset.key!);
      return desk?.link?.send({ t: 'pour', handle: Number(value) });
    case 'create':
      return void create(el as HTMLButtonElement);
    case 'enter':
      return enter(code!, isSolo(code!));
    case 'leave':
      if (view && ['explore', 'door', 'page', 'ready', 'final'].includes(view.phase) && !confirm('방에서 나갈까요? 처음 화면에서 다시 돌아올 수 있습니다.')) return;
      return goHome();
    case 'mute':
      sound.toggleMute();
      local.muted = sound.isMuted();
      return render();
    case 'inspect':
      return inspect();
    case 'pin':
      return pin(Number(el.dataset.cell));
    case 'pick':
      local.hand = value as 'hour' | 'minute';
      return render();
    case 'swap':
      return swap(value!);
    case 'solo':
      return void create(el as HTMLButtonElement, true);
    case 'ready':
      for (const d of desks) d.link?.send(el.dataset.chapter ? { t: 'ready', chapter: Number(el.dataset.chapter) as Chapter } : { t: 'ready' });
      return;
    case 'lever':
    case 'clock':
      return desk?.link?.send({ t: act });
    case 'move':
      return move(Number(dir) as Dir);
    case 'set':
      return desk?.link?.send({ t: 'set', index: Number(index), value: Number(value) });
    case 'hand':
      return desk?.link?.send({ t: 'hand', hand: local.hand, value: Number(value) });
    case 'bell':
      return desk?.link?.send({ t: 'bell', bell: Number(value) });
    case 'admit':
    case 'deny':
      return desk?.link?.send({ t: 'admit', ok: act === 'admit' });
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
  enter(String(new FormData(event.target as HTMLFormElement).get('code')), false);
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
if (resume) enter(resume, isSolo(resume));
else render();
