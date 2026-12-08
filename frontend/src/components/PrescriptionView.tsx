import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { formatDate, isExpired, statusLabel, type Prescription } from '../types'

function PrescriptionView() {
  const { uuid } = useParams()
  const [prescription, setPrescription] = useState<Prescription | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [consuming, setConsuming] = useState(false)
  const [consumeError, setConsumeError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/prescriptions/${uuid}`)
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? `Erreur ${res.status}`)
        return data
      })
      .then(setPrescription)
      .catch((e: Error) => setError(e.message))
  }, [uuid])

  async function consume() {
    setConsuming(true)
    setConsumeError(null)
    try {
      const res = await fetch(`/api/prescriptions/${uuid}/consume`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `Erreur ${res.status}`)
      setPrescription(data)
    } catch (e) {
      setConsumeError((e as Error).message)
    } finally {
      setConsuming(false)
    }
  }

  if (error) return <p role="alert">{error}</p>
  if (!prescription) return <p>Chargement…</p>

  return (
    <article style={{ padding: 24, textAlign: 'left' }}>
      <h2>Ordonnance</h2>
      <p>
        <strong>Patient :</strong> {prescription.patient}
      </p>
      <p>
        <strong>Docteur :</strong> {prescription.doctor}
      </p>
      <p>
        <strong>Date :</strong> {formatDate(prescription.creation_date)} —{' '}
        <strong>Valable jusqu'au :</strong> {formatDate(prescription.validation_date)}
      </p>
      <p>
        <strong>Code :</strong> <code>{prescription.code}</code>
      </p>
      <p>
        <strong>Statut :</strong> {statusLabel(prescription)}
      </p>
      <p style={{ whiteSpace: 'pre-wrap', marginTop: 16 }}>{prescription.content}</p>
      <button
        type="button"
        style={{ marginTop: 24 }}
        onClick={consume}
        disabled={consuming || prescription.consumed || isExpired(prescription)}
      >
        {consuming ? 'Consommation…' : "Consommer l'ordonnance"}
      </button>
      {consumeError && <p role="alert">{consumeError}</p>}
    </article>
  )
}

export default PrescriptionView
