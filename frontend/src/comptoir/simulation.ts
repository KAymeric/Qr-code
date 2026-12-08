export type Appel = 'moi' | 'recherche' | 'action'

export const simulation: Record<Appel, string> = { moi: '', recherche: '', action: '' }

export const scenarios: Record<Appel, { libelle: string; prefer: string }[]> = {
  moi: [
    { libelle: 'Pharmacien', prefer: '' },
    { libelle: 'Préparateur', prefer: 'example=preparateur' },
    { libelle: '401 session perdue', prefer: 'code=401' },
  ],
  recherche: [
    { libelle: 'Ordonnance simple', prefer: '' },
    { libelle: 'À renouveler, 2 sur 3 possible', prefer: 'example=renouvelable' },
    { libelle: 'À renouveler, 3 sur 3 trop tôt', prefer: 'example=renouvelableTropTot' },
    { libelle: '404 code inconnu', prefer: 'code=404' },
    { libelle: '409 déjà délivrée', prefer: 'code=409' },
    { libelle: '410 expirée', prefer: 'code=410, example=expiree' },
    { libelle: '410 annulée', prefer: 'code=410, example=annulee' },
    { libelle: "429 trop d'essais", prefer: 'code=429' },
    { libelle: '401 session perdue', prefer: 'code=401' },
  ],
  action: [
    { libelle: 'Acceptée', prefer: '' },
    { libelle: 'Délivrance 2 sur 3', prefer: 'example=renouvelable' },
    { libelle: '403 rôle refusé', prefer: 'code=403' },
    { libelle: '404 introuvable', prefer: 'code=404' },
    { libelle: '409 déjà délivrée', prefer: 'code=409, example=dejaDelivree' },
    { libelle: '409 trop tôt', prefer: 'code=409, example=tropTot' },
    { libelle: '410 expirée', prefer: 'code=410, example=expiree' },
    { libelle: '410 annulée', prefer: 'code=410, example=annulee' },
    { libelle: "429 trop d'essais", prefer: 'code=429' },
    { libelle: '401 session perdue', prefer: 'code=401' },
  ],
}
