import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Link } from 'react-router'
import { formatDate, type Prescription } from '../types'
import { PrescriptionSummary } from './PrescriptionCard'
import { usePrescriptions } from './usePrescriptions'
import './Client.css'

function Client() {
  const { prescriptions, error } = usePrescriptions()
  const [selected, setSelected] = useState<Prescription | null>(null)

  const selectedPath = selected ? `/ordonnance/${selected.uuid}` : null

  return (
    <section className="client">
      <div>
        <h2>Mes ordonnances</h2>
        {error && <p role="alert">Impossible de charger les ordonnances : {error}</p>}
        {!error && !prescriptions && <p>Chargement…</p>}
        {prescriptions?.length === 0 && <p>Aucune ordonnance.</p>}
        {prescriptions && prescriptions.length > 0 && (
          <ul className="prescription-list">
            {prescriptions.map((p) => (
              <li key={p.uuid}>
                <button
                  type="button"
                  className="prescription-card"
                  aria-pressed={selected?.uuid === p.uuid}
                  onClick={() => setSelected(p)}
                >
                  <PrescriptionSummary prescription={p} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="client-qr">
        {selected && selectedPath ? (
          <>
            <QRCodeSVG value={`${window.location.origin}${selectedPath}`} size={256} />
            <p>
              Code : <code>{selected.code}</code>
            </p>
            <p>
              Ordonnance du Dr {selected.doctor}, valable jusqu'au{' '}
              {formatDate(selected.validation_date)}
            </p>
            <Link to={selectedPath}>Voir l'ordonnance</Link>
          </>
        ) : (
          <p>Sélectionnez une ordonnance pour afficher son QR code.</p>
        )}
      </aside>
    </section>
  )
}

export default Client
