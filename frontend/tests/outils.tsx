import { act, fireEvent, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import type { Moi, Ordonnance } from '../src/comptoir/types'
import { routes } from '../src/routes'

export const CODE = 'K7QM3XWP9TDA'

export const PHARMACIEN: Moi = {
  nom: 'Nadia Benali',
  role: 'PHARMACIEN',
  pharmacie: 'Pharmacie Bellevue',
}
export const PREPARATEUR: Moi = {
  nom: 'Léo Garcia',
  role: 'PREPARATEUR',
  pharmacie: 'Pharmacie Bellevue',
}

export const ORDONNANCE: Ordonnance = {
  id: '6f1c2a9e-4b7d-4e2a-9c3f-1d8e5b7a2c40',
  patient: { nom: 'Leroy', prenom: 'Camille', dateNaissance: '1991-03-14' },
  prescripteur: { nom: 'Dr Julien Roche', specialite: 'cardiologue', rpps: '10000000000' },
  emiseLe: '2026-12-08',
  valableJusquAu: '2027-03-08',
  lignes: [
    { medicament: 'Bisoprolol 2,5 mg', posologie: '1 comprimé le matin', duree: '30 jours' },
  ],
  renouvellement: { total: 1, effectuees: 0, prochaineDes: '2026-12-08' },
}

export const json = (status: number, corps?: unknown, entetes: Record<string, string> = {}) =>
  new Response(corps === undefined ? null : JSON.stringify(corps), { status, headers: entetes })

export const probleme = (
  status: number,
  type: string,
  title: string,
  detail?: string,
  entetes?: Record<string, string>,
) => json(status, { type, title, ...(detail ? { detail } : {}), status }, entetes)

export function simulerBack(routesSimulees: Record<string, () => Response>) {
  const appel = vi.fn(
    async (
      adresse: string,
      _options: { method: string; body: string; headers: Record<string, string> },
    ) => {
      const cle = Object.keys(routesSimulees).find((fin) => adresse.endsWith(fin))
      if (!cle) {
        return json(404, { title: 'Route not resolved, no path matched', status: 404 })
      }
      return routesSimulees[cle]()
    },
  )
  vi.stubGlobal('fetch', appel)
  return appel
}

export async function patienter(): Promise<void> {
  await act(async () => {
    for (let tour = 0; tour < 50; tour++) {
      await Promise.resolve()
    }
  })
}

export async function ouvrir(adresse: string) {
  const router = createMemoryRouter(routes, { initialEntries: [adresse] })
  const page = render(<RouterProvider router={router} />)
  await patienter()
  const texte = () => page.container.textContent ?? ''
  const trouver = <E extends Element = HTMLElement>(selecteur: string) =>
    page.container.querySelector<E>(selecteur)
  const adresseCourante = () => router.state.location.pathname
  return { page, router, texte, trouver, adresseCourante }
}

export type Ecran = Awaited<ReturnType<typeof ouvrir>>

export async function chercher(ecran: Ecran, saisie: string = CODE) {
  fireEvent.change(ecran.trouver<HTMLInputElement>('#code')!, { target: { value: saisie } })
  fireEvent.submit(ecran.trouver('form')!)
  await patienter()
}
