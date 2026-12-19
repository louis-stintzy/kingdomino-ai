import type { DraftSlot, GameAction, GameState, SelectedDomino } from '@kingdomino/game-core'
import { TERRAIN_LABELS } from '../board-utils'

interface Props {
  title: string
  row: readonly (DraftSlot | SelectedDomino)[]
  game: GameState
  selections?: readonly Extract<GameAction, { type: 'select-domino' }>[]
  pawnLabel: (id: string) => string
  onSelect: (action: GameAction) => void
}

export function DraftRow({ title, row, game, selections, pawnLabel, onSelect }: Props) {
  return (
    <section>
      <h2>{title}</h2>
      <ul className="draft-slots">
        {row.map((slot) => {
          const domino = game.catalog.find(({ id }) => id === slot.dominoId)!
          const action = selections?.find(({ dominoId }) => dominoId === slot.dominoId)
          const resolved = 'resolved' in slot && slot.resolved
          const discarded = resolved && game.discardedDominos.some(({ dominoId }) => dominoId === slot.dominoId)
          return (
            <li key={slot.dominoId}>
              <strong>Domino {domino.id}</strong>
              <div className="draft-tiles">
                {domino.tiles.map((tile, index) => (
                  <span key={index} className={`terrain--${tile.terrain}`}>
                    {TERRAIN_LABELS[tile.terrain]}
                    <small aria-label={`${tile.crowns} couronne(s)`}>{'♛'.repeat(tile.crowns) || '0 ♛'}</small>
                  </span>
                ))}
              </div>
              <span>{slot.selectedByPawnId ? pawnLabel(slot.selectedByPawnId) : 'Disponible'}{resolved && (discarded ? ' · Défaussé' : ' · Posé')}</span>
              {selections && <button className="secondary-button" disabled={!action} aria-label={`Choisir le domino ${domino.id}`} onClick={() => action && onSelect(action)}>Choisir</button>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
