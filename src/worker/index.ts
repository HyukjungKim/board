import { CHAPTERS, DIFFICULTIES, type Chapter, type Difficulty } from '../shared/config';
import { Room } from './room';

export { Room };

export interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  ASSETS: Fetcher;
}

const random = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

async function createRoom(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { difficulty?: string; chapter?: number } | null;
  const { difficulty, chapter = 1 } = body ?? {};
  if (!difficulty || !Object.hasOwn(DIFFICULTIES, difficulty)) return new Response('bad difficulty', { status: 400 });
  if (!Object.hasOwn(CHAPTERS, chapter)) return new Response('bad chapter', { status: 400 });
  for (let i = 0; i < 20; i++) {
    const code = String(1000 + random(9000));
    const token = await env.ROOMS.getByName(code).create(code, difficulty as Difficulty, chapter as Chapter);
    if (token) return Response.json({ code, token });
  }
  return new Response('no free room', { status: 503 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/rooms' && request.method === 'POST') return createRoom(request, env);
    const socket = url.pathname.match(/^\/api\/rooms\/([1-9]\d{3})\/ws$/);
    if (socket) {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      return env.ROOMS.getByName(socket[1]).fetch(request);
    }
    if (url.pathname.startsWith('/api/')) return new Response('not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
