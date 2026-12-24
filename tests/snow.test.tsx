import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'snow-roller',
  component: 'AbovePrompt',
  surface: 'desktop',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('눈덩이 두 개를 굴려 쌓으면 완성되고, 다시 시작할 수 있다', async ($, on) => {
  mock.store(on)
  const ui = await $.ui.mount(BAND)
  const hint = (text: RegExp) => ui.find({ in: 'snow', type: 'Text', text })
  await ui.resize({ columns: 100, rows: 6 })

  // 살짝 누르기만 하면 아무것도 생기지 않는다
  await ui.pointer({ type: 'down', x: 5, y: 5, button: 'left' })
  await ui.pointer({ type: 'up', x: 5, y: 5, button: 'left' })
  expect(await hint(/좌우로/)).toBeDefined()

  for (let i = 0; i < 2; i++) {
    await ui.pointer({ type: 'down', x: 5, y: 5, button: 'left' })
    for (const x of [30, 60, 95, 50]) {
      await ui.pointer({ type: 'move', x, y: 5, button: 'left' })
    }
    await ui.pointer({ type: 'move', x: 50, y: 1, button: 'left' })
    await ui.pointer({ type: 'up', x: 50, y: 1, button: 'left' })
    if (i === 0) {
      expect(await hint(/하나 더/)).toBeDefined()
    }
    // 눈이 다시 쌓일 때까지
    await ui.advance(12_000)
  }
  expect(await ui.find({ in: 'snow', key: 'again' })).toBeDefined()

  await ui.press({ key: 'again' })
  expect(await hint(/좌우로/)).toBeDefined()
  await ui.unmount()
})

test('멀리 놓은 눈덩이는 쌓이지 않고 다시 집을 수 있다', async ($, on) => {
  mock.store(on)
  const ui = await $.ui.mount(BAND)
  await ui.resize({ columns: 100, rows: 6 })

  const roll = async (from: number, to: number) => {
    await ui.pointer({ type: 'down', x: from, y: 5, button: 'left' })
    await ui.pointer({ type: 'move', x: to, y: 5, button: 'left' })
    await ui.pointer({ type: 'up', x: to, y: 5, button: 'left' })
  }
  await roll(0, 40)
  await roll(95, 60)
  expect(await ui.find({ in: 'snow', type: 'Text', text: /하나 더/ })).toBeDefined()
  await roll(60, 41)
  expect(await ui.find({ in: 'snow', key: 'again' })).toBeDefined()
  await ui.unmount()
})

test('눈사람은 새로 열어도 남아 있고, 새로 만들기를 누르면 지워진다', async ($, on) => {
  mock.store(on, { man: { x: 50, radii: [1.1] } })
  const open = async () => {
    const ui = await $.ui.mount(BAND)
    await ui.resize({ columns: 100, rows: 6 })
    return ui
  }
  // 몸통만 만든 것을 이어서 완성한다
  let ui = await open()
  expect(await ui.find({ in: 'snow', type: 'Text', text: /하나 더/ })).toBeDefined()
  await ui.pointer({ type: 'down', x: 5, y: 5, button: 'left' })
  await ui.pointer({ type: 'move', x: 50, y: 5, button: 'left' })
  await ui.pointer({ type: 'up', x: 50, y: 5, button: 'left' })
  await ui.unmount()

  ui = await open()
  await ui.press({ key: 'again' })
  await ui.unmount()

  ui = await open()
  expect(await ui.find({ in: 'snow', type: 'Text', text: /좌우로/ })).toBeDefined()
  await ui.unmount()
})

test('저장된 값이 잘못되어 있으면 빈 눈밭에서 시작한다', async ($, on) => {
  mock.store(on, { man: { x: 1, radii: [99] } })
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ in: 'snow', type: 'Text', text: /좌우로/ })).toBeDefined()
  await ui.unmount()
})
