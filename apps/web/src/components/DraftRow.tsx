import type {
  DraftSlot,
  GameAction,
  GameState,
  SelectedDomino,
} from '@kingdomino/game-core'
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

export function DraftRow({
  title,
  row,
  game,
  selections,
  pawnLabel,
  onSelect,
  preparedId,
  activeId,
}: Props) {
  return (
    <section>
      <h2>{title}</h2>
      <ul className="draft-slots">
        {row.map((slot) => {
          const domino = game.catalog.find(({ id }) => id === slot.dominoId)!
          const action = selections?.find(
            ({ dominoId }) => dominoId === slot.dominoId,
          )
          const resolved = 'resolved' in slot && slot.resolved
          const discarded =
            resolved &&
            game.discardedDominos.some(
              ({ dominoId }) => dominoId === slot.dominoId,
            )
          const owner = game.players.findIndex(
            ({ pawnIds }) =>
              slot.selectedByPawnId !== undefined &&
              pawnIds.includes(slot.selectedByPawnId),
          )
          const pawn = slot.selectedByPawnId
          const status = resolved
            ? discarded
              ? 'Défaussé'
              : 'Posé'
            : activeId === domino.id
              ? 'En jeu'
              : preparedId === domino.id
                ? 'Préparé'
                : pawn
                  ? 'Sélectionné'
                  : 'Disponible'
          const label = [
            `Domino ${domino.id}`,
            ...domino.tiles.map(
              ({ terrain, crowns }) =>
                TERRAIN_LABELS[terrain] +
                (crowns ? `, ${crowns} couronne(s)` : ''),
            ),
            status,
            pawn && pawnLabel(pawn),
          ]
            .filter(Boolean)
            .join(' · ')
          const tiles = (
            <span className="draft-tiles" aria-hidden="true">
              {domino.tiles.map((tile, index) => (
                <span key={index} className={`terrain--${tile.terrain}`}>
                  {TERRAIN_LABELS[tile.terrain]}
                  {tile.crowns > 0 && (
                    <small aria-label={`${tile.crowns} couronne(s)`}>
                      {'♛'.repeat(tile.crowns)}
                    </small>
                  )}
                </span>
              ))}
              {pawn && (
                <span className="draft-pawn">
                  {game.players[owner].pawnIds.indexOf(pawn) + 1}
                </span>
              )}
            </span>
          )
          return (
            <li
              key={slot.dominoId}
              data-highlight={status === 'Préparé' || status === 'En jeu'}
              data-outcome={
                resolved ? (discarded ? 'discarded' : 'placed') : undefined
              }
              data-owner={owner + 1}
            >
              {action ? (
                <button
                  type="button"
                  className="draft-piece"
                  aria-pressed={preparedId === domino.id}
                  aria-label={label}
                  onClick={(event) => {
                    onSelect(action)
                    if (event.detail > 0) event.currentTarget.blur()
                  }}
                >
                  {tiles}
                </button>
              ) : (
                <div className="draft-piece" role="img" aria-label={label}>
                  {tiles}
                </div>
              )}
              <small aria-hidden="true">
                #{domino.id} · {discarded && '× '}
                {status}
              </small>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
