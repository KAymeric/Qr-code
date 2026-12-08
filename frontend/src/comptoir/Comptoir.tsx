import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Refus, rechercher } from './api'
import { afficher, estComplet, nettoyer } from './code'
import { ouvrirOrdonnance } from './ordonnanceCourante'
import { useDecompte } from './useDecompte'

function Comptoir() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [scan, setScan] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  const { restant, lancer } = useDecompte()

  const bloque = !estComplet(code) || enCours || restant > 0

  function scanner(): void {
    setCode('')
    setMessage('')
    setScan(true)
    champ.current?.focus()
  }

  async function chercher(evenement: FormEvent<HTMLFormElement>): Promise<void> {
    evenement.preventDefault()
    if (bloque) {
      return
    }
    setEnCours(true)
    setMessage('')
    try {
      const ordonnance = await rechercher(code)
      ouvrirOrdonnance(ordonnance, code)
      await navigate('/comptoir/ordonnance')
    } catch (erreur) {
      const refus =
        erreur instanceof Refus ? erreur : new Refus(0, 'about:blank', 'La recherche a échoué.')
      if (refus.status === 401) {
        await navigate('/connexion', { replace: true })
        return
      }
      setMessage(refus.detail ? `${refus.title} ${refus.detail}` : refus.title)
      if (refus.status === 429) {
        lancer(refus.retryAfter)
      }
    } finally {
      setEnCours(false)
    }
  }

  return (
    <section className="carte etroite">
      <h1>Retrouver une ordonnance</h1>
      <form className="recherche" noValidate onSubmit={chercher}>
        <label htmlFor="code">Code de l'ordonnance</label>
        <div className="ligne-code">
          <input
            id="code"
            ref={champ}
            className="champ-code"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={14}
            placeholder="ex. K7QM 3XWP 9TDA"
            aria-describedby="aide-code message-code"
            value={afficher(code)}
            onChange={(evenement) => setCode(nettoyer(evenement.target.value))}
          />
          <button className="bouton principal" type="submit" disabled={bloque}>
            {restant > 0 ? `Rechercher (${restant} s)` : 'Rechercher'}
          </button>
        </div>
        <p id="message-code" className="message" role="alert">
          {message}
          {restant > 0 && <span className="attente">Nouvel essai possible dans {restant} s.</span>}
        </p>
        <button className="bouton" type="button" onClick={scanner}>
          Scanner le QR code
        </button>
        <p id="aide-code" className="discret">
          {scan
            ? 'Présentez le QR code devant la douchette : elle saisit le code et lance la recherche.'
            : "Douze caractères, comme sur l'écran du patient. Sans 0, O, 1 ni I."}
        </p>
      </form>
    </section>
  )
}

export default Comptoir
