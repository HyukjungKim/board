import type { Dir, GameView } from '../../shared/protocol';
import { BoardScene, type BoardState } from './board';
import { DeviceScene } from './device';
import { HomeScene } from './home';
import { Stage, type Play } from './stage';
import { WalkScene } from './walk';

/** 지금 화면에 맞는 장면을 고르고, 새 상태를 장면에 전한다. */
export class World {
  private stage: Stage;
  private key = '';
  onMove: (dir: Dir) => void = () => {};
  onCell: (cell: number) => void = () => {};

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas);
  }

  private use<T extends Play>(key: string, make: () => T): T {
    if (key !== this.key) {
      this.key = key;
      this.stage.show(make());
    }
    return this.stage.play as unknown as T;
  }

  sync(view: GameView | null, pin: number | null, app: HTMLElement): void {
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
        return scene;
      }).sync(view);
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
      board({ map, section: view.section, gap: view.gap, marker: map.marker, live: map.live, pin: map.live ? null : pin }, `board:${view.round}`);
      return;
    }
    if (view.phase === 'won' && view.result) {
      const { map, trail } = view.result;
      board({ map, trail, section: 2, gap: 99, marker: null, live: false, pin: null }, `result:${view.round}`);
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
