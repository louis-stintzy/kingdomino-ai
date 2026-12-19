import {
  getDominoPositions,
  type DominoPlacement,
  type Kingdom,
} from '@kingdomino/game-core'

/** Cadre le royaume et les deux moitiés de chaque pose légale, toutes orientations confondues. */
export function getBoardFrame(
  kingdom: Kingdom,
  placements: readonly DominoPlacement[],
) {
  const points = [
    kingdom.castle,
    ...kingdom.cells.map(({ position }) => position),
    ...placements.flatMap(getDominoPositions),
  ]
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const columns = Math.max(...xs) - minX + 1
  const rows = Math.max(...ys) - minY + 1
  const positions = Array.from({ length: columns * rows }, (_, index) => ({
    x: minX + (index % columns),
    y: minY + Math.floor(index / columns),
  }))
  return { columns, positions }
}

export function getViewedPlayer(
  first: string,
  active?: string,
  manual?: string,
) {
  return manual ?? active ?? first
}
