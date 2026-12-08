import { formatDate, statusLabel, type Prescription } from '../types'
import './PrescriptionCard.css'

// Contenu d'une carte d'ordonnance, à placer dans un élément .prescription-card.
export function PrescriptionSummary({ prescription: p }: { prescription: Prescription }) {
  return (
    <>
      <strong>Dr {p.doctor}</strong> — {p.patient}
      <br />
      Code : <code>{p.code}</code>
      <br />
      Le {formatDate(p.creation_date)} · {statusLabel(p)}
    </>
  )
}
