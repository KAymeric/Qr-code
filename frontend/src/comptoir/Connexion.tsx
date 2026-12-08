import { useEffect } from 'react'
import { Link } from 'react-router'
import { fermerOrdonnance } from './ordonnanceCourante'

function Connexion() {
  useEffect(fermerOrdonnance, [])

  return (
    <section className="carte etroite">
      <h1>Reconnectez-vous</h1>
      <p>Votre session sur ce poste est terminée. Identifiez-vous pour reprendre au comptoir.</p>
      <Link className="bouton principal" to="/comptoir">
        Revenir au comptoir
      </Link>
    </section>
  )
}

export default Connexion
