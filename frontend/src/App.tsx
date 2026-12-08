import { useEffect, useState } from 'react'
import './App.css'

type Health = { status: string; db: string; time?: string; message?: string }

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then(setHealth)
      .catch((e: Error) => setError(e.message))
  }, [])

  return (
    <main>
      <h1>QR Code</h1>
      <h2>État de l'API</h2>
      {error && <p>Backend injoignable : {error}</p>}
      {!error && !health && <p>Chargement…</p>}
      {health && <pre>{JSON.stringify(health, null, 2)}</pre>}
    </main>
  )
}

export default App
