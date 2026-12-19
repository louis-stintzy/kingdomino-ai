import {
  applyGameAction,
  createGame,
  type GameState,
} from '@kingdomino/game-core'
import { DOMINOS } from '@kingdomino/game-data'
import { expect, it } from 'vitest'
import { getGameView } from './game-view'

it('projects both boards and all phases of a complete local game', () => {
  let game: GameState = createGame({
    catalog: DOMINOS,
    playerIds: ['one', 'two'],
    seed: 'partie-demo',
  })
  expect(getGameView(game).draftRow).toHaveLength(4)
  expect(getGameView(game).selections).toHaveLength(4)
  expect(getGameView(game).currentRow).toBeUndefined()
  let sawFinalRound = false
  for (let count = 0; count < 96; count += 1) {
    const view = getGameView(game)
    if (game.phase.kind === 'finished')
      throw new Error('Partie terminée trop tôt')
    expect(view.pawn?.id).toBe(game.phase.turnOrder[game.phase.activePawnIndex])
    expect(
      game.players.find(({ id }) => id === view.pawn?.playerId)?.pawnIds,
    ).toContain(view.pawn?.id)
    if (game.phase.kind === 'turn') {
      expect(view.currentRow).toHaveLength(4)
      if (game.phase.round === 12) {
        sawFinalRound = true
        expect(view.draftRow).toBeUndefined()
        expect(view.selections).toHaveLength(0)
      } else {
        expect(view.draftRow).toHaveLength(4)
      }
    }
    const placing = game.phase.kind === 'turn' && game.phase.step === 'place'
    expect(
      game.players
        .filter(({ id }) => view.interactivePlayerId === id)
        .map(({ id }) => id),
    ).toEqual(placing ? [view.pawn?.playerId] : [])
    const action = placing
      ? (view.placements[0] ?? view.discard)
      : view.selections[0]
    if (!action) throw new Error('Commande indisponible')
    game = applyGameAction(game, action)
  }
  expect(sawFinalRound).toBe(true)
  expect(game.phase.kind).toBe('finished')
  expect(getGameView(game)).toMatchObject({
    pawn: undefined,
    currentRow: undefined,
    draftRow: undefined,
    interactivePlayerId: undefined,
    selections: [],
    placements: [],
    discard: undefined,
  })
})
