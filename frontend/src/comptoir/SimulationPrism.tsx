import { useState } from 'react'
import { scenarios, simulation, type Appel } from './simulation'

const APPELS: { cle: Appel; libelle: string }[] = [
  { cle: 'moi', libelle: 'Qui est connecté' },
  { cle: 'recherche', libelle: 'Recherche' },
  { cle: 'action', libelle: 'Délivrance ou validation' },
]

function SimulationPrism() {
  const [choix, setChoix] = useState({ ...simulation })

  function choisir(cle: Appel, prefer: string): void {
    simulation[cle] = prefer
    setChoix({ ...simulation })
  }

  return (
    <aside className="simulation" aria-label="Simulation Prism, développement seulement">
      <strong>Prism · en-tête Prefer</strong>
      {APPELS.map((appel) => (
        <label key={appel.cle}>
          {appel.libelle}
          <select
            value={choix[appel.cle]}
            onChange={(evenement) => choisir(appel.cle, evenement.target.value)}
          >
            {scenarios[appel.cle].map((scenario) => (
              <option key={scenario.prefer} value={scenario.prefer}>
                {scenario.libelle}
              </option>
            ))}
          </select>
        </label>
      ))}
    </aside>
  )
}

export default SimulationPrism
