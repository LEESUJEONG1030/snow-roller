import type { ClientSurface, RenderElement } from 'claude-code'

import { MAX_R, RATIO, SEG, centers, drag, isDone, newGame, press, refill, release } from './game'
import type { Game, Man } from './game'

const HINTS = ['눈을 누른 채 좌우로 굴려 보세요', '하나 더 굴려서 첫 눈덩이 위에 올리면 완성!']
const SLABS = 16

export default function Snow(saved: Man | null, surface: ClientSurface<{ game: Game }>): RenderElement {
  const { Box, Button, Text } = surface.elements
  const game = surface.state?.game ?? newGame(saved)
  const redraw = () => surface.setState({ game })

  if (surface.state === undefined) {
    redraw()
    surface.onPointer(e => {
      const x = e.fine?.x ?? e.x + 0.5
      const y = e.fine?.y ?? e.y + 0.5

      if (e.type === 'down' && e.button === 'left') {
        press(game, x, y, surface.columns, surface.rows)
        redraw()
      } else if (e.type === 'move' && drag(game, x, y, surface.columns, surface.rows)) {
        redraw()
      } else if (e.type === 'up') {
        release(game, surface.rows)
        surface.post(game.man)
        redraw()
      }
    })
    surface.every(1000, () => refill(game) && redraw())
  }
  const { columns, rows } = surface

  const rect = (left: number, top: number, width: number, height: number, color: string) => (
    <Box position="absolute" left={left} top={top} width={width} height={height} backgroundColor={color} />
  )
  // 원 요소가 없어서 얇은 가로띠를 쌓아 둥글게 그린다
  const disc = (x: number, y: number, r: number, color: string) =>
    Array.from({ length: SLABS }, (_, i) => {
      const h = (2 * r) / SLABS
      const half = Math.sqrt(1 - ((i + 0.5) / (SLABS / 2) - 1) ** 2) * r * RATIO
      return rect(x - half, y - r + i * h, half * 2, h * 1.1, color)
    })
  const snowball = (x: number, y: number, r: number) => [
    ...disc(x, y, r, '#a9c0dd'),
    ...disc(x - r * 0.12, y - r * 0.08, r * 0.88, '#f5f9ff'),
  ]
  const dot = (x: number, y: number, size: number, color: string) =>
    rect(x - (size * RATIO) / 2, y - size / 2, size * RATIO, size, color)

  // 높이가 같은 이웃 구간을 한 덩어리로 그려 상자 수를 줄인다
  const drifts: { from: number; to: number; h: number }[] = []
  for (let i = 0; i < Math.ceil(columns / SEG); i++) {
    const h = Math.round((0.12 + (game.snow[i] ?? 1) * (0.42 + 0.08 * Math.sin(i * 0.2))) * 20) / 20
    const before = drifts.at(-1)
    if (before?.h === h) {
      before.to = i + 1
    } else {
      drifts.push({ from: i, to: i + 1, h })
    }
  }

  const { ball, man } = game
  const manX = man === null ? 0 : Math.min(man.x, columns)
  const at = centers(man?.radii ?? [], rows)
  const [bellyR = 0, headR = 0] = man?.radii ?? []
  const [belly = 0, head = 0] = at

  return (
    <Box width="100%" height="100%" overflow="hidden">
      {drifts.map(({ from, to, h }) => [
        rect(from * SEG, rows - h, (to - from) * SEG, h, '#c3d5ea'),
        rect(from * SEG, rows - h, (to - from) * SEG, 0.12, '#f5f9ff'),
      ])}
      {man?.radii.map((r, i) => snowball(manX, at[i] ?? 0, r))}
      {isDone(game) && [
        // 팔, 단추, 목도리, 얼굴, 모자
        rect(manX - bellyR * RATIO - 2.6, belly - 0.2, 3, 0.12, '#7a5236'),
        rect(manX + bellyR * RATIO - 0.4, belly - 0.2, 3, 0.12, '#7a5236'),
        dot(manX, belly - 0.1, 0.14, '#2b2f3a'),
        dot(manX, belly + 0.3, 0.14, '#2b2f3a'),
        rect(manX - headR * RATIO * 0.8, head + headR * 0.7, headR * RATIO * 1.6, 0.22, '#d2453d'),
        rect(manX + headR * RATIO * 0.3, head + headR * 0.7, 0.8, 0.6, '#d2453d'),
        dot(manX - headR * 0.75, head - headR * 0.2, 0.14, '#2b2f3a'),
        dot(manX + headR * 0.75, head - headR * 0.2, 0.14, '#2b2f3a'),
        rect(manX, head + headR * 0.08, 1.1, 0.13, '#ee8130'),
        rect(manX - headR * RATIO, head - headR * 0.85, headR * RATIO * 2, 0.12, '#2b2f3a'),
        rect(manX - headR * RATIO * 0.6, head - headR * 0.85 - 0.45, headR * RATIO * 1.2, 0.47, '#2b2f3a'),
      ]}
      {ball !== null && [
        snowball(ball.x, ball.y, ball.r),
        // 구르는 것이 보이도록 공과 함께 도는 자국
        [0, 2.1, 4.2].map(a =>
          dot(
            ball.x + Math.cos(ball.turn + a) * ball.r * RATIO * 0.5,
            ball.y + Math.sin(ball.turn + a) * ball.r * 0.5,
            ball.r * 0.16,
            '#a9c0dd',
          ),
        ),
      ]}
      <Box position="absolute" top={0} left={0}>
        {isDone(game) ? (
          <Button
            key="again"
            label="⛄ 완성! 새로 만들기"
            onPress={() => {
              Object.assign(game, newGame())
              surface.post(null)
              redraw()
            }}
          />
        ) : (
          <Text dimColor>{HINTS[Math.min(man?.radii.length ?? 0, MAX_R.length - 1)]}</Text>
        )}
      </Box>
    </Box>
  )
}
