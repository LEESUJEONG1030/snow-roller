import type { Register } from 'claude-code'

import { isMan } from './game'

export const register: Register = on => {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.hasSurvey) {
      return next(e)
    }
    const { Box, Client } = $.ui.resolve(e)
    const stored = await $.store.get('man')

    return (
      <Box mono width="100%" height={6}>
        <Client key="snow" module="./snow.tsx" props={isMan(stored) ? stored : null} width="100%" height={6} />
      </Box>
    )
  })

  // 눈사람이 바뀔 때마다 저장한다. 여러 세션에서 만들면 마지막 것이 남는다
  on('ui.message', async ($, e, next) => {
    if (e.element === 'snow' && (e.data === null || isMan(e.data))) {
      await $.store.set('man', e.data)
    }
    return next(e)
  })
}
