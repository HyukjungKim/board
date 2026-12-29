import { Box3, type BufferAttribute } from 'three';
import { Kit, type Baked } from './kit';
import { CLASSICS } from './props-classics';
import { FAMILIES } from './props-families';
import { SINGLES } from './props-singles';

const baked = new Map<string, Baked>();
/** 가구 하나를 만들어 굳힌다. 한 번 만든 것은 다시 쓴다. */
function bake(id: number, detail: 'high' | 'low'): Baked {
  const key = `${id}:${detail}`;
  let model = baked.get(key);
  if (!model) {
    const k = new Kit(detail);
    const [kind, look] = [id >> 2, id & 3];
    if (kind < CLASSICS.length) CLASSICS[kind](k, look === 1);
    else if (kind < CLASSICS.length + FAMILIES.length) FAMILIES[kind - CLASSICS.length](k, (look & 1) === 1, look > 1);
    else SINGLES[kind - CLASSICS.length - FAMILIES.length](k);
    model = k.bake(detail === 'high');
    baked.set(key, model);
  }
  return model;
}

/** 가구를 방 크기에 맞출 때 쓰는 원래 크기 */
export function propBox(id: number): Box3 {
  const box = new Box3();
  for (const g of bake(id, 'high').parts.values()) box.union(new Box3().setFromBufferAttribute(g.attributes.position as BufferAttribute));
  return box;
}

/** 여러 가구를 한 묶음에 넣을 수 있도록 모형을 kit에 더하기만 한다. */
export function addProp(k: Kit, id: number, at: [number, number, number] = [0, 0, 0], scale = 1, turn = 0, detail: 'high' | 'low' = 'high'): void {
  k.absorb(bake(id, detail), { at, scale, turn: [0, turn, 0] });
}
