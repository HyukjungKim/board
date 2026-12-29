import { DIFFICULTIES } from '../../shared/config';
import type { Dir, GameView } from '../../shared/protocol';
import { BoardScene, type BoardState } from './board';
import { DeviceScene } from './device';
import { HomeScene } from './home';
import { Stage, type Play } from './stage';
import { WalkScene } from './walk';

/** 지금 화면에 맞는 장면을 고르고, 새 상태를 장면에 전한다. */
export class World {
  private stage: Stage;
  /** 혼자 할 때 화면을 바로바로 바꿀 수 있도록 최근 장면 둘을 남겨 둔다. */
  private recent = new Map<string, Play>();
  onMove: (dir: Dir) => void = () => {};
  onCell: (cell: number) => void = () => {};
  onInspect: () => void = () => {};

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas);
  }

  private use<T extends Play>(key: string, make: () => T): T {
    const play = (this.recent.get(key) as T | undefined) ?? make();
    this.recent.delete(key);
    this.recent.set(key, play);
    this.stage.show(play);
    // 첫 화면으로 나오면 지난 방의 장면은 모두 버린다.
    const keep = key === 'home' ? 1 : 2;
    for (const [old, scene] of [...this.recent].slice(0, -keep)) {
      this.recent.delete(old);
      this.stage.retire(scene);
    }
    return play;
  }

  sync(view: GameView | null, { pin, close }: { pin: number | null; close: boolean }, app: HTMLElement): void {
    this.stage.focus(app.querySelector<HTMLElement>('.viewport'));
    if (!view) {
      this.use('home', () => new HomeScene());
      return;
    }
    const moverSeat = view.role === 'mover' ? view.seat : 1 - view.seat;
    if (view.phase === 'explore' && view.rooms) {
      this.use(`walk:${view.round}:${view.section}`, () => {
        const scene = new WalkScene(view.seat, view.section);
        scene.onMove = (dir) => this.onMove(dir);
        scene.onInspect = () => this.onInspect();
        return scene;
      }).sync(view, close);
      return;
    }
    const board = (state: BoardState, key: string) =>
      this.use(key, () => {
        const scene = new BoardScene(moverSeat, state);
        scene.onCell = (cell) => this.onCell(cell);
        return scene;
      }).sync(state);
    if (view.phase === 'explore' && view.map) {
      const { map } = view;
      board({ map, section: view.section, gap: view.gap, marker: map.marker, named: !DIFFICULTIES[view.difficulty].lookalikes.length, pin: map.marker === null ? pin : null }, `board:${view.round}`);
      return;
    }
    if (view.phase === 'won' && view.result) {
      const { map, trail } = view.result;
      board({ map, trail, section: 2, gap: 99, marker: null, named: false, pin: null }, `result:${view.round}`);
      return;
    }
    const dark = view.phase === 'lost';
    this.use(`device:${view.section}:${dark}`, () => new DeviceScene(view.section, dark)).sync(app);
  }

  /** 버튼으로 움직였을 때도 장면이 방향을 알게 한다. */
  expect(dir: Dir): void {
    const { play } = this.stage;
    if (play instanceof WalkScene) play.expect(dir);
  }

  effect(kind: string): void {
    this.stage.play?.effect?.(kind);
    if (kind === 'trap') this.stage.rumble(0.45);
    if (kind === 'wrong' || kind === 'finalWrong') this.stage.rumble(0.14);
  }

  tap(x: number, y: number): boolean {
    return this.stage.tap(x, y);
  }
}
