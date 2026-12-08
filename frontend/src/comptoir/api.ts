import { simulation, type Appel } from './simulation'
import type { Delivrance, Moi, Ordonnance } from './types'

export class Refus extends Error {
  readonly status: number
  readonly type: string
  readonly title: string
  readonly detail?: string
  readonly retryAfter?: number

  constructor(status: number, type: string, title: string, detail?: string, retryAfter?: number) {
    super(title)
    this.status = status
    this.type = type
    this.title = title
    this.detail = detail
    this.retryAfter = retryAfter
  }
}

const texte = (valeur: unknown): string | undefined =>
  typeof valeur === 'string' && valeur.trim() ? valeur : undefined

async function lireRefus(reponse: Response): Promise<Refus> {
  let probleme: Record<string, unknown> = {}
  try {
    probleme = await reponse.json()
  } catch {
    probleme = {}
  }
  const attente = Number(reponse.headers.get('Retry-After'))
  return new Refus(
    reponse.status,
    texte(probleme.type) ?? 'about:blank',
    texte(probleme.title) ?? `Le serveur a répondu ${reponse.status}.`,
    texte(probleme.detail),
    Number.isFinite(attente) && attente > 0 ? attente : undefined,
  )
}

async function appeler<T>(appel: Appel, chemin: string, corps?: unknown): Promise<T> {
  const entetes: Record<string, string> = {}
  if (corps !== undefined) {
    entetes['Content-Type'] = 'application/json'
  }
  if (import.meta.env.DEV && simulation[appel]) {
    entetes['Prefer'] = simulation[appel]
  }
  let reponse: Response
  try {
    reponse = await fetch(chemin, {
      method: corps === undefined ? 'GET' : 'POST',
      headers: entetes,
      body: corps === undefined ? undefined : JSON.stringify(corps),
    })
  } catch {
    throw new Refus(
      0,
      '/erreurs/reseau',
      'Le serveur ne répond pas. Vérifiez la connexion du poste.',
    )
  }
  if (!reponse.ok) {
    throw await lireRefus(reponse)
  }
  if (reponse.status === 202 || reponse.status === 204) {
    return undefined as T
  }
  return (await reponse.json()) as T
}

const ordonnance = (id: string): string => `/api/comptoir/ordonnances/${encodeURIComponent(id)}`

export const lireMoi = (): Promise<Moi> => appeler('moi', '/api/comptoir/moi')

export const rechercher = (code: string): Promise<Ordonnance> =>
  appeler('recherche', '/api/comptoir/recherche', { code })

export const delivrer = (id: string, code: string): Promise<Delivrance> =>
  appeler('action', `${ordonnance(id)}/delivrance`, { code })

export const demanderValidation = (id: string, code: string): Promise<void> =>
  appeler('action', `${ordonnance(id)}/demande-validation`, { code })
