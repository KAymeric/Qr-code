import { useState } from 'react'
import { Link } from 'react-router'
import { PrescriptionSummary } from './PrescriptionCard'
import { usePrescriptions } from './usePrescriptions'

function Pharmacist() {
  const { prescriptions, error } = usePrescriptions()
  const [query, setQuery] = useState('')

  const search = query.trim()
  const results = prescriptions?.filter((p) => p.code.includes(search)) ?? []

  return (
    <section style={{ padding: 24, textAlign: 'left' }}>
      <h2>Comptoir</h2>
      <input
        type="search"
        inputMode="numeric"
        placeholder="Rechercher par code"
        aria-label="Rechercher une ordonnance par code"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ width: '100%', boxSizing: 'border-box', padding: 8, margin: '8px 0 16px', font: 'inherit' }}
      />

      {error && <p role="alert">Impossible de charger les ordonnances : {error}</p>}
      {!error && !prescriptions && <p>Chargement…</p>}
      {prescriptions && results.length === 0 && (
        <p>{search ? 'Aucune ordonnance ne correspond à ce code.' : 'Aucune ordonnance.'}</p>
      )}
      {results.length > 0 && (
        <ul className="prescription-list">
          {results.map((p) => (
            <li key={p.uuid}>
              <Link to={`/ordonnance/${p.uuid}`} className="prescription-card">
                <PrescriptionSummary prescription={p} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default Pharmacist
