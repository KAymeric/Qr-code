import { useEffect, useState } from 'react'
import type { Prescription } from '../types'

// Charge la liste des ordonnances non consommées (GET /api/prescriptions).
export function usePrescriptions() {
  const [prescriptions, setPrescriptions] = useState<Prescription[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/prescriptions')
      .then((res) => {
        if (!res.ok) throw new Error(`Erreur ${res.status}`)
        return res.json()
      })
      .then(setPrescriptions)
      .catch((e: Error) => setError(e.message))
  }, [])

  return { prescriptions, error }
}
