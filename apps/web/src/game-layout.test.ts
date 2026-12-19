import { createKingdom } from '@kingdomino/game-core'
import { expect, it } from 'vitest'
import { getBoardFrame, getViewedPlayer } from './game-layout'
import { createViewportPositions, VIEWPORT_RADIUS } from './board-utils'

it('keeps the active view unless the player explicitly consults the other kingdom', () => {
  expect(getViewedPlayer('one', 'one')).toBe('one')
  expect(getViewedPlayer('one', 'two')).toBe('two')
  expect(getViewedPlayer('one', 'two', 'one')).toBe('one')
  expect(getViewedPlayer('one')).toBe('one')
})

it('includes both halves of extreme legal placements without adding distant rows', () => {
  const frame = getBoardFrame(createKingdom(), [
    { anchor: { x: 5, y: 0 }, direction: 'east' },
    { anchor: { x: -5, y: 0 }, direction: 'west' },
  ])
  expect(frame.columns).toBe(13)
  expect(frame.positions).toHaveLength(13)
  expect(frame.positions[0]).toEqual({ x: -6, y: 0 })
  expect(frame.positions.at(-1)).toEqual({ x: 6, y: 0 })
})

it('keeps the sandbox viewport available independently of the compact frame', () => {
  expect(getBoardFrame(createKingdom(), []).positions).toEqual([{ x: 0, y: 0 }])
  expect(createViewportPositions(VIEWPORT_RADIUS)).toHaveLength(169)
})
