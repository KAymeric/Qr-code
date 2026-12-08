import { useCallback, useEffect, useState } from 'react'

export const ATTENTE_PAR_DEFAUT = 60

export function useDecompte() {
  const [restant, setRestant] = useState(0)

  useEffect(() => {
    if (restant <= 0) {
      return
    }
    const minuteur = setTimeout(() => setRestant((secondes) => secondes - 1), 1000)
    return () => clearTimeout(minuteur)
  }, [restant])

  const lancer = useCallback((secondes: number = ATTENTE_PAR_DEFAUT) => {
    setRestant(Math.max(0, Math.ceil(secondes)))
  }, [])

  return { restant, lancer }
}
