import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { delivrer, demanderValidation, Refus } from './api'
import { formaterDate, jourCourant } from './dates'
import { useMagasin } from './magasin'
import { fermerOrdonnance, ordonnanceCourante, type OrdonnanceTrouvee } from './ordonnanceCourante'
import { etatDelivrance, libelleDelivrer, messageDelivrance } from './renouvellement'
import { chargerMoi, moi } from './session'
import { useDecompte } from './useDecompte'

type Ton = 'succes' | 'info' | 'alerte' | 'erreur'

interface Bandeau {
  ton: Ton
  titre: string
  detail?: string
}

function OrdonnanceComptoir() {
  const [trouvee] = useState(ordonnanceCourante.lire)
  return trouvee ? <Ordonnance trouvee={trouvee} /> : <Navigate to="/comptoir" replace />
}

function Ordonnance({ trouvee }: { trouvee: OrdonnanceTrouvee }) {
  const { ordonnance, code } = trouvee
  const navigate = useNavigate()
  const connecte = useMagasin(moi)
  const [etat] = useState(() => etatDelivrance(ordonnance.renouvellement, jourCourant()))
  const [badge, setBadge] = useState(etat.possible ? 'À délivrer' : 'En attente')
  const [bandeau, setBandeau] = useState<Bandeau | null>(null)
  const [actionRetiree, setActionRetiree] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const { restant, lancer } = useDecompte()

  const actionVisible = connecte !== null && etat.possible && !actionRetiree
  const libelle = connecte?.role === 'PHARMACIEN' ? libelleDelivrer(etat) : 'Demander la validation'
  const titreRenouvellement = [`Délivrance ${etat.rang} sur ${etat.total}`, etat.precision]
    .filter(Boolean)
    .join(' · ')
  const avancement = Math.round((ordonnance.renouvellement.effectuees / etat.total) * 100)

  async function refuser(erreur: unknown): Promise<void> {
    const refus =
      erreur instanceof Refus ? erreur : new Refus(0, 'about:blank', "L'opération a échoué.")
    if (refus.status === 401) {
      await navigate('/connexion', { replace: true })
      return
    }
    const tropTot = refus.type === '/erreurs/trop-tot'
    setBandeau({ ton: tropTot ? 'alerte' : 'erreur', titre: refus.title, detail: refus.detail })
    if (refus.status === 409) {
      setActionRetiree(true)
      setBadge(tropTot ? 'En attente' : 'Déjà délivrée')
    }
    if (refus.status === 410) {
      setActionRetiree(true)
      setBadge(refus.type === '/erreurs/annulee' ? 'Annulée' : 'Bloquée')
    }
    if (refus.status === 429) {
      lancer(refus.retryAfter)
    }
    if (refus.status === 403) {
      await chargerMoi().catch(() => undefined)
    }
  }

  async function agir(): Promise<void> {
    if (!connecte || enCours || restant > 0) {
      return
    }
    setEnCours(true)
    setBandeau(null)
    try {
      if (connecte.role === 'PHARMACIEN') {
        const delivrance = await delivrer(ordonnance.id, code)
        setBandeau({ ton: 'succes', titre: messageDelivrance(delivrance) })
        setBadge(delivrance.statut === 'DELIVREE' ? 'Délivrée' : 'À renouveler')
      } else {
        await demanderValidation(ordonnance.id, code)
        setBandeau({ ton: 'info', titre: 'Demande envoyée au pharmacien' })
        setBadge('Validation demandée')
      }
      setActionRetiree(true)
    } catch (erreur) {
      await refuser(erreur)
    } finally {
      setEnCours(false)
    }
  }

  useEffect(() => {
    chargerMoi().catch((erreur: unknown) => {
      if (erreur instanceof Refus && erreur.status === 401) {
        void navigate('/connexion', { replace: true })
      }
    })
  }, [navigate])

  async function retour(): Promise<void> {
    fermerOrdonnance()
    await navigate('/comptoir')
  }

  return (
    <section className="carte">
      <div className="titre-ordonnance">
        <h1>Ordonnance</h1>
        <span className={actionRetiree && bandeau?.ton === 'erreur' ? 'badge bloque' : 'badge'}>
          {badge}
        </span>
      </div>

      <div className="blocs">
        <div className="bloc">
          <h2>Patient</h2>
          <p className="fort">
            {ordonnance.patient.prenom} {ordonnance.patient.nom}
          </p>
          <p>Né(e) le {formaterDate(ordonnance.patient.dateNaissance)}</p>
        </div>
        <div className="bloc">
          <h2>Prescripteur</h2>
          <p className="fort">
            {ordonnance.prescripteur.nom}, {ordonnance.prescripteur.specialite}
          </p>
          <p>RPPS {ordonnance.prescripteur.rpps}</p>
          <p>
            Émise le {formaterDate(ordonnance.emiseLe)} · valable jusqu'au{' '}
            {formaterDate(ordonnance.valableJusquAu)}
          </p>
        </div>
      </div>

      <table className="lignes">
        <thead>
          <tr>
            <th scope="col">Médicament</th>
            <th scope="col">Posologie</th>
            <th scope="col">Durée</th>
          </tr>
        </thead>
        <tbody>
          {ordonnance.lignes.map((ligne, rang) => (
            <tr key={rang}>
              <td>{ligne.medicament}</td>
              <td>{ligne.posologie}</td>
              <td>{ligne.duree}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {etat.suivi && (
        <div className={etat.possible ? 'renouvellement' : 'renouvellement attente'}>
          <p className="fort">{titreRenouvellement}</p>
          <progress value={avancement} max={100}>
            {avancement} %
          </progress>
        </div>
      )}

      {bandeau && (
        <div className={`bandeau ${bandeau.ton}`} role="alert">
          <p className="fort">{bandeau.titre}</p>
          {bandeau.detail && <p>{bandeau.detail}</p>}
        </div>
      )}

      <div className="actions">
        <button className="bouton" type="button" onClick={retour}>
          Retour
        </button>
        {actionVisible && (
          <button
            className="bouton principal"
            type="button"
            disabled={enCours || restant > 0}
            onClick={agir}
          >
            {restant > 0 ? `${libelle} (${restant} s)` : libelle}
          </button>
        )}
      </div>
    </section>
  )
}

export default OrdonnanceComptoir
