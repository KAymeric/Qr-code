import { afterEach, describe, expect, it, vi } from 'vitest'
import { delivrer, demanderValidation, rechercher, Refus } from '../src/comptoir/api'

const ID = '6f1c2a9e-4b7d-4e2a-9c3f-1d8e5b7a2c40'
const CODE = 'K7QM3XWP9TDA'

function repondre(status: number, corps?: unknown, entetes: Record<string, string> = {}) {
  const reponse = new Response(corps === undefined ? null : JSON.stringify(corps), {
    status,
    headers: entetes,
  })
  const appel = vi.fn().mockResolvedValue(reponse)
  vi.stubGlobal('fetch', appel)
  return appel
}

afterEach(() => vi.unstubAllGlobals())

describe('appels du comptoir', () => {
  it('envoie le code seul, dans le corps, sur la même origine', async () => {
    const appel = repondre(200, { id: ID })
    await rechercher(CODE)
    const [adresse, options] = appel.mock.calls[0]
    expect(adresse).toBe('/api/comptoir/recherche')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ code: CODE })
    expect(Object.keys(options.headers)).toEqual(['Content-Type'])
  })

  it("redonne le code à la délivrance, l'identifiant restant dans l'adresse", async () => {
    const appel = repondre(200, { id: ID, statut: 'DELIVREE' })
    await delivrer(ID, CODE)
    expect(appel.mock.calls[0][0]).toBe(`/api/comptoir/ordonnances/${ID}/delivrance`)
    expect(JSON.parse(appel.mock.calls[0][1].body)).toEqual({ code: CODE })
  })

  it('accepte un 202 sans corps', async () => {
    repondre(202)
    await expect(demanderValidation(ID, CODE)).resolves.toBeUndefined()
  })

  it('transforme un problem+json en refus avec type, titre et détail', async () => {
    repondre(410, {
      type: '/erreurs/annulee',
      title: 'Le prescripteur a annulé cette ordonnance.',
      detail: 'Ne délivrez pas. Orientez le patient vers son médecin.',
      status: 410,
    })
    await expect(rechercher(CODE)).rejects.toMatchObject({
      status: 410,
      type: '/erreurs/annulee',
      title: 'Le prescripteur a annulé cette ordonnance.',
      detail: 'Ne délivrez pas. Orientez le patient vers son médecin.',
    })
  })

  it('lit Retry-After sur un 429', async () => {
    repondre(
      429,
      { type: '/erreurs/trop-d-essais', title: 'Trop de codes incorrects.', status: 429 },
      { 'Retry-After': '60' },
    )
    await expect(rechercher(CODE)).rejects.toMatchObject({ status: 429, retryAfter: 60 })
  })

  it('garde un titre quand le corps de erreur est illisible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 502 })))
    await expect(rechercher(CODE)).rejects.toMatchObject({
      status: 502,
      title: 'Le serveur a répondu 502.',
    })
  })

  it('signale un serveur injoignable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const refus = await rechercher(CODE).catch((erreur) => erreur)
    expect(refus).toBeInstanceOf(Refus)
    expect(refus.status).toBe(0)
  })
})
