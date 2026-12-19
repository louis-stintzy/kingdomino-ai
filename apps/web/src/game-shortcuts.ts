/** Traduit uniquement les touches disponibles dans le contexte courant. */
export function getGameShortcut(
  event: Pick<KeyboardEvent, 'key' | 'code' | 'repeat'>,
  context: {
    editing: boolean
    interactiveControl: boolean
    canRotate: boolean
    canConfirm: boolean
  },
) {
  if (context.editing) return
  const key = event.key.toLowerCase()
  if (key === 'escape') return 'cancel'
  if (context.canRotate && key === 'w') return 'left'
  if (context.canRotate && key === 'x') return 'right'
  if (
    context.canConfirm &&
    !context.interactiveControl &&
    !event.repeat &&
    (key === 'enter' || event.code === 'Space' || key === ' ')
  )
    return 'confirm'
}
