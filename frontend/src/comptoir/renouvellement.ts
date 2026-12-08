import { decouperHorodatage, formaterDate } from './dates'
import type { Delivrance, Renouvellement } from './types'

export interface EtatDelivrance {
  suivi: boolean
  rang: number
  total: number
  possible: boolean
  precision: string
}

export function etatDelivrance(renouvellement: Renouvellement, aujourdHui: string): EtatDelivrance {
  const { total, effectuees, prochaineDes } = renouvellement
  const rang = Math.min(effectuees + 1, total)
  if (total <= 1) {
    return { suivi: false, rang, total, possible: effectuees === 0, precision: '' }
  }
  if (effectuees >= total) {
    return {
      suivi: true,
      rang,
      total,
      possible: false,
      precision: 'Toutes les délivrances ont été faites',
    }
  }
  if (effectuees === 0) {
    return { suivi: true, rang, total, possible: true, precision: '' }
  }
  if (aujourdHui < prochaineDes) {
    return {
      suivi: true,
      rang,
      total,
      possible: false,
      precision: `Pas avant le ${formaterDate(prochaineDes)}`,
    }
  }
  return {
    suivi: true,
    rang,
    total,
    possible: true,
    precision: `Possible depuis le ${formaterDate(prochaineDes)}`,
  }
}

export function libelleDelivrer(etat: EtatDelivrance): string {
  return etat.suivi ? `Délivrer (${etat.rang}/${etat.total})` : 'Délivrer'
}

export function messageDelivrance(delivrance: Delivrance): string {
  const { date, heure, minute } = decouperHorodatage(delivrance.delivreeLe)
  if (delivrance.numero === 1 && delivrance.restantes === 0) {
    return `Délivrée le ${date} à ${Number(heure)} h ${minute}`
  }
  const enregistree = `Délivrance ${delivrance.numero} enregistrée le ${date} ${heure}:${minute}.`
  if (delivrance.restantes === 0) {
    return `${enregistree} Ordonnance entièrement délivrée.`
  }
  const suite = delivrance.prochaineDes
    ? `, la prochaine à partir du ${formaterDate(delivrance.prochaineDes)}`
    : ''
  return `${enregistree} Reste ${delivrance.restantes} délivrance(s)${suite}.`
}
