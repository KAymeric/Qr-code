export type Role = 'PHARMACIEN' | 'PREPARATEUR'

export interface Moi {
  nom: string
  role: Role
  pharmacie: string
}

export interface Renouvellement {
  total: number
  effectuees: number
  prochaineDes: string
}

export interface Ligne {
  medicament: string
  posologie: string
  duree: string
}

export interface Ordonnance {
  id: string
  patient: { nom: string; prenom: string; dateNaissance: string }
  prescripteur: { nom: string; specialite: string; rpps: string }
  emiseLe: string
  valableJusquAu: string
  lignes: Ligne[]
  renouvellement: Renouvellement
}

export interface Delivrance {
  id: string
  statut: 'DELIVREE' | 'A_RENOUVELER'
  numero: number
  restantes: number
  delivreeLe: string
  prochaineDes?: string
}
