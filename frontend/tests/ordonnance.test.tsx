import { cleanup, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fermerOrdonnance, ouvrirOrdonnance } from '../src/comptoir/ordonnanceCourante'
import type { Moi, Ordonnance } from '../src/comptoir/types'
import { moi as session } from '../src/comptoir/session'
import {
  CODE,
  json,
  ORDONNANCE,
  ouvrir,
  patienter,
  PHARMACIEN,
  PREPARATEUR,
  probleme,
  simulerBack,
} from './outils'

const A_RENOUVELER: Ordonnance = {
  ...ORDONNANCE,
  renouvellement: { total: 3, effectuees: 1, prochaineDes: '2026-12-04' },
}
const TROP_TOT: Ordonnance = {
  ...ORDONNANCE,
  renouvellement: { total: 3, effectuees: 2, prochaineDes: '2027-01-04' },
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-09T09:00:00+01:00'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  fermerOrdonnance()
  session.ecrire(null)
})

async function ecran4(
  qui: Moi,
  action: Record<string, () => Response> = {},
  ordonnance: Ordonnance = ORDONNANCE,
) {
  const appel = simulerBack({ '/moi': () => json(200, qui), ...action })
  ouvrirOrdonnance(ordonnance, CODE)
  const page = await ouvrir('/comptoir/ordonnance')
  const action4 = () => page.trouver<HTMLButtonElement>('button.principal')
  const cliquer = async () => {
    fireEvent.click(action4()!)
    await patienter()
  }
  return { page, appel, action4, cliquer }
}

describe('écran 4, ordonnance en pharmacie', () => {
  it("n'affiche que la réponse : ni téléphone, ni motif, ni identifiant", async () => {
    const bavarde = {
      ...ORDONNANCE,
      patient: { ...ORDONNANCE.patient, telephone: '06 00 00 00 00' },
      motif: 'Douleurs thoraciques',
    }
    const { page } = await ecran4(PHARMACIEN, {}, bavarde as Ordonnance)
    const texte = page.texte()
    expect(texte).toContain('Camille Leroy')
    expect(texte).toContain('Né(e) le 14/03/1991')
    expect(texte).toContain('Dr Julien Roche, cardiologue')
    expect(texte).toContain('RPPS 10000000000')
    expect(texte).toContain("Émise le 08/12/2026 · valable jusqu'au 08/03/2027")
    expect(texte).toContain('Bisoprolol 2,5 mg')
    expect(texte).not.toContain('06 00')
    expect(texte).not.toContain('Douleurs')
    expect(texte).not.toContain(ORDONNANCE.id)
    expect(texte).not.toContain(CODE)
  })

  it('propose « Délivrer » au pharmacien et date la délivrance', async () => {
    const { page, appel, action4, cliquer } = await ecran4(PHARMACIEN, {
      '/delivrance': () =>
        json(200, {
          id: ORDONNANCE.id,
          statut: 'DELIVREE',
          numero: 1,
          restantes: 0,
          delivreeLe: '2026-12-09T10:42:00+01:00',
        }),
    })
    expect(action4()!.textContent).toBe('Délivrer')
    await cliquer()
    const [adresse, options] = appel.mock.calls.at(-1)!
    expect(adresse).toBe(`/api/comptoir/ordonnances/${ORDONNANCE.id}/delivrance`)
    expect(JSON.parse(options.body)).toEqual({ code: CODE })
    expect(page.trouver('[role=alert]')!.textContent).toBe('Délivrée le 09/12/2026 à 10 h 42')
    expect(action4()).toBeNull()
  })

  it('propose « Demander la validation » au préparateur', async () => {
    const { page, appel, action4, cliquer } = await ecran4(PREPARATEUR, {
      '/demande-validation': () => json(202),
    })
    expect(action4()!.textContent).toBe('Demander la validation')
    await cliquer()
    expect(appel.mock.calls.at(-1)![0]).toBe(
      `/api/comptoir/ordonnances/${ORDONNANCE.id}/demande-validation`,
    )
    expect(page.trouver('[role=alert]')!.textContent).toBe('Demande envoyée au pharmacien')
    expect(action4()).toBeNull()
  })

  it('affiche le 403 même quand le bouton aurait dû être caché', async () => {
    const { page, cliquer } = await ecran4(PHARMACIEN, {
      '/delivrance': () =>
        probleme(403, '/erreurs/role', 'Seul un pharmacien peut valider la délivrance.'),
    })
    await cliquer()
    expect(page.trouver('[role=alert]')!.textContent).toBe(
      'Seul un pharmacien peut valider la délivrance.',
    )
  })

  it('retire le bouton sur un 409', async () => {
    const { page, action4, cliquer } = await ecran4(PHARMACIEN, {
      '/delivrance': () =>
        probleme(409, '/erreurs/deja-delivree', 'Cette ordonnance a déjà été délivrée.'),
    })
    await cliquer()
    expect(page.trouver('[role=alert]')!.textContent).toBe('Cette ordonnance a déjà été délivrée.')
    expect(action4()).toBeNull()
  })

  it('marque « Annulée » sur un 410 annulee, en lisant le type et non le texte', async () => {
    const { page, action4, cliquer } = await ecran4(PHARMACIEN, {
      '/delivrance': () =>
        probleme(410, '/erreurs/annulee', 'Texte libre du back.', 'Détail libre du back.'),
    })
    await cliquer()
    expect(page.trouver('.badge')!.textContent).toBe('Annulée')
    expect(page.trouver('[role=alert]')!.textContent).toContain('Texte libre du back.')
    expect(page.trouver('[role=alert]')!.textContent).toContain('Détail libre du back.')
    expect(action4()).toBeNull()
  })

  it('marque « Bloquée » sur un 410 expiree', async () => {
    const { page, action4, cliquer } = await ecran4(PREPARATEUR, {
      '/demande-validation': () =>
        probleme(410, '/erreurs/expiree', "Cette ordonnance n'est plus valable."),
    })
    await cliquer()
    expect(page.trouver('.badge')!.textContent).toBe('Bloquée')
    expect(action4()).toBeNull()
  })

  it('affiche « Délivrance 2 sur 3 » et le bouton « Délivrer (2/3) »', async () => {
    const { page, action4, cliquer } = await ecran4(
      PHARMACIEN,
      {
        '/delivrance': () =>
          json(200, {
            id: ORDONNANCE.id,
            statut: 'A_RENOUVELER',
            numero: 2,
            restantes: 1,
            delivreeLe: '2026-12-09T10:42:00+01:00',
            prochaineDes: '2027-01-04',
          }),
      },
      A_RENOUVELER,
    )
    expect(page.trouver('.renouvellement')!.textContent).toContain(
      'Délivrance 2 sur 3 · Possible depuis le 04/12/2026',
    )
    expect(page.trouver('progress')!.getAttribute('value')).toBe('33')
    expect(action4()!.textContent).toBe('Délivrer (2/3)')
    await cliquer()
    expect(page.trouver('[role=alert]')!.textContent).toBe(
      'Délivrance 2 enregistrée le 09/12/2026 10:42. Reste 1 délivrance(s), la prochaine à partir du 04/01/2027.',
    )
  })

  it('retire le bouton et explique pourquoi avant la date du renouvellement', async () => {
    const { page, action4 } = await ecran4(PHARMACIEN, {}, TROP_TOT)
    expect([...page.trouver('.renouvellement')!.classList]).toContain('attente')
    expect(page.trouver('.renouvellement')!.textContent).toContain('Pas avant le 04/01/2027')
    expect(action4()).toBeNull()
  })

  it('affiche titre et détail du 409 trop-tot renvoyé par le back', async () => {
    const { page, action4, cliquer } = await ecran4(
      PHARMACIEN,
      {
        '/delivrance': () =>
          probleme(
            409,
            '/erreurs/trop-tot',
            "Le prochain renouvellement n'est pas encore possible.",
            'Possible à partir du 04/01/2027.',
          ),
      },
      A_RENOUVELER,
    )
    await cliquer()
    expect(page.trouver('[role=alert]')!.textContent).toContain(
      "Le prochain renouvellement n'est pas encore possible.",
    )
    expect(page.trouver('[role=alert]')!.textContent).toContain('Possible à partir du 04/01/2027.')
    expect(action4()).toBeNull()
  })

  it("vide la mémoire au retour vers l'écran 3", async () => {
    const { page } = await ecran4(PHARMACIEN)
    fireEvent.click(
      [...page.page.container.querySelectorAll('button')].find(
        (bouton) => bouton.textContent === 'Retour',
      )!,
    )
    await patienter()
    expect(page.adresseCourante()).toBe('/comptoir')
    await page.router.navigate('/comptoir/ordonnance')
    await patienter()
    expect(page.adresseCourante()).toBe('/comptoir')
  })
})
