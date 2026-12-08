import { lireMoi } from './api'
import { creerMagasin } from './magasin'
import type { Moi } from './types'

export const moi = creerMagasin<Moi | null>(null)

export async function chargerMoi(): Promise<Moi> {
  try {
    const connecte = await lireMoi()
    moi.ecrire(connecte)
    return connecte
  } catch (refus) {
    moi.ecrire(null)
    throw refus
  }
}
