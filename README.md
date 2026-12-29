# The Board

거꾸로 선 저택에서 둘이 말로 길을 찾아 탈출하는 2인 협동 웹게임입니다. 폰 두 대로 마주 앉아 합니다.

- **이동 담당**은 말을 움직이지만 함정을 볼 수 없습니다. 가고 싶은 방을 누르거나 화살표 버튼을 씁니다.
- **안내 담당**은 길과 함정을 모두 보지만 움직일 수 없습니다. 지도를 눌러 핀을 꽂을 수 있습니다.
- 움직이거나 장치를 만질 때만 **자정의 집주인**이 한 칸 다가옵니다. 상의하는 동안에는 멈춰 있습니다.

## 실행

```bash
npm install
```

```bash
npm run dev
```

`http://localhost:8787`을 창 두 개로 열면 혼자서도 시험할 수 있습니다. 주소 끝에 `?flat`을 붙이면 3D 대신 평면 화면으로 나옵니다.

## Cloudflare 배포

1. Cloudflare 대시보드의 **Workers & Pages**에서 새 Worker를 만들며 GitHub 저장소 `board`를 가져옵니다.
2. Worker 이름은 `wrangler.jsonc`의 `name`과 같은 `board`로 둡니다.
3. 배포 명령은 `npx wrangler deploy`, 운영 브랜치는 `main`으로 둡니다. 빌드 명령은 비워 둡니다. 화면 파일은 배포 명령이 함께 만듭니다.

이후 `main`에 반영할 때마다 자동으로 배포됩니다. Durable Object는 SQLite 방식이라 첫 배포 때 자동으로 만들어집니다.

## 테스트

```bash
npm test
```

난이도마다 지도와 퍼즐 1만 판을 만들어 모두 풀리는지, 정답이 하나인지, 비밀 정보가 상대에게 가지 않는지 검사합니다.

```bash
npm run test:e2e
```

브라우저 창 두 개로 방 만들기부터 탈출까지 실제로 플레이합니다. 각 화면에 있는 정보만 읽어 풉니다.

## 구조

| 위치 | 내용 |
|---|---|
| `src/shared/config.ts` | **난이도와 모든 게임 수치** |
| `src/game/` | 지도와 퍼즐 생성, 규칙, 역할별로 보낼 정보 |
| `src/worker/` | 방(Durable Object), 재접속, 타이머 |
| `src/client/three/` | 3D 모형과 장면 |
| `src/client/screens.ts` | 버튼과 글이 있는 화면 |

그림, 모형, 소리는 모두 코드로 새로 만들었습니다. 글꼴은 고운바탕(SIL Open Font License)입니다.
