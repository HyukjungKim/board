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
    extraPassages: 8,
    smudges: 2,
    flippedView: true,
    decoderRules: 2,
    bellRounds: 3,
  },
};

/** 저장된 방과 맞지 않게 규칙이 바뀌면 올린다. 예전 방은 새 지도로 다시 시작한다. */
export const RULES_VERSION = 2;

export const DEFAULT_DIFFICULTY: Difficulty = 'Normal';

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
  maxGuidedSteps: 18,
  /** 안전한 길 바로 옆에 붙어 있어야 하는 함정 수 */
  minTrapsBesidePath: 1,
  /** 어느 방에서든 이 걸음 안에 가구가 있다 */
  maxStepsToLandmark: 3,
} as const;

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
