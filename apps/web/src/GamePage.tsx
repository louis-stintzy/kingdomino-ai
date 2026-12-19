import { useMemo, useState } from 'react'
import {
  applyGameAction, createGame, DIRECTIONS, GAME_DRAW_COUNT, getDominoPositions,
  type GameAction, type GameState, type Position,
} from '@kingdomino/game-core'
import { DOMINOS } from '@kingdomino/game-data'
import { positionKey } from './board-utils'
import { DraftRow } from './components/DraftRow'
import { KingdomBoard } from './components/KingdomBoard'
import { getGameView } from './game-view'
import { getBoardFrame, getViewedPlayer } from './game-layout'
import './game-page.css'

function start(seed: string): GameState {
  return createGame({ catalog: DOMINOS, playerIds: ['player-1', 'player-2'], seed })
}

export function GamePage() {
  const [game, setGame] = useState(() => start('partie-demo'))
  const [seed, setSeed] = useState(game.seed)
  const [rotation, setRotation] = useState(1)
  const [anchor, setAnchor] = useState<Position | null>(null)
  const [showHints, setShowHints] = useState(true)
  const [viewedPlayer, setViewedPlayer] = useState<string>()
  const [error, setError] = useState('')
  const [preparedId, setPreparedId] = useState<string>()
  const view = useMemo(() => getGameView(game), [game])
  const { phase } = game
  const direction = DIRECTIONS[rotation]
  const oriented = view.placements.filter((action) => action.placement.direction === direction)
  const legalKeys = new Set(oriented.map(({ placement }) => positionKey(placement.anchor)))
  const preview = anchor && view.domino ? { anchor, direction } : null
  const previewValid = preview ? legalKeys.has(positionKey(preview.anchor)) : null
  const visiblePlayer = getViewedPlayer(game.players[0].id, view.pawn?.playerId, viewedPlayer)
  const playerIndex = game.players.findIndex(({ id }) => id === visiblePlayer)
  const player = game.players[playerIndex]
  const interactive = view.interactivePlayerId === player.id
  const frame = getBoardFrame(player.kingdom, interactive ? view.placements.map(({ placement }) => placement) : [])
  const prepared = view.selections.find(({ dominoId }) => dominoId === preparedId)
  const activePlayerIndex = game.players.findIndex(({ id }) => id === view.pawn?.playerId)

  function rotate(step: number) {
    setRotation((value) => (value + step + DIRECTIONS.length) % DIRECTIONS.length)
  }

  function cancelPreview() {
    setPreparedId(undefined)
    setAnchor(null)
    setError('')
  }

  function pawnLabel(id: string) {
    const playerIndex = game.players.findIndex(({ pawnIds }) => pawnIds.includes(id))
    return `Joueur ${playerIndex + 1} · Pion ${game.players[playerIndex].pawnIds.indexOf(id) + 1}`
  }

  function clearFeedback() {
    cancelPreview()
    setViewedPlayer(undefined)
  }

  function dispatch(action: GameAction) {
    try {
      setGame(applyGameAction(game, action))
      clearFeedback()
    } catch {
      setError('Cette action a été refusée. Choisissez une action disponible pour le pion actif.')
    }
  }

  function place(position: Position) {
    const action = oriented.find(({ placement }) => positionKey(placement.anchor) === positionKey(position))
    if (action) dispatch(action)
    else setError('Ce placement est interdit pour cette case et cette orientation.')
  }

  return (
    <main className="app-shell local-game" onKeyDown={(event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.nativeEvent.isComposing || !(event.target instanceof HTMLElement) ||
          event.target.closest('input, select, textarea, [contenteditable], [role="textbox"]')) return
      const key = event.key.toLowerCase()
      if (key === 'escape') cancelPreview()
      else if ((key === 'q' || key === 'e') && interactive && view.placements.length) rotate(key === 'q' ? -1 : 1)
      else if (key === 'enter' && prepared &&
          (!event.target.closest('button, a') || event.target.closest('.draft-slots button[aria-pressed="true"]'))) dispatch(prepared)
      else return
      event.preventDefault()
    }}>
      <header className="local-header">
        <div><h1>Partie locale</h1><p>Deux joueurs sur le même écran</p></div>
        <form className="game-controls" onSubmit={(event) => {
          event.preventDefault()
          setGame(start(seed))
          setRotation(1)
          clearFeedback()
        }}>
          <label>Seed <input required value={seed} onChange={(event) => setSeed(event.target.value)} /></label>
          <button className="secondary-button">Nouvelle partie</button>
        </form>
      </header>
      <section className="board-column game-status" data-owner={activePlayerIndex + 1}>
        <p>Seed utilisée <code>{game.seed}</code></p>
        <div role="status">
          <strong>{phase.kind === 'finished' ? `Partie terminée · ${GAME_DRAW_COUNT} manches jouées`
            : phase.kind === 'initial-draft' ? 'Sélection initiale'
            : `Manche ${phase.round} / ${GAME_DRAW_COUNT}`}</strong>
          {view.pawn && <p><strong>{pawnLabel(view.pawn.id)}</strong> — {view.discard ? `Défausse obligatoire du domino ${view.domino?.id} : aucun placement possible`
            : view.placing ? `Posez le domino ${view.domino?.id}` : 'Choisissez un domino'}</p>}
        </div>
        {view.discard && <button className="secondary-button" onClick={() => view.discard && dispatch(view.discard)}>Défausser le domino</button>}
        {view.placements.length > 0 && (
          <div className="game-controls">
            <button className="secondary-button" onClick={() => rotate(-1)}>Gauche (Q)</button>
            <label>Orientation <select value={rotation} onChange={(event) => setRotation(Number(event.target.value))}>
              {['Nord', 'Est', 'Sud', 'Ouest'].map((label, index) => <option key={label} value={index}>{label}</option>)}
            </select></label>
            <button className="secondary-button" onClick={() => rotate(1)}>Droite (E)</button>
            <button className="secondary-button" aria-pressed={showHints} onClick={() => setShowHints(!showHints)}>Repères de placement</button>
            <span>{oriented.length} placements dans cette orientation</span>
          </div>
        )}
        {prepared && <div className="game-controls">
          <button className="secondary-button" onClick={() => dispatch(prepared)}>Confirmer le domino {prepared.dominoId}</button>
          <button className="secondary-button" onClick={cancelPreview}>Annuler (Échap)</button>
        </div>}
        {preview && <p role="status">{previewValid ? 'Placement valide' : 'Placement interdit'}</p>}
        {error && <p role="alert">{error}</p>}
      </section>
      <div className="game-board-switch" role="group" aria-label="Royaume affiché">
        {game.players.map(({ id }, index) => <button key={id} className="secondary-button" aria-pressed={id === visiblePlayer} onClick={() => { setViewedPlayer(id); setAnchor(null) }}>Joueur {index + 1}</button>)}
      </div>
      <div className="game-boards" data-side={playerIndex + 1}>
            <section key={player.id} className="board-column player-board" data-owner={playerIndex + 1}>
              <h2>Royaume du joueur {playerIndex + 1}</h2>
              <p>{player.pawnIds.map((id, pawnIndex) => `Pion ${pawnIndex + 1}${id === view.pawn?.id ? ' (actif)' : ''}`).join(' · ')}</p>
              <KingdomBoard frame={frame} kingdom={player.kingdom} interactive={interactive} domino={view.domino}
                previewPositions={interactive && preview ? getDominoPositions(preview) : null}
                previewValid={previewValid} legalPlacementKeys={showHints ? legalKeys : undefined}
                onCellEnter={setAnchor} onCellLeave={() => setAnchor(null)} onCellClick={place} />
            </section>
        {(view.currentRow || view.draftRow) && (
          <div className="board-column game-draft">
            {view.currentRow && <DraftRow title="Tour courant" row={view.currentRow} activeId={view.domino?.id} game={game} pawnLabel={pawnLabel} onSelect={dispatch} />}
            {view.draftRow && <DraftRow title={phase.kind === 'initial-draft' ? 'Premier tirage' : 'Tour suivant'} row={view.draftRow} game={game} selections={view.selections} pawnLabel={pawnLabel} preparedId={preparedId}
              onSelect={(action) => { if (action.type === 'select-domino') setPreparedId(action.dominoId) }} />}
          </div>
        )}
      </div>
    </main>
  )
}
