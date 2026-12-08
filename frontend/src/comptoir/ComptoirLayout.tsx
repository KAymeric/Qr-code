import { lazy, Suspense, useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { Refus } from './api'
import { useMagasin } from './magasin'
import { chargerMoi, moi } from './session'
import './comptoir.css'

const SimulationPrism = import.meta.env.DEV ? lazy(() => import('./SimulationPrism')) : null

const LIBELLES = { PHARMACIEN: 'pharmacien', PREPARATEUR: 'préparateur' } as const

function ComptoirLayout() {
  const connecte = useMagasin(moi)
  const navigate = useNavigate()

  useEffect(() => {
    chargerMoi().catch((refus: unknown) => {
      if (refus instanceof Refus && refus.status === 401) {
        void navigate('/connexion', { replace: true })
      }
    })
  }, [navigate])

  return (
    <div className="comptoir">
      <header className="bandeau-haut">
        <strong>PharmaRelais</strong>
        {connecte && <span className="discret">{connecte.pharmacie}</span>}
        {connecte && (
          <span className="connecte">
            {connecte.nom} · {LIBELLES[connecte.role]}
          </span>
        )}
      </header>
      <main className="page">
        <Outlet />
      </main>
      {SimulationPrism && (
        <Suspense fallback={null}>
          <SimulationPrism />
        </Suspense>
      )}
    </div>
  )
}

export default ComptoirLayout
