const HORS_ALPHABET = /[^A-HJ-NP-Z2-9]/g
export const LONGUEUR_CODE = 12

export const nettoyer = (saisie: string): string =>
  saisie.toUpperCase().replace(HORS_ALPHABET, '').slice(0, LONGUEUR_CODE)

export const afficher = (code: string): string => code.match(/.{1,4}/g)?.join(' ') ?? ''

export const estComplet = (code: string): boolean => code.length === LONGUEUR_CODE
