import { NETWORK } from '../shared/config';
import {
  CLOSE_REFUSED,
  CLOSE_REPLACED,
  PING,
  PONG,
  type ClientMessage,
  type ServerMessage,
} from '../shared/protocol';

const STORE = 'upside-mansion';
const CURRENT = 'upside-mansion:room';

interface Store {
  last: string | null;
  tokens: Record<string, string[]>;
  /** 혼자서 두 자리를 모두 맡은 방 */
  solo: string[];
}

function load(): Store {
  try {
    const store = JSON.parse(localStorage.getItem(STORE) ?? '') as Store;
    return { last: store.last ?? null, tokens: store.tokens ?? {}, solo: store.solo ?? [] };
  } catch {
    return { last: null, tokens: {}, solo: [] };
  }
}

function put(area: () => Storage, key: string, value: string | null): void {
  try {
    if (value === null) area().removeItem(key);
    else area().setItem(key, value);
  } catch {
    // 사생활 보호 모드에서는 저장하지 못할 수 있다. 게임은 계속된다.
  }
}

function read(area: () => Storage, key: string): string | null {
  try {
    return area().getItem(key);
  } catch {
    return null;
  }
}

/** 이 방의 자리 토큰을 기억한다. 최근 방 10개까지만 남긴다. */
export function remember(code: string, token: string): void {
  const store = load();
  const known = store.tokens[code] ?? [];
  const tokens = known.includes(token) ? known : [token, ...known].slice(0, 2);
  const recent = Object.entries(store.tokens).filter(([c]) => c !== code).slice(-9);
  put(() => localStorage, STORE, JSON.stringify({ ...store, last: code, tokens: { ...Object.fromEntries(recent), [code]: tokens } }));
  put(() => sessionStorage, CURRENT, code);
  put(() => sessionStorage, `${CURRENT}:${code}`, token);
}

export const currentRoom = () => read(() => sessionStorage, CURRENT);
export const lastRoom = () => load().last;

export function forgetCurrent(): void {
  put(() => sessionStorage, CURRENT, null);
}
export const isSolo = (code: string) => load().solo.includes(code);
export function markSolo(code: string, solo: boolean): void {
  const store = load();
  const rest = store.solo.filter((c) => c !== code).slice(-9);
  put(() => localStorage, STORE, JSON.stringify({ ...store, solo: solo ? [...rest, code] : rest }));
}
/** 혼자 하는 방의 두 자리. 둘째 자리는 처음 들어갈 때 비어 있다. */
export function soloSeats(code: string): SeatToken[] {
  const [first, second] = [...(load().tokens[code] ?? [])].reverse();
  return [{ token: first }, { token: second }];
}

export function forgetLast(): void {
  put(() => localStorage, STORE, JSON.stringify({ ...load(), last: null }));
}

/** 같은 브라우저의 다른 창이 쓰고 있는 토큰은 건너뛴다. 그래야 창 2개로도 둘이 앉을 수 있다. */
async function pickToken(code: string, mineHeld: string | null): Promise<string | undefined> {
  const mine = read(() => sessionStorage, `${CURRENT}:${code}`);
  const candidates = [...new Set([mine, ...(load().tokens[code] ?? [])])].filter((t): t is string => !!t);
  if (!navigator.locks) return candidates[0];
  const held = new Set((await navigator.locks.query()).held?.map((lock) => lock.name));
  return candidates.find((token) => token === mineHeld || !held.has(`${STORE}:${token}`));
}

export type LinkState = 'connecting' | 'open' | 'lost' | 'replaced';

/** 자리를 직접 정해 들어갈 때 쓴다. token이 비면 빈자리에 새로 앉는다. */
export interface SeatToken {
  token?: string;
}

export interface Link {
  send(message: ClientMessage): void;
  close(): void;
}

/** 방에 연결한다. 끊기면 같은 자리로 스스로 다시 연결한다. */
export function connect(code: string, onMessage: (m: ServerMessage) => void, onState: (s: LinkState) => void, seat?: SeatToken): Link {
  let socket: WebSocket | null = null;
  let stopped = false;
  let attempts = 0;
  let retry = 0;
  let lastHeard = 0;
  let heldToken: string | null = null;
  let releaseToken: (() => void) | null = null;

  /** 이 창이 쓰는 자리라고 다른 창에 알린다. */
  const hold = (token: string | null) => {
    if (token === heldToken) return;
    releaseToken?.();
    releaseToken = null;
    heldToken = token;
    if (!token || !navigator.locks) return;
    const until = new Promise<void>((resolve) => (releaseToken = resolve));
    void navigator.locks.request(`${STORE}:${token}`, () => until);
  };

  const open = async () => {
    clearTimeout(retry);
    if (stopped || document.hidden) return;
    const token = seat ? seat.token : await pickToken(code, heldToken);
    if (stopped || document.hidden || (socket && socket.readyState <= WebSocket.OPEN)) return;
    onState(attempts === 0 ? 'connecting' : 'lost');
    attempts++;
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${code}/ws`);
    socket = ws;
    lastHeard = Date.now();
    ws.onopen = () => {
      lastHeard = Date.now();
      ws.send(JSON.stringify({ t: 'join', token } satisfies ClientMessage));
    };
    ws.onmessage = ({ data }) => {
      if (ws !== socket) return;
      lastHeard = Date.now();
      if (data === PONG) return;
      const message = JSON.parse(data) as ServerMessage;
      if (message.t === 'joined') {
        attempts = 1;
        if (seat) seat.token = message.token;
        remember(code, message.token);
        hold(message.token);
        onState('open');
      }
      if (message.t === 'refused') stopped = true;
      onMessage(message);
    };
    ws.onclose = ({ code: reason }) => {
      if (ws !== socket) return;
      socket = null;
      if (stopped || reason === CLOSE_REFUSED) return;
      if (reason === CLOSE_REPLACED) {
        stopped = true;
        onState('replaced');
        return;
      }
      onState('lost');
      retry = window.setTimeout(open, Math.min(5000, 400 * attempts));
    };
  };

  const drop = () => {
    const old = socket;
    socket = null;
    old?.close();
  };

  const beat = window.setInterval(() => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(PING);
    // 응답이 없는 죽은 연결은 버리고 새로 잇는다.
    if (socket && Date.now() - lastHeard > NETWORK.staleMs) {
      drop();
      onState('lost');
      void open();
    }
  }, NETWORK.pingMs);

  // 화면을 끄거나 다른 앱으로 가면 바로 끊어, 상대의 시간이 억울하게 흐르지 않게 한다.
  const onVisibility = () => {
    if (document.hidden) {
      drop();
      if (!stopped) onState('lost');
    } else void open();
  };
  document.addEventListener('visibilitychange', onVisibility);
  void open();

  return {
    send(message) {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
    },
    close() {
      stopped = true;
      clearTimeout(retry);
      clearInterval(beat);
      document.removeEventListener('visibilitychange', onVisibility);
      drop();
      hold(null);
    },
  };
}
