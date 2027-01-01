# 거꾸로 저택

거꾸로 선 저택에서 둘이 말로 길을 찾아 탈출하는 2인 협동 웹게임입니다. 폰, 아이패드, 랩탑, 데스크탑 가운데 아무 기기나 두 대로 마주 앉아 합니다.

지금은 두 장이 있습니다. 첫 화면에서 고르거나, 탈출한 뒤 이어서 갑니다.

## 1장 자정의 복도

- **이동 담당**은 말을 움직이지만 함정을 볼 수 없습니다. 가고 싶은 방을 누르거나 화살표 버튼을 씁니다.
- **안내 담당**은 길과 함정을 모두 보지만 움직일 수 없습니다. 지도를 눌러 핀을 꽂을 수 있습니다.
- 안내 담당의 지도는 구역마다 문 둘레가 **찢겨** 있습니다. 이동 담당이 저택에 떨어진 조각을 주우면 그 자리에서 채워집니다.
- 문 둘레는 **쇠창살**로 막혀 있습니다. 이동 담당이 자물쇠에 새겨진 열쇠 모양을 설명하면, 안내 담당이 **열쇠 꾸러미**에서 골라 꽂습니다. 꾸러미의 열쇠는 손잡이, 보석, 고리, 이빨 가운데 한 군데만 다른 것이 많습니다. 틀린 열쇠를 꽂으면 집주인이 두 칸 다가옵니다.

## 2장 물에 잠긴 온실

- 두 사람이 **저마다 다른 온실**을 걷습니다. 손에 쥔 도면은 상대의 온실 것입니다. 둘 다 수문에 닿아야 문이 열립니다.
- **밸브**를 돌리면 같은 문양이 붙은 물길의 물이 상대 온실로 옮겨 갑니다. 내 길을 열면 상대의 길이 잠길 수 있고, 상대가 그 방에 서 있으면 휩쓸려 하트를 잃습니다.
- 문마다 온실지기의 **찢어진 일기**가 있습니다. 한 사람은 앞쪽을, 한 사람은 뒤쪽 조각을 갖고 말로 짝을 맞춥니다. 저택이 거꾸로 매달린 까닭이 여기에 적혀 있습니다.
- 마지막 수문에서는 상대가 쥔 손잡이로 내 수조의 물을 맞춥니다.

| | Easy | Normal | Hard |
|---|---|---|---|
| 도면 | 상대의 자리와 물이 보인다 | 보이지 않는다 | 보이지 않고 방향도 거꾸로다 |
| 물길 | 2개 | 3개, 닮은 문양 | 4개, 닮은 문양 |
| 일기 | 4줄 | 5줄, 닮은 자국 | 6줄, 닮은 자국에 2줄은 번졌다 |
| 수조 | 1번씩 | 2번씩 | 3번씩, 손잡이 4개 |

## 자정의 집주인

- 움직이거나 장치를 만질 때만 **자정의 집주인**이 한 칸 다가옵니다. 상의하는 동안에는 멈춰 있습니다.

## 1장의 난이도

| | Easy | Normal | Hard |
|---|---|---|---|
| 말의 위치 | 지도에 보인다 | 구역마다 모르는 방에서 시작 | 구역마다 모르는 방에서 시작 |
| 구역마다 놓인 가구 | 5개, 모두 다르다 | 7개, 닮은 것 3개와 2개가 섞인다 | 9개, 닮은 것 4개와 3개가 섞인다 |
| 무너진 통로 (이동 담당에게만 보임) | 없음 | 구역마다 1개 | 구역마다 2개 |
| 쇠창살과 열쇠 | 1곳, 열쇠 4개 | 1곳, 열쇠 6개 | 2곳, 열쇠 8개 |
| 해독서 | 그대로 읽는다 | 예외 규칙 1개 | 예외 규칙 2개, 얼룩진 줄은 장치 쪽 쪽지와 합쳐 읽는다 |
| 두 사람의 지도 | 같은 방향 | 같은 방향 | 서로 뒤집힌다 |

지도를 만들 때 두 사람이 되어 미리 걸어 봅니다. 서로 정확히 말하면 운에 맡기지 않고도 위치를 찾아 문까지 갈 수 있는 지도만 씁니다. 집주인과의 거리도 이때 걸린 걸음에 맞춰 정합니다.

## 가구

48종 104가지가 있습니다. 24종은 한두 군데만 다른 모양이 둘에서 넷까지 있습니다. 배 그림만 해도 돛이 빨간지 파란지, 바다인지 강인지에 따라 네 가지라서 "배 그림"이라고만 하면 방을 찾을 수 없습니다. 무엇이 단서인지는 게임 화면에서 알려 주지 않습니다. 이동 담당이 가구를 누르면 가까이 보이고, 안내 담당이 핀을 꽂은 방의 그림을 누르면 크게 보입니다.

모형을 고친 뒤에는 `npm run portraits`로 안내 담당의 그림을 다시 찍습니다. `npm run portraits -- 64 65`처럼 번호를 고를 수도 있습니다. 번호는 `src/shared/furniture.ts`의 순서입니다.

## 화면 크기

폰 화면(`style.css`)이 기준입니다. 더 넓은 기기에는 `wide.css`가 배치만 덧입힙니다. 아이패드 세로에서는 폰과 같은 순서로 크게 놓고, 아이패드 가로와 랩탑, 데스크탑에서는 왼쪽에 게임판, 오른쪽에 상태와 버튼을 놓습니다. 방향키로도 움직일 수 있습니다.

`wide.css`의 규칙은 모두 너비 700px, 높이 560px 이상인 화면에서만 걸립니다. 폰에 걸리는 규칙이 생기면 검사가 실패합니다.

## 혼자 해보기

첫 화면의 **혼자 해보기**를 누르면 한 기기에서 두 역할을 모두 맡습니다. 위쪽의 **이동 담당**, **안내 담당**을 눌러 화면을 바꾸며, 규칙은 둘이 할 때와 같습니다.

## 실행

```bash
npm install
```

```bash
npm run dev
```

`http://localhost:8787`을 엽니다. 주소 끝에 `?flat`을 붙이면 3D 대신 평면 화면으로 나옵니다.

## Cloudflare 배포

1. Cloudflare 대시보드의 **Workers & Pages**에서 새 Worker를 만들며 GitHub 저장소 `board`를 가져옵니다.
2. Worker 이름은 `upside-mansion`으로 적습니다. `wrangler.jsonc`의 `name`과 같아야 하고, 게임 주소에도 들어갑니다.
3. 배포 명령은 `npx wrangler deploy`, 운영 브랜치는 `main`으로 둡니다. 빌드 명령은 비워 둡니다. 화면 파일은 배포 명령이 함께 만듭니다.

이후 `main`에 반영할 때마다 자동으로 배포됩니다. Durable Object는 SQLite 방식이라 첫 배포 때 자동으로 만들어집니다.

## 테스트

```bash
npm test
```

난이도마다 지도와 퍼즐 1만 판을 만들어 모두 풀리는지, 정답이 하나인지, 비밀 정보가 상대에게 가지 않는지 검사합니다. 2장은 두 화면에 보이는 것만 말로 주고받는 로봇이 집주인에게 잡히지 않고 지나갈 수 있는지도 봅니다.

```bash
npm run test:e2e
```

브라우저 창 두 개로 방 만들기부터 탈출까지 실제로 플레이합니다. 각 화면에 있는 정보만 읽어 풉니다.

## 구조

| 위치 | 내용 |
|---|---|
| `src/shared/config.ts` | **난이도와 모든 게임 수치** |
| `src/shared/furniture.ts`, `keys.ts` | 가구와 열쇠의 모양 |
| `src/game/` | 지도와 퍼즐 생성, 규칙, 역할별로 보낼 정보 |
| `src/game/story.ts` | 온실지기의 일기 |
| `src/worker/` | 방(Durable Object), 재접속, 타이머 |
| `src/client/style.css`, `wide.css` | 폰 화면과, 넓은 화면에 덧입히는 배치 |
| `src/client/three/` | 3D 모형과 장면 |
| `src/client/furniture/` | 모형을 찍은 가구 그림 |
| `src/client/sounds/` | 위키미디어 공용에서 가져온 효과음 |
| `src/client/screens.ts`, `flood-screens.ts` | 1장과 2장의 버튼과 글이 있는 화면 |

그림과 모형, 오르골 선율은 모두 코드로 새로 만들었습니다. 글꼴은 고운바탕(SIL Open Font License)입니다.

효과음은 [위키미디어 공용](https://commons.wikimedia.org)의 녹음을 잘라 썼습니다. 모두 퍼블릭 도메인이거나 CC0입니다.

| 쓰인 곳 | 원본 | 만든 이 | 이용 조건 |
| --- | --- | --- | --- |
| 종, 자정의 종소리 | [Bienenkorbglocke.1133.Hz.ogg](https://commons.wikimedia.org/wiki/File:Bienenkorbglocke.1133.Hz.ogg) | Membeth | CC0 |
| 시계 똑딱 | [Clock ticking.ogg](https://commons.wikimedia.org/wiki/File:Clock_ticking.ogg) | natalie | 퍼블릭 도메인 |
| 톱니 | [Winding a music box.ogg](https://commons.wikimedia.org/wiki/File:Winding_a_music_box.ogg) | ezwa | 퍼블릭 도메인 |
| 종이 | [Turning a page.ogg](https://commons.wikimedia.org/wiki/File:Turning_a_page.ogg) | planish | 퍼블릭 도메인 |
| 함정, 쇠창살 | [Metal box springs open.ogg](https://commons.wikimedia.org/wiki/File:Metal_box_springs_open.ogg) | stephan | 퍼블릭 도메인 |
| 자물쇠 | [Rusty metal door clasp.ogg](https://commons.wikimedia.org/wiki/File:Rusty_metal_door_clasp.ogg) | stephan | 퍼블릭 도메인 |
| 틀렸을 때 | [Door handle creaking.ogg](https://commons.wikimedia.org/wiki/File:Door_handle_creaking.ogg) | stephan | 퍼블릭 도메인 |
| 문 | [Squeaky door.ogg](https://commons.wikimedia.org/wiki/File:Squeaky_door.ogg) | leonmire | 퍼블릭 도메인 |
| 밸브 | [Squeaky door hinge.ogg](https://commons.wikimedia.org/wiki/File:Squeaky_door_hinge.ogg) | MKFI | 퍼블릭 도메인 |
| 물살 | [Bathtub water splashes.ogg](https://commons.wikimedia.org/wiki/File:Bathtub_water_splashes.ogg) | gradha | 퍼블릭 도메인 |
| 온실의 물 | [Kitchen sink draining water.ogg](https://commons.wikimedia.org/wiki/File:Kitchen_sink_draining_water.ogg) | stephan | 퍼블릭 도메인 |
| 발소리 | [Dull thud.ogg](https://commons.wikimedia.org/wiki/File:Dull_thud.ogg) | gregoryweir | 퍼블릭 도메인 |

