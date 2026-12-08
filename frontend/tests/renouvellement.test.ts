import { describe, expect, it } from 'vitest'
import { etatDelivrance, libelleDelivrer, messageDelivrance } from '../src/comptoir/renouvellement'

const LE_9 = '2026-12-09'

describe('état de la délivrance', () => {
  it("n'ajoute rien pour une ordonnance simple", () => {
    const etat = etatDelivrance({ total: 1, effectuees: 0, prochaineDes: '2026-12-08' }, LE_9)
    expect(etat).toMatchObject({ suivi: false, possible: true, precision: '' })
    expect(libelleDelivrer(etat)).toBe('Délivrer')
  })

  it('annonce la deuxième délivrance quand la date est passée', () => {
    const etat = etatDelivrance({ total: 3, effectuees: 1, prochaineDes: '2026-12-04' }, LE_9)
    expect(etat).toMatchObject({
      suivi: true,
      rang: 2,
      total: 3,
      possible: true,
      precision: 'Possible depuis le 04/12/2026',
    })
    expect(libelleDelivrer(etat)).toBe('Délivrer (2/3)')
  })

  it('retire le bouton avant la date du renouvellement', () => {
    const etat = etatDelivrance({ total: 3, effectuees: 2, prochaineDes: '2027-01-04' }, LE_9)
    expect(etat).toMatchObject({ rang: 3, possible: false, precision: 'Pas avant le 04/01/2027' })
  })

  it('autorise le renouvellement le jour même de la date', () => {
    expect(
      etatDelivrance({ total: 3, effectuees: 2, prochaineDes: '2027-01-04' }, '2027-01-04')
        .possible,
    ).toBe(true)
  })

  it('ne fait pas dépendre la première délivrance de la date', () => {
    const etat = etatDelivrance({ total: 3, effectuees: 0, prochaineDes: '2027-01-04' }, LE_9)
    expect(etat).toMatchObject({ rang: 1, possible: true, precision: '' })
  })

  it('ne propose plus rien quand tout est délivré', () => {
    expect(
      etatDelivrance({ total: 3, effectuees: 3, prochaineDes: '2027-01-04' }, LE_9).possible,
    ).toBe(false)
  })
})

describe('message après la délivrance', () => {
  it('date une ordonnance simple', () => {
    const message = messageDelivrance({
      id: '6f1c2a9e-4b7d-4e2a-9c3f-1d8e5b7a2c40',
      statut: 'DELIVREE',
      numero: 1,
      restantes: 0,
      delivreeLe: '2026-12-09T10:42:00+01:00',
    })
    expect(message).toBe('Délivrée le 09/12/2026 à 10 h 42')
  })

  it('donne le rang, le reste et la prochaine date', () => {
    const message = messageDelivrance({
      id: '0b7e4d21-8c3a-4f6e-a1d5-7e9c2b4f6a18',
      statut: 'A_RENOUVELER',
      numero: 2,
      restantes: 1,
      delivreeLe: '2026-12-09T10:42:00+01:00',
      prochaineDes: '2027-01-04',
    })
    expect(message).toBe(
      'Délivrance 2 enregistrée le 09/12/2026 10:42. Reste 1 délivrance(s), la prochaine à partir du 04/01/2027.',
    )
  })

  it("lit l'heure de Paris quel que soit le décalage reçu", () => {
    const message = messageDelivrance({
      id: '6f1c2a9e-4b7d-4e2a-9c3f-1d8e5b7a2c40',
      statut: 'DELIVREE',
      numero: 1,
      restantes: 0,
      delivreeLe: '2026-12-09T23:30:00Z',
    })
    expect(message).toBe('Délivrée le 10/12/2026 à 0 h 30')
  })
})
