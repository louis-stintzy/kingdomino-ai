import { createKingdom } from '@kingdomino/game-core'
import { expect, it } from 'vitest'
import { getBoardFrame, getViewedPlayer } from './game-layout'
import { createViewportPositions, VIEWPORT_RADIUS } from './board-utils'
import { findPlacement } from './game-view'

it('keeps an excentric kingdom and the extreme half of a legal pose in frame', () => {
  const kingdom = {
    ...createKingdom(),
    cells: [
      {
        position: { x: 4, y: 1 },
        cell: { terrain: 'wheat' as const, crowns: 0, dominoId: '1' },
      },
    ],
  }
  const frame = getBoardFrame(kingdom, [
    { anchor: { x: 5, y: 1 }, direction: 'east' },
  ])
  expect(frame.columns).toBe(7)
  expect(frame.positions).toContainEqual({ x: 4, y: 1 })
  expect(frame.positions).toContainEqual({ x: 6, y: 1 })
})

it('resolves a prepared anchor only against current actions and orientation', () => {
  const anchor = { x: -5, y: 0 }
  const action = {
    type: 'place-domino',
    pawnId: 'pawn',
    placement: { anchor, direction: 'west' },
  } as const
  expect(findPlacement([action], { ...anchor }, 'west')).toBe(action)
  expect(findPlacement([action], anchor, 'east')).toBeUndefined()
  expect(findPlacement([], anchor, 'west')).toBeUndefined()
})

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
