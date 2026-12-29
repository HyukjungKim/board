import { DurableObject } from 'cloudflare:workers';
import { act, createGame, expire, setPaused, viewFor, type AnyGame } from '../game/game';
import { toMansionDir } from '../game/view';
import { NETWORK, RULES_VERSION, type Chapter, type Difficulty } from '../shared/config';
import {
  CLOSE_REFUSED,
  CLOSE_REPLACED,
  PING,
  PONG,
  type ClientMessage,
  type Seat,
  type ServerMessage,
} from '../shared/protocol';
import type { Env } from './index';

interface Saved {
  code: string;
  tokens: [string, string | null];
  game: AnyGame;
  touchedAt: number;
}

/** 소켓마다 붙여 두는 정보. 객체가 잠들었다 깨어나도 남는다. */
interface Tag {
  seat: Seat | null;
  waiting: boolean;
  since: number;
}

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

export class Room extends DurableObject<Env> {
  private saved: Saved | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    ctx.blockConcurrencyWhile(async () => {
      this.saved = (await ctx.storage.get<Saved>('room')) ?? null;
      // 예전 규칙으로 만든 방은 새 규칙의 지도로 다시 시작한다.
      if (this.saved && this.saved.game.rules !== RULES_VERSION) this.saved.game = createGame(this.saved.game.difficulty, newSeed(), this.saved.game.chapter ?? 1);
    });
  }

  /** 비어 있는 번호면 방을 만들고 첫 번째 자리의 토큰을 돌려준다. */
  async create(code: string, difficulty: Difficulty, chapter: Chapter): Promise<string | null> {
    if (this.saved) return null;
    const token = crypto.randomUUID();
    this.saved = { code, tokens: [token, null], game: createGame(difficulty, newSeed(), chapter), touchedAt: Date.now() };
    await this.save();
    return token;
  }

  async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    this.tag(server, { seat: null, waiting: false, since: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string' || raw.length > 500) return;
    let message: ClientMessage;
    try {
      message = JSON.parse(raw);
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    if (message.t === 'join') return this.join(ws, message.token);

    const { seat } = this.tagOf(ws);
    if (seat === null || !this.saved) return;
    this.tag(ws, { seat, waiting: false, since: Date.now() });
    if (message.t === 'admit') return this.admit(seat, message.ok);

    // 두 사람이 모두 있을 때만 게임이 진행된다.
    if (!this.online(0) || !this.online(1)) return this.sync();
    const { game } = this.saved;
    const action = message.t === 'move' ? { ...message, dir: toMansionDir(game, message.dir) } : message;
    const next = act(game, seat, action, Date.now(), newSeed());
    if (next) this.saved.game = next;
    this.saved.touchedAt = Date.now();
    await this.sync();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.dropped(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.dropped(ws);
  }

  async alarm(): Promise<void> {
    if (!this.saved) return;
    if (Date.now() - this.saved.touchedAt >= NETWORK.roomIdleMs) {
      for (const ws of this.ctx.getWebSockets()) this.refuse(ws, 'missing');
      this.saved = null;
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.sync();
  }

  private async join(ws: WebSocket, token?: string): Promise<void> {
    if (!this.saved) return this.refuse(ws, 'missing');
    if (this.tagOf(ws).seat !== null) return;
    const { tokens } = this.saved;
    let seat = token ? tokens.indexOf(token) : -1;
    if (seat < 0 && tokens[1] === null) {
      seat = 1;
      tokens[1] = crypto.randomUUID();
    }
    if (seat < 0) {
      // 빈자리는 없지만 한 명이 끊겨 있으면, 남은 사람에게 물어본다.
      const waiting = this.ctx.getWebSockets().some((s) => this.tagOf(s).waiting);
      if (waiting || this.online(0) === this.online(1)) return this.refuse(ws, 'full');
      this.tag(ws, { seat: null, waiting: true, since: Date.now() });
      this.send(ws, { t: 'waiting' });
      return this.sync();
    }
    await this.sit(ws, seat as Seat);
  }

  private async sit(ws: WebSocket, seat: Seat): Promise<void> {
    for (const old of this.ctx.getWebSockets()) {
      if (old !== ws && this.tagOf(old).seat === seat) {
        this.tag(old, { seat: null, waiting: false, since: 0 });
        old.close(CLOSE_REPLACED, 'replaced');
      }
    }
    this.tag(ws, { seat, waiting: false, since: Date.now() });
    this.saved!.touchedAt = Date.now();
    this.send(ws, { t: 'joined', token: this.saved!.tokens[seat]! });
    await this.sync();
  }

  private async admit(by: Seat, ok: boolean): Promise<void> {
    const ws = this.ctx.getWebSockets().find((s) => this.tagOf(s).waiting && s.readyState === WebSocket.OPEN);
    if (!ws) return this.sync();
    const seat = (1 - by) as Seat;
    if (!ok || this.online(seat)) {
      this.refuse(ws, 'denied');
      return this.sync();
    }
    this.saved!.tokens[seat] = crypto.randomUUID();
    await this.sit(ws, seat);
  }

  private async dropped(ws: WebSocket): Promise<void> {
    this.tag(ws, { seat: null, waiting: false, since: 0 });
    await this.sync();
  }

  private refuse(ws: WebSocket, reason: 'missing' | 'full' | 'denied'): void {
    this.send(ws, { t: 'refused', reason });
    this.tag(ws, { seat: null, waiting: false, since: 0 });
    ws.close(CLOSE_REFUSED, reason);
  }

  private online(seat: Seat): boolean {
    return this.ctx.getWebSockets().some((ws) => {
      const tag = this.tagOf(ws);
      if (tag.seat !== seat || ws.readyState !== WebSocket.OPEN) return false;
      const heard = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
      return Date.now() - Math.max(heard, tag.since) < NETWORK.staleMs;
    });
  }

  /** 시간과 연결 상태를 반영해 저장하고, 각 자리에 맞는 화면을 보낸다. */
  private async sync(): Promise<void> {
    if (!this.saved) return;
    const now = Date.now();
    const online: [boolean, boolean] = [this.online(0), this.online(1)];
    this.saved.game = expire(this.saved.game, now, newSeed()) ?? this.saved.game;
    this.saved.game = setPaused(this.saved.game, !online[0] || !online[1], now) ?? this.saved.game;
    await this.save();
    if (!this.saved) return;

    const sockets = this.ctx.getWebSockets();
    const presence = {
      code: this.saved.code,
      joined: [true, this.saved.tokens[1] !== null] as [boolean, boolean],
      online,
      rejoinRequest: sockets.some((s) => this.tagOf(s).waiting && s.readyState === WebSocket.OPEN),
    };
    for (const ws of sockets) {
      const { seat } = this.tagOf(ws);
      if (seat !== null) this.send(ws, { t: 'view', view: viewFor(this.saved.game, seat, presence, now) });
    }
  }

  private async save(): Promise<void> {
    const { game, touchedAt } = this.saved!;
    await this.ctx.storage.put('room', this.saved!);
    const idle = touchedAt + NETWORK.roomIdleMs;
    // 마지막 문에서는 시간 초과와 끊김, 복귀를 짧은 간격으로 확인한다.
    const watching = game.phase === 'final' && this.ctx.getWebSockets().length > 0;
    const next = watching ? Math.min(game.timer.endsAt ?? Infinity, Date.now() + NETWORK.watchMs) : idle;
    await this.ctx.storage.setAlarm(next);
  }

  private send(ws: WebSocket, message: ServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // 이미 닫힌 연결이다. 다시 들어오면 최신 화면을 받는다.
    }
  }

  private tag(ws: WebSocket, tag: Tag): void {
    ws.serializeAttachment(tag);
  }

  private tagOf(ws: WebSocket): Tag {
    return (ws.deserializeAttachment() as Tag | null) ?? { seat: null, waiting: false, since: 0 };
  }
}
