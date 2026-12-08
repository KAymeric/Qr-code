import { creerMagasin } from './magasin'
import type { Ordonnance } from './types'

export interface OrdonnanceTrouvee {
  ordonnance: Ordonnance
  code: string
}

export const ordonnanceCourante = creerMagasin<OrdonnanceTrouvee | null>(null)

export function ouvrirOrdonnance(ordonnance: Ordonnance, code: string): void {
  ordonnanceCourante.ecrire({ ordonnance, code })
}

export function fermerOrdonnance(): void {
  ordonnanceCourante.ecrire(null)
}
