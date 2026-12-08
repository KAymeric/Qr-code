import { describe, expect, it } from 'vitest'
import { afficher, estComplet, nettoyer } from '../src/comptoir/code'

describe('saisie du code', () => {
  it.each([
    ['k7qm3xwp9tda', 'K7QM 3XWP 9TDA', 'K7QM3XWP9TDA'],
    ['K7QM-3XWP 9TDA', 'K7QM 3XWP 9TDA', 'K7QM3XWP9TDA'],
    ['K7QM3XWP9TDAZZZ', 'K7QM 3XWP 9TDA', 'K7QM3XWP9TDA'],
  ])('%s est affiché %s et envoyé %s', (saisie, affiche, envoye) => {
    const code = nettoyer(saisie)
    expect(afficher(code)).toBe(affiche)
    expect(code).toBe(envoye)
    expect(estComplet(code)).toBe(true)
  })

  it('écarte les caractères ambigus 0, O, 1 et I', () => {
    expect(nettoyer('0O1Ia2')).toBe('A2')
  })

  it('refuse le code à quatre chiffres des maquettes', () => {
    const code = nettoyer('4821')
    expect(afficher(code)).toBe('482')
    expect(estComplet(code)).toBe(false)
  })

  it('affiche une chaîne vide pour un champ vide', () => {
    expect(afficher('')).toBe('')
  })
})
