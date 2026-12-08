import { useSyncExternalStore } from 'react'

export interface Magasin<T> {
  lire: () => T
  ecrire: (valeur: T) => void
  abonner: (ecouteur: () => void) => () => void
}

export function creerMagasin<T>(initiale: T): Magasin<T> {
  let valeur = initiale
  const ecouteurs = new Set<() => void>()
  return {
    lire: () => valeur,
    ecrire: (suivante) => {
      valeur = suivante
      ecouteurs.forEach((ecouteur) => ecouteur())
    },
    abonner: (ecouteur) => {
      ecouteurs.add(ecouteur)
      return () => ecouteurs.delete(ecouteur)
    },
  }
}

export const useMagasin = <T>(magasin: Magasin<T>): T =>
  useSyncExternalStore(magasin.abonner, magasin.lire)
