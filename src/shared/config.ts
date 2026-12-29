/**
 * 게임 수치는 모두 이 파일에 있다. 난이도 조절은 여기만 고치면 된다.
 */
export type Difficulty = 'Easy' | 'Normal' | 'Hard';

export interface DifficultyConfig {
  /** 두 사람이 함께 쓰는 하트 */
  hearts: number;
  /** 구역마다 주는 여유 턴. 추격자의 거리 = 위치를 찾고 돌아가는 데까지 필요한 턴 + 여유 턴 */
  slackTurns: number;
  /** 구역마다 놓는 함정 수 */
  trapsPerSection: number;
  /** 구역마다 놓는 가구(위치를 설명할 표식) 수 */
  landmarksPerSection: number;
  /** 아낀 1턴이 마지막 문에서 몇 초가 되는지 */
  secondsPerSavedTurn: number;
  /** 안내 담당에게 말의 위치를 계속 보여줄지. false면 구역마다 아무도 모르는 방에서 시작한다. */
  guideSeesPosition: boolean;
  /** 두 사람의 지도를 180도 뒤집을지 */
  flippedView: boolean;
  /** 구역마다 섞는 닮은 가구 무리의 크기. [3, 2]면 닮은 것 셋과 닮은 것 둘. 비어 있으면 닮은 가구를 섞지 않는다. */
  lookalikes: number[];
  /** 구역마다 무너져 있는 통로 수. 지도에는 없고, 바로 앞에 선 이동 담당에게만 보인다. */
  rubblePerSection: number;
  /** 쇠창살로 막힌 문 둘레의 너비(방 수). 안내 담당의 지도에서는 이곳이 찢겨 있고, 조각은 이동 담당이 저택에서 주워 온다. */
  tornColumns: number;
  /** 구역마다 문 둘레로 들어가는 길의 쇠창살 수. 하나만 열면 된다. 자물쇠는 이동 담당에게, 열쇠는 안내 담당에게 있다. */
  barsPerSection: number;
  /** 안내 담당이 쥔 꾸러미의 열쇠 수. 대부분 정답과 한 군데만 다르다. */
  keysOnRing: number;
  /** 미로에 추가로 뚫는 통로 수 (갈림길이 늘어난다) */
  extraPassages: number;
  /** 해독서에서 얼룩진 줄 수. 메울 단서는 장치를 보는 사람에게 있다. */
  smudges: number;
  /** 해독서의 예외 규칙 수 (0~2) */
  decoderRules: 0 | 1 | 2;
  /** 마지막 문에서 종을 울리는 횟수 */
  bellRounds: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  Easy: {
    hearts: 5,
    slackTurns: 10,
    trapsPerSection: 2,
    landmarksPerSection: 5,
    secondsPerSavedTurn: 3,
    guideSeesPosition: true,
    lookalikes: [],
    rubblePerSection: 0,
    tornColumns: 2,
    barsPerSection: 1,
    keysOnRing: 4,
    extraPassages: 4,
    smudges: 0,
    flippedView: false,
    decoderRules: 0,
    bellRounds: 1,
  },
  Normal: {
    hearts: 3,
    slackTurns: 8,
    trapsPerSection: 3,
    landmarksPerSection: 7,
    secondsPerSavedTurn: 2,
    guideSeesPosition: false,
    lookalikes: [3, 2],
    rubblePerSection: 1,
    tornColumns: 2,
    barsPerSection: 1,
    keysOnRing: 6,
    extraPassages: 7,
    smudges: 0,
    flippedView: false,
    decoderRules: 1,
    bellRounds: 2,
  },
  Hard: {
    hearts: 2,
    slackTurns: 5,
    trapsPerSection: 4,
    landmarksPerSection: 9,
    secondsPerSavedTurn: 2,
    guideSeesPosition: false,
    lookalikes: [4, 3],
    rubblePerSection: 2,
    tornColumns: 2,
    barsPerSection: 2,
    keysOnRing: 8,
    extraPassages: 8,
    smudges: 2,
    flippedView: true,
    decoderRules: 2,
    bellRounds: 3,
  },
};

/** 저장된 방과 맞지 않게 규칙이 바뀌면 올린다. 예전 방은 새 지도로 다시 시작한다. */
export const RULES_VERSION = 4;

export const DEFAULT_DIFFICULTY: Difficulty = 'Normal';

export type Chapter = 1 | 2;
export const CHAPTERS: Record<Chapter, { name: string; line: string }> = {
  1: { name: '자정의 복도', line: '한 사람은 걷고, 한 사람은 보고 연다.' },
  2: { name: '물에 잠긴 온실', line: '둘 다 걷는다. 내 길을 열면 상대의 길이 잠긴다.' },
};

/** 2장. 하트, 여유 턴, 아낀 턴의 값, 지도 뒤집기는 1장의 난이도를 그대로 쓴다. */
export interface FloodConfig {
  /** 구역마다 있는 물길 수. 물길마다 밸브가 하나 있다. */
  canals: number;
  /** 온실마다 놓는 가구 수 */
  landmarks: number;
  /** 최단 풀이에서 밸브를 돌리는 횟수의 하한 */
  minValves: number;
  /** 위치를 모르고 시작할 때 주변을 둘러보라고 더 주는 턴 */
  searchTurns: number;
  /** 비슷하게 생긴 물길 문양을 섞을지 */
  similarMarks: boolean;
  /** 일기 한 장에서 찢어진 줄 수 */
  tornLines: number;
  /** 찢어진 자국을 서로 닮게 할지 */
  similarTears: boolean;
  /** 마지막 수문에서 한 사람이 맞추는 물탱크 묶음의 수 */
  tankRounds: number;
  /** 묶음 하나를 맞추는 데 필요한 손잡이 횟수 */
  tankPours: number;
  /** 최단 횟수보다 더 당겨 봐도 되는 횟수. 넘으면 물이 넘쳐 처음부터다. */
  tankSpare: number;
  /** 한 사람이 쥔 손잡이 수 */
  handles: 3 | 4;
}
export const FLOOD: Record<Difficulty, FloodConfig> = {
  Easy: { canals: 2, landmarks: 5, minValves: 2, searchTurns: 0, similarMarks: false, tornLines: 4, similarTears: false, tankRounds: 1, tankPours: 3, tankSpare: 3, handles: 3 },
  Normal: { canals: 3, landmarks: 6, minValves: 3, searchTurns: 3, similarMarks: true, tornLines: 5, similarTears: true, tankRounds: 2, tankPours: 3, tankSpare: 2, handles: 3 },
  Hard: { canals: 4, landmarks: 7, minValves: 4, searchTurns: 5, similarMarks: true, tornLines: 6, similarTears: true, tankRounds: 3, tankPours: 3, tankSpare: 1, handles: 4 },
};
export const GREENHOUSE = {
  cols: 4,
  rows: 4,
  sections: 3,
  /** 두 사람의 걸음과 밸브를 모두 더한 최단 풀이의 범위 */
  minTurns: 12,
  maxTurns: 26,
  /** 한 사람이 적어도 이만큼은 걷는다 */
  minSteps: 4,
  /** 미로에 추가로 뚫는 통로 수 */
  extraPassages: 4,
  /** 물길 하나가 한쪽 온실에서 잠그는 방 수의 범위 */
  roomsPerCanal: [1, 3],
  /** 물탱크 한 칸의 높이 */
  tankSize: 5,
} as const;

export const MAP = {
  cols: 6,
  rowsPerSection: 3,
  sections: 3,
  /** 구역마다 안전한 최단 경로의 길이 범위 */
  minSafePath: 5,
  maxSafePath: 11,
  /** 위치를 모르고 시작할 때, 처음 본 모습과 똑같은 방이 구역에 적어도 이만큼 있다 */
  minLookalikeRooms: 3,
  /** 위치를 찾고, 막힌 길을 돌아 문까지 가는 걸음의 상한 */
  maxGuidedSteps: 24,
  /** 지도 조각은 들어선 방에서 적어도 이만큼 떨어져 있다 */
  minStepsToScrap: 2,
  /** 안전한 길 바로 옆에 붙어 있어야 하는 함정 수 */
  minTrapsBesidePath: 1,
  /** 어느 방에서든 이 걸음 안에 가구가 있다 */
  maxStepsToLandmark: 3,
} as const;

/** 틀린 열쇠를 꽂으면 집주인이 다가오는 칸 수 (맞는 열쇠는 1칸) */
export const WRONG_KEY_TURNS = 2;

export const FINAL_DOOR = {
  seconds: 90,
  maxBonusSeconds: 30,
  /** 틀린 답을 넣으면 줄어드는 시간 (아무 답이나 넣는 것을 막는다) */
  wrongAnswerSeconds: 5,
} as const;

export const NETWORK = {
  pingMs: 4_000,
  /** 이 시간 동안 신호가 없으면 연결이 끊긴 것으로 본다 */
  staleMs: 12_000,
  /** 마지막 문에서 연결 상태를 확인하는 간격 */
  watchMs: 4_000,
  /** 아무도 쓰지 않는 방을 지우는 시간 */
  roomIdleMs: 6 * 60 * 60 * 1000,
} as const;

/** 결과 칭호. 위에서부터 처음 맞는 것을 준다. 하트를 잃은 횟수 기준. */
export const RANKS: { maxHeartsLost: number; title: string; line: string }[] = [
  { maxHeartsLost: 0, title: '자정을 속인 두 사람', line: '집주인은 아직도 열두 번째 종소리를 기다리고 있다.' },
  { maxHeartsLost: 1, title: '한 박자 빠른 두 사람', line: '외투 자락이 스쳤지만, 잡힌 것은 바람뿐이었다.' },
  { maxHeartsLost: 99, title: '끝내 문을 연 두 사람', line: '상처투성이의 저녁이었다. 그래도 문은 열렸다.' },
];
export const FLOOD_RANKS: typeof RANKS = [
  { maxHeartsLost: 0, title: '물길을 읽은 두 사람', line: '옷자락 하나 젖지 않았다. 온실의 꽃들이 고개를 돌려 배웅했다.' },
  { maxHeartsLost: 1, title: '젖은 신발의 두 사람', line: '발자국마다 물이 고였지만, 두 줄의 발자국은 끝까지 나란했다.' },
  { maxHeartsLost: 99, title: '파도를 건넌 두 사람', line: '몇 번을 떠밀려도 서로의 목소리가 들리는 쪽으로 헤엄쳤다.' },
];
