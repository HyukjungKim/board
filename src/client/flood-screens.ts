import { DIFFICULTIES, FINAL_DOOR, FLOOD, GREENHOUSE } from '../shared/config';
import type { Chart, DiaryPage, DiaryView, GameView, SluiceView, Tear } from '../shared/protocol';
import * as art from './art';
import { CHARACTERS, DIRS, iconAt, leave, mapView, readyButton, slot, type LocalState } from './screens';

export const HOUSE_NAMES = { mover: '서쪽 온실', guide: '동쪽 온실' };
export const GARDEN_NAMES = ['수련 온실', '고사리 온실', '유리 돔'];

const RULES = (view: GameView) => {
  const { guideSeesPosition, flippedView } = DIFFICULTIES[view.difficulty];
  return `<li>두 사람이 저마다 다른 온실을 걷는다. 둘 다 수문에 닿아야 문이 열린다.</li>
    <li>당신이 쥔 도면은 <b>상대의 온실</b>이다. 당신의 도면은 상대에게 있다.</li>
    <li>밸브를 돌리면 그 물길의 물이 <b>반대쪽 온실로</b> 옮겨 간다. 그 방에 상대가 서 있으면 휩쓸린다.</li>
    ${guideSeesPosition ? '' : '<li>도면에는 사람도 물도 보이지 않는다. 서로 물어보자.</li>'}
    ${flippedView ? '<li><b>도면은 걷는 사람이 보는 방향과 거꾸로다.</b> 도면의 오른쪽은 상대의 왼쪽이다.</li>' : ''}
    <li>누구든 움직이거나 밸브를 돌릴 때마다 자정의 집주인이 한 칸 다가온다. 말하는 동안에는 멈춰 있다.</li>`;
};

export function lobby(view: GameView, local: LocalState): string {
  const cast = [0, 1].map((seat) => {
    const role = seat === view.seat ? view.role : view.role === 'mover' ? 'guide' : 'mover';
    return `<div>${local.flat ? CHARACTERS[seat].art : slot('hero', `hero${seat}`, { seat })}<p class="job">${CHARACTERS[seat].name}</p><p>${HOUSE_NAMES[role]}</p></div>`;
  });
  const me = CHARACTERS[view.seat];
  return local.solo
    ? `<main class="briefing"><h2>혼자 해보기</h2><div class="cast">${cast.join('')}</div><ul><li>위쪽의 <b>도로시</b>, <b>바르톨로</b>를 눌러 화면을 바꾼다. 화면을 바꾸는 것은 턴을 쓰지 않는다.</li>${RULES(view)}</ul>${readyButton(view, '시작하기', true)}${leave}</main>`
    : `<main class="briefing">${local.flat ? me.art : slot('hero', `hero${view.seat}`, { seat: view.seat }, 'tall')}
    <p class="job">${me.job} ${me.name}</p><h2>${HOUSE_NAMES[view.role]}</h2><ul>${RULES(view)}</ul>
    <p class="hint">서로의 화면은 보지 않기로 약속!</p>${readyButton(view, '준비됐어요', false)}</main>`;
}

/** 내가 걷는 온실의 평면 그림 */
function flatRooms(view: GameView): string {
  const S = 60;
  const cells = view.rooms!
    .filter((r) => Math.abs(r.dx) <= 2 && Math.abs(r.dy) <= 2)
    .map((r) => {
      const [x, y] = [(r.dx + 2) * S, (r.dy + 2) * S];
      const here = !r.dx && !r.dy;
      const passages = r.exits
        .map((d) => {
          const [px, py, w, h] = [[18, -8, 24, 16], [52, 18, 16, 24], [18, 52, 24, 16], [-8, 18, 16, 24]][d];
          return `<rect class="passage ${r.wet?.includes(d) ? 'wet' : ''}" x="${x + px}" y="${y + py}" width="${w}" height="${h}"/>`;
        })
        .join('');
      return `<g class="room ${here ? 'here' : ''} water-${r.water}" ${here && r.landmark !== null ? 'data-act="inspect" role="button" tabindex="0"' : ''}><rect class="floor" x="${x + 4}" y="${y + 4}" width="52" height="52" rx="3"/>${passages}${r.landmark === null ? '' : iconAt(r.landmark, x + 6, y + 6, 48)}${
        r.valve ? `<svg x="${x + 8}" y="${y + 8}" width="36" height="36" viewBox="0 0 48 48" class="art valve-mark">${art.MARK_BODIES[r.valve.mark]}</svg>` : ''
      }${r.gate ? `<path class="hatch" d="M${x + 14} ${y + 50}V${y + 24}a16 16 0 0 1 32 0v26z"/>` : ''}</g>`;
    })
    .join('');
  return `<svg class="dark" viewBox="0 0 300 300" role="img" aria-label="지나온 방">${cells}<svg x="152" y="146" width="28" height="28" viewBox="0 0 48 48">${art.pawn}</svg></svg>`;
}

/** 상대가 걷는 온실의 도면 */
function sheet(chart: Chart, pin: number | null): string {
  const S = 60;
  const at = (cell: number) => [(cell % chart.cols) * S, Math.floor(cell / chart.cols) * S];
  const walls: string[] = [];
  const cells = chart.exits
    .map((exits, cell) => {
      const [x, y] = at(cell);
      if (!(exits & 2)) walls.push(`M${x + S} ${y}v${S}`);
      if (!(exits & 4)) walls.push(`M${x} ${y + S}h${S}`);
      const { [cell]: canal } = chart.canals;
      const { [cell]: valve } = chart.valves;
      const { [cell]: prop } = chart.landmarks;
      const glyph = (id: number, px: number, py: number, size: number, cls: string) => `<svg class="art ${cls}" x="${x + px}" y="${y + py}" width="${size}" height="${size}" viewBox="0 0 48 48">${art.MARK_BODIES[id]}</svg>`;
      return `<g data-cell="${cell}" data-act="pin" data-exits="${exits}" data-landmark="${prop ?? ''}" data-canal="${canal ?? ''}" data-valve="${valve ?? ''}" data-gate="${cell === chart.gate}"><rect class="tile ${canal === null ? '' : 'canal'} ${chart.flooded?.includes(cell) ? 'full' : ''}" x="${x}" y="${y}" width="${S}" height="${S}"/>${
        canal === null ? '' : glyph(canal, 32, 32, 25, 'canal-mark')
      }${prop === null ? '' : iconAt(prop, x + 3, y + 2, canal === null ? 52 : 42)}${valve === null ? '' : `<circle class="wheel" cx="${x + 30}" cy="${y + 30}" r="20"/>${glyph(valve, 15, 15, 30, 'valve-mark')}`}${
        cell === chart.gate ? `<path class="hatch" d="M${x + 16} ${y + 54}V${y + 26}a14 14 0 0 1 28 0v28z"/>` : ''
      }</g>`;
    })
    .join('');
  const token = (cell: number | null, cls: string, body: string) => {
    if (cell === null) return '';
    const [x, y] = at(cell);
    return `<svg class="${cls}" x="${x + 32}" y="${y + 2}" width="26" height="28" viewBox="0 0 48 48">${body}</svg>`;
  };
  return `<svg class="plan garden" viewBox="-3 -3 ${chart.cols * S + 6} ${chart.rows * S + 6}" data-marker="${chart.marker ?? ''}" data-flooded="${chart.flooded?.join() ?? ''}">${cells}<path class="walls" d="M0 0h${chart.cols * S}v${chart.rows * S}H0z${walls.join('')}"/>${token(pin, 'pin', '<path d="M24 44C10 28 8 22 8 17a16 16 0 0 1 32 0c0 5-2 11-16 27z"/><circle cx="24" cy="17" r="6"/>')}${token(chart.marker, 'marker live', art.pawn)}</svg>`;
}

export function explore(view: GameView, local: LocalState): string {
  const here = view.rooms!.find((r) => !r.dx && !r.dy)!;
  const { landmark, valve } = here;
  const chart = view.chart!;
  const flip = `<div class="leaves" role="group" aria-label="보는 곳"><button data-act="sheet" data-value="0" aria-pressed="${!local.sheet}">내 온실</button><button data-act="sheet" data-value="1" aria-pressed="${local.sheet}">상대의 도면</button></div>`;
  if (local.sheet) {
    const { pin } = local;
    const prop = pin === null ? null : chart.landmarks[pin];
    const glyph = pin === null ? null : (chart.canals[pin] ?? chart.valves[pin]);
    const caption = `${pin === null ? '상대가 걷는 온실의 도면' : '핀을 꽂은 방'}`;
    const plan = sheet(chart, chart.marker === null ? pin : null);
    return `<main class="chart garden-chart">${flip}${mapView(local, plan)}<div class="caption"><span>${caption}</span>${
      prop === null ? '' : `<img data-act="inspect" role="button" tabindex="0" src="${art.portrait(prop)}" alt="핀을 꽂은 방의 가구">`
    }${glyph === null ? '' : `<span class="enamel">${art.mark(glyph)}</span>`}</div>${local.close && prop !== null ? `<div class="closeup" data-act="inspect"><img src="${art.portrait(prop)}" alt="핀을 꽂은 방의 가구"></div>` : ''}</main>`;
  }
  const gate = view.atGate!;
  const status = gate.me ? '수문 앞이다. 상대가 제 수문에 닿아야 열린다.' : gate.partner ? '상대는 수문 앞에서 기다린다.' : '';
  return `<main class="walk garden-walk" data-landmark="${landmark ?? ''}" data-close="${local.close}" data-water="${here.water}" data-wet="${here.wet!.join('')}" data-valve="${valve?.mark ?? ''}" data-here="${valve?.here ?? ''}" data-gate="${here.gate ?? false}">${flip}
    ${!local.flat ? '<div class="viewport"></div>' : local.close && landmark !== null ? `<img class="dark" data-act="inspect" src="${art.portrait(landmark)}" alt="방에 있는 가구">` : flatRooms(view)}
    ${status && `<p class="here-name">${status}</p>`}
    <div class="dpad">${DIRS.map((d) => {
      const wet = here.wet!.includes(d);
      return `<button data-act="move" data-dir="${d}" data-wet="${wet}" ${here.exits.includes(d) && !wet ? '' : 'disabled'} ${wet ? 'aria-label="물에 잠김"' : ''}>${wet ? '<svg viewBox="0 0 48 48" class="art"><path d="M5 18q6-7 13 0t13 0 12 0M5 31q6-7 13 0t13 0 12 0"/></svg>' : art.arrow(d)}</button>`;
    }).join('')}${valve ? `<button class="valve-button" data-act="valve" aria-label="밸브 돌리기"><span class="enamel">${art.mark(valve.mark)}</span></button>` : ''}</div>
    ${valve ? `<p class="hint valve-state">${valve.here ? '물이 이쪽 온실에 있다' : '물이 상대 온실에 있다'}</p>` : ''}
  </main>`;
}

const strip = (text: string, tear: Tear | null, front: boolean) =>
  `<span class="scrap ${front ? 'front' : 'back'} ${tear ? '' : 'blurred'}"><span class="sheet" style="clip-path:${art.tornEdge(tear ?? [0, 0, 0], front)}">${text}</span></span>`;

/** 찢어진 일기. 한 사람은 앞쪽을 읽고, 한 사람은 뒤쪽 조각을 맞춘다. */
export function diary(view: DiaryView, local: LocalState): string {
  if (view.side === 'fronts')
    return `<main class="puzzle torn"><h2>찢어진 일기</h2><div class="notebook"><h3>${view.title}</h3><ol>${view.lines
      .map((l) => `<li data-tear="${l.tear?.join('') ?? ''}" data-text="${l.text}">${strip(l.text, l.tear, true)}</li>`)
      .join('')}</ol></div><p class="hint">뒤쪽 조각은 상대에게 있다.</p></main>`;
  const { slots, pieces } = view;
  const shown = (p: number) => strip(pieces[p].text, pieces[p].tear, false);
  return `<main class="puzzle torn"><h2>찢어진 일기</h2><div class="notebook backs"><h3>${view.title}</h3><ol>${slots
    .map((p, i) => `<li><button data-act="paste" data-index="${i}" ${local.piece === null ? 'disabled' : ''} aria-label="${i + 1}번째 줄">${p === null ? '<span class="gap"></span>' : shown(p)}</button></li>`)
    .join('')}</ol></div>
    <div class="scraps">${pieces
      .map((p, i) => `<button data-act="piece" data-value="${i}" data-tear="${p.tear.join('')}" data-text="${p.text}" data-used="${slots.includes(i)}" aria-pressed="${local.piece === i}">${shown(i)}</button>`)
      .join('')}</div>
    <button class="primary" data-act="lever" ${slots.includes(null) ? 'disabled' : ''}>풀로 붙이기</button><p class="hint">조각을 고르고 줄을 누른다. 옮길 때마다 한 칸씩 다가온다.</p></main>`;
}

const paper = (p: DiaryPage) => `<article class="notebook whole"><h3>${p.title}</h3>${p.lines.map((l) => `<p>${l}</p>`).join('')}</article>`;
export const diaryBook = (pages: DiaryPage[]) => `<section class="book"><h3>온실지기 마르게리타의 일기</h3>${pages.map(paper).join('')}</section>`;

export const page = (view: GameView, local: LocalState) =>
  `<main class="puzzle torn"><h2>이어진 일기</h2>${paper(view.page!)}${readyButton(view, '다음 온실로', local.solo)}</main>`;

export function gettingReady(view: GameView, local: LocalState): string {
  const { tankRounds } = FLOOD[view.difficulty];
  return `<main class="center final-gate">${local.flat ? '' : slot('tanks', 'gate-tanks', { tanks: '4,2,3', target: '1,3,5' }, 'tall')}<p class="hint">마지막 문</p><h2>자정의 수문</h2>
    <p>${view.event?.kind === 'timeout' ? '물이 다시 차올랐다. 수조도 새로 바뀌었다.' : `아낀 ${view.savedTurns}턴이 시간이 되었다.`}</p>
    <strong class="countdown">${FINAL_DOOR.seconds}<small>초</small>${view.bonusSeconds ? ` + ${view.bonusSeconds}<small>초</small>` : ''}</strong>
    <ul class="gate-rules"><li>수조의 물을 금빛 눈금에 맞춘다. ${tankRounds > 1 ? `저마다 ${tankRounds}번씩이다.` : ''}</li><li>당신의 수조를 움직이는 손잡이는 상대가 쥐고 있다.</li><li>손잡이를 당기면 한쪽이 비거나 차오를 때까지 물이 흐른다.</li><li>너무 많이 당기면 처음으로 돌아가고 ${FINAL_DOOR.wrongAnswerSeconds}초가 사라진다.</li></ul>${readyButton(view, '시작하기', local.solo)}</main>`;
}

const TANK_NAMES = ['왼쪽', '가운데', '오른쪽'];
export function sluice(s: SluiceView, local: LocalState): string {
  const size = GREENHOUSE.tankSize;
  const flat = `<svg class="tanks" viewBox="0 0 300 150" role="img" aria-label="수조">${s.tanks
    .map((n, i) => `<g transform="translate(${i * 100 + 20} 10)"><rect class="water" x="2" y="${130 - n * 25}" width="56" height="${n * 25}"/><path class="glass" d="M0 0v132h60V0"/>${Array.from({ length: size }, (_, t) => `<path class="tick" d="M0 ${130 - (t + 1) * 25}h12"/>`).join('')}<path class="goal" d="M-8 ${130 - s.target[i] * 25}h76"/></g>`)
    .join('')}</svg>`;
  const mine = s.done
    ? '<p class="solved">내 수조가 맞았다</p>'
    : `<section class="my-tanks" data-tanks="${s.tanks}" data-target="${s.target}" data-round="${s.round}">${local.flat ? flat : slot('tanks', 'tanks', { tanks: s.tanks.join(), target: s.target.join() }, 'tanks-slot')}
      <p class="hint">${s.rounds > 1 ? `${s.rounds}번 가운데 ${s.round + 1}번째, ` : ''}넘치기까지 ${s.left}번</p>
      <div class="paper pipes">${s.sheet.map((h) => `<div data-mark="${h.mark}" data-from="${h.from}" data-to="${h.to}">${art.mark(h.mark)}<b>${TANK_NAMES[h.from]}</b>${art.arrow(1)}<b>${TANK_NAMES[h.to]}</b></div>`).join('')}</div></section>`;
  const theirs = s.partnerDone
    ? '<p class="solved">상대의 수조가 맞았다</p>'
    : `<section class="handles"><h3>상대 수조의 손잡이</h3><div>${s.handles.map((m, i) => `<button data-act="pour" data-value="${i}" data-mark="${m}">${local.flat ? '' : slot('handle', `handle${s.handles.join()}-${i}`, { mark: m })}${local.flat ? art.mark(m) : ''}</button>`).join('')}</div></section>`;
  return `<main class="last sluice">${mine}${theirs}</main>`;
}
