import { getCurrentPawn, getLegalGameActions, type GameState } from '@kingdomino/game-core'

/** Projette les rangées et les actions du moteur vers les commandes visibles. */
export function getGameView(game: GameState) {
  const { phase } = game
  const pawn = getCurrentPawn(game)
  const actions = getLegalGameActions(game)
  const currentRow = phase.kind === 'turn' ? phase.currentRow : undefined
  const draftRow = phase.kind === 'initial-draft' ? phase.row
    : phase.kind === 'turn' ? phase.nextRow : undefined
  const placing = phase.kind === 'turn' && phase.step === 'place'
  const held = placing && currentRow?.find((slot) => slot.selectedByPawnId === pawn?.id && !slot.resolved)

  return {
    pawn,
    currentRow,
    draftRow,
    placing,
    domino: held ? game.catalog.find(({ id }) => id === held.dominoId) : undefined,
    selections: actions.filter((action) => action.type === 'select-domino'),
    placements: actions.filter((action) => action.type === 'place-domino'),
    discard: actions.find((action) => action.type === 'discard-domino'),
    interactivePlayerId: placing ? pawn?.playerId : undefined,
  }
}
