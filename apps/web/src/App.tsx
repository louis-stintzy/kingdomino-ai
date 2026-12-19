import { useState } from 'react'
import { GamePage } from './GamePage'
import SandboxPage from './SandboxPage'

export default function App() {
  const [sandbox, setSandbox] = useState(false)
  return (
    <>
      <nav className="game-nav" aria-label="Mode de jeu">
        <button
          className="secondary-button"
          aria-pressed={!sandbox}
          onClick={() => setSandbox(false)}
        >
          Partie locale
        </button>
        <button
          className="secondary-button"
          aria-pressed={sandbox}
          onClick={() => setSandbox(true)}
        >
          Atelier du royaume
        </button>
      </nav>
      <div hidden={sandbox}>
        <GamePage shortcutsEnabled={!sandbox} />
      </div>
      <div hidden={!sandbox}>
        <SandboxPage />
      </div>
    </>
  )
}
