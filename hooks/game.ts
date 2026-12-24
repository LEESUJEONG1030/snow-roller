// 눈 굴리기 규칙. 길이는 글자 칸 단위이고, 반지름은 세로 칸(row) 기준이다.

/** 글자 칸 하나의 세로/가로 비율. 공이 납작하거나 길쭉해 보이면 이 값을 고친다 */
export const RATIO = 2.1
/** 몸통·머리 눈덩이의 최대 반지름 */
export const MAX_R = [1.4, 1] as const
/** 눈 한 구간의 가로 칸 수 */
export const SEG = 2

const START_R = 0.2
const MIN_R = 0.35
const GROWTH = 0.03
const REFILL = 0.04

export type Ball = { x: number; y: number; r: number; turn: number; isHeld: boolean }
/** 땅에 세운 눈사람: 가로 위치와 아래부터의 눈덩이 반지름 */
export type Man = { x: number; radii: number[] }
export type Game = {
  /** 구간마다 남은 눈, 0~1. 없는 구간은 가득 찬 것으로 본다 */
  snow: number[]
  ball: Ball | null
  man: Man | null
}

export const newGame = (man: Man | null = null): Game => ({
  snow: [],
  ball: null,
  man: man && { x: man.x, radii: [...man.radii] },
})

/** 저장소에서 읽은 값이 쓸 수 있는 눈사람인지 */
export const isMan = (value: unknown): value is Man =>
  typeof value === 'object' &&
  value !== null &&
  'x' in value &&
  Number.isFinite(value.x) &&
  'radii' in value &&
  Array.isArray(value.radii) &&
  value.radii.length >= 1 &&
  value.radii.length <= MAX_R.length &&
  value.radii.every((r, i) => typeof r === 'number' && r > 0 && r <= (MAX_R[i] ?? 0))
export const isDone = (game: Game) => game.man?.radii.length === MAX_R.length

/** 땅에 놓인 공의 중심 높이 */
export const restY = (r: number, rows: number) => rows - 0.2 - r

function moveTo(game: Game, ball: Ball, x: number, y: number, columns: number, rows: number): void {
  const from = ball.x
  const to = Math.max(0, Math.min(columns, x))
  const rest = restY(ball.r, rows)

  ball.x = to
  // 충분히 들어 올려야 공중에 뜬다. 그 아래에서는 땅을 구른다
  if (y < rest - 0.8) {
    ball.y = Math.max(ball.r, y)
    return
  }
  const cap = MAX_R[game.man?.radii.length ?? 0] ?? 0
  const last = Math.floor(Math.max(from, to) / SEG)

  for (let i = Math.floor(Math.min(from, to) / SEG); i <= last; i++) {
    ball.r = Math.min(cap, Math.sqrt(ball.r ** 2 + (game.snow[i] ?? 1) * GROWTH))
    game.snow[i] = 0
  }
  ball.turn += (to - from) / (ball.r * RATIO)
  ball.y = restY(ball.r, rows)
}

export function press(game: Game, x: number, y: number, columns: number, rows: number): void {
  if (isDone(game)) {
    return
  }
  game.ball ??= { x, y: rows, r: START_R, turn: 0, isHeld: true }
  game.ball.isHeld = true
  moveTo(game, game.ball, x, y, columns, rows)
}

export function drag(game: Game, x: number, y: number, columns: number, rows: number): boolean {
  if (!game.ball?.isHeld) {
    return false
  }
  moveTo(game, game.ball, x, y, columns, rows)
  return true
}

export function release(game: Game, rows: number): void {
  const { ball, man } = game

  if (!ball?.isHeld) {
    return
  }
  ball.isHeld = false

  if (ball.r < MIN_R) {
    game.ball = null
  } else if (man === null) {
    game.man = { x: ball.x, radii: [ball.r] }
    game.ball = null
  } else if (Math.abs(ball.x - man.x) < ((man.radii[0] ?? 0) + ball.r) * RATIO) {
    man.radii.push(ball.r)
    game.ball = null
  } else {
    ball.y = restY(ball.r, rows)
  }
}

/** 치운 자리에 눈이 조금씩 다시 쌓인다. 달라진 것이 있으면 true */
export function refill(game: Game): boolean {
  let isChanged = false

  game.snow.forEach((depth, i) => {
    if (depth < 1) {
      game.snow[i] = Math.min(1, depth + REFILL)
      isChanged = true
    }
  })
  return isChanged
}

/** 쌓인 눈덩이들의 중심 높이, 아래부터 */
export function centers(radii: readonly number[], rows: number): number[] {
  const at: number[] = []

  radii.forEach((r, i) => {
    at.push(i === 0 ? restY(r, rows) : (at[i - 1] ?? 0) - ((radii[i - 1] ?? 0) + r) * 0.85)
  })
  return at
}
