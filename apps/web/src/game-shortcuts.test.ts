import { expect, it } from 'vitest'
import { getGameShortcut } from './game-shortcuts'

const ready = {
  editing: false,
  interactiveControl: false,
  canRotate: true,
  canConfirm: true,
}
const key = (key: string, code = '', repeat = false) => ({ key, code, repeat })

it('maps W/X, Escape and both confirmation keys', () => {
  expect(getGameShortcut(key('W'), ready)).toBe('left')
  expect(getGameShortcut(key('x'), ready)).toBe('right')
  expect(getGameShortcut(key('Escape'), ready)).toBe('cancel')
  expect(getGameShortcut(key('Enter'), ready)).toBe('confirm')
  expect(getGameShortcut(key(' ', 'Space'), ready)).toBe('confirm')
})

it('preserves editing, native activation and scrolling without a prepared action', () => {
  expect(getGameShortcut(key('w'), { ...ready, editing: true })).toBeUndefined()
  for (const event of [key('Enter'), key(' ', 'Space')]) {
    expect(
      getGameShortcut(event, { ...ready, interactiveControl: true }),
    ).toBeUndefined()
    expect(
      getGameShortcut(event, { ...ready, canConfirm: false }),
    ).toBeUndefined()
    expect(getGameShortcut({ ...event, repeat: true }, ready)).toBeUndefined()
  }
})
