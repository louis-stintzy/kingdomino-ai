import type { DraftSlot, GameAction, GameState, SelectedDomino } from '@kingdomino/game-core'
import { TERRAIN_LABELS } from '../board-utils'

interface Props {
  title: string
  preparedId?: string
  activeId?: string
  row: readonly (DraftSlot | SelectedDomino)[]
  game: GameState
  selections?: readonly Extract<GameAction, { type: 'select-domino' }>[]
  pawnLabel: (id: string) => string
  onSelect: (action: GameAction) => void
}

export function DraftRow({ title, row, game, selections, pawnLabel, onSelect, preparedId, activeId }: Props) {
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
            <li key={slot.dominoId} data-highlight={preparedId === slot.dominoId || activeId === slot.dominoId}
              data-owner={game.players.findIndex(({ pawnIds }) => !!slot.selectedByPawnId && pawnIds.includes(slot.selectedByPawnId)) + 1}>
              <strong>Domino {domino.id}</strong>
              <div className="draft-tiles">
                {domino.tiles.map((tile, index) => (
                  <span key={index} className={`terrain--${tile.terrain}`}>
                    {TERRAIN_LABELS[tile.terrain]}
                    {tile.crowns > 0 && <small aria-label={`${tile.crowns} couronne(s)`}>{'♛'.repeat(tile.crowns)}</small>}
                  </span>
                ))}
              </div>
              <span>{slot.selectedByPawnId ? pawnLabel(slot.selectedByPawnId) : 'Disponible'}{resolved ? (discarded ? ' · Défaussé' : ' · Posé') : slot.selectedByPawnId ? ' · Sélectionné' : ''}{activeId === domino.id && ' · En jeu'}</span>
              {action && <button className="secondary-button" aria-pressed={preparedId === domino.id} aria-label={`Préparer le domino ${domino.id}`} onClick={() => onSelect(action)}>{preparedId === domino.id ? 'Choix préparé' : 'Choisir'}</button>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
