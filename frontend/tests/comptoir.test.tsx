import { act, cleanup, fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fermerOrdonnance, ordonnanceCourante } from '../src/comptoir/ordonnanceCourante'
import { moi as session } from '../src/comptoir/session'
import {
  chercher,
  CODE,
  json,
  ORDONNANCE,
  ouvrir,
  patienter,
  PHARMACIEN,
  probleme,
  simulerBack,
} from './outils'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  fermerOrdonnance()
  session.ecrire(null)
})

const moi = () => json(200, PHARMACIEN)

describe('écran 3, le comptoir', () => {
  it("n'affiche aucune liste et n'appelle aucune route de liste", async () => {
    const appel = simulerBack({ '/moi': moi })
    const ecran = await ouvrir('/comptoir')
    expect(ecran.texte()).not.toContain('En attente')
    expect(ecran.texte()).toContain('Scanner le QR code')
    expect(ecran.texte()).toContain('Nadia Benali · pharmacien')
    expect(appel.mock.calls.map(([adresse]) => adresse)).toEqual(['/api/comptoir/moi'])
  })

  it('met en majuscules, groupe par quatre et grise le bouton tant que le code est incomplet', async () => {
    simulerBack({ '/moi': moi })
    const ecran = await ouvrir('/comptoir')
    const champ = ecran.trouver<HTMLInputElement>('#code')!
    const bouton = ecran.trouver<HTMLButtonElement>('button[type=submit]')!
    fireEvent.change(champ, { target: { value: '4821' } })
    expect(bouton.disabled).toBe(true)
    fireEvent.change(champ, { target: { value: 'k7qm-3xwp 9tda' } })
    expect(champ.value).toBe('K7QM 3XWP 9TDA')
    expect(bouton.disabled).toBe(false)
  })

  it("ouvre l'écran 4 sans identifiant dans l'adresse et garde l'ordonnance en mémoire", async () => {
    const appel = simulerBack({ '/moi': moi, '/recherche': () => json(200, ORDONNANCE) })
    const ecran = await ouvrir('/comptoir')
    await chercher(ecran, 'k7qm 3xwp 9tda')
    expect(JSON.parse(appel.mock.calls[1][1].body)).toEqual({ code: CODE })
    expect(ecran.adresseCourante()).toBe('/comptoir/ordonnance')
    expect(ordonnanceCourante.lire()?.ordonnance.id).toBe(ORDONNANCE.id)
    expect(ecran.texte()).toContain('Camille Leroy')
  })

  it.each([
    [404, '/erreurs/introuvable', 'Aucune ordonnance ne correspond à ce code.'],
    [409, '/erreurs/deja-delivree', 'Cette ordonnance a déjà été délivrée.'],
    [410, '/erreurs/expiree', "Cette ordonnance n'est plus valable."],
  ])('affiche le titre reçu sur un %i et laisse le bouton actif', async (status, type, title) => {
    simulerBack({ '/moi': moi, '/recherche': () => probleme(status, type, title) })
    const ecran = await ouvrir('/comptoir')
    await chercher(ecran)
    expect(ecran.trouver('[role=alert]')!.textContent).toBe(title)
    expect(ecran.trouver<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false)
    expect(ecran.adresseCourante()).toBe('/comptoir')
  })

  it('bloque le bouton pendant Retry-After secondes sur un 429', async () => {
    simulerBack({
      '/moi': moi,
      '/recherche': () =>
        probleme(
          429,
          '/erreurs/trop-d-essais',
          'Trop de codes incorrects. Réessayez dans une minute.',
          undefined,
          { 'Retry-After': '60' },
        ),
    })
    const ecran = await ouvrir('/comptoir')
    vi.useFakeTimers()
    await chercher(ecran)
    const bouton = ecran.trouver<HTMLButtonElement>('button[type=submit]')!
    expect(ecran.trouver('[role=alert]')!.textContent).toContain(
      'Trop de codes incorrects. Réessayez dans une minute.',
    )
    expect(bouton.disabled).toBe(true)
    expect(bouton.textContent).toBe('Rechercher (60 s)')
    for (let seconde = 0; seconde < 2; seconde++) {
      await act(() => vi.advanceTimersByTimeAsync(1000))
    }
    expect(bouton.textContent).toBe('Rechercher (58 s)')
    for (let seconde = 0; seconde < 58; seconde++) {
      await act(() => vi.advanceTimersByTimeAsync(1000))
    }
    expect(bouton.disabled).toBe(false)
    expect(bouton.textContent).toBe('Rechercher')
  })

  it("renvoie à l'écran de connexion sur un 401", async () => {
    simulerBack({
      '/moi': moi,
      '/recherche': () => probleme(401, '/erreurs/session', 'Reconnectez-vous'),
    })
    const ecran = await ouvrir('/comptoir')
    await chercher(ecran)
    await patienter()
    expect(ecran.adresseCourante()).toBe('/connexion')
  })

  it("revient à l'écran 3 quand la mémoire est vide", async () => {
    simulerBack({ '/moi': moi })
    const ecran = await ouvrir('/comptoir/ordonnance')
    expect(ecran.adresseCourante()).toBe('/comptoir')
  })

  it.each([
    '/ordonnances/3187',
    '/ordonnance/6f1c2a9e-4b7d-4e2a-9c3f-1d8e5b7a2c40',
    '/comptoir/ordonnances/3187',
  ])("n'a plus de route %s", async (adresse) => {
    simulerBack({ '/moi': moi })
    const ecran = await ouvrir(adresse)
    expect(ecran.adresseCourante()).toBe('/comptoir')
  })
})
