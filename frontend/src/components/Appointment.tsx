import { useState, type FormEvent } from 'react'
import { formatDate, type Prescription } from '../types'

const emptyForm = { patient: '', doctor: '', content: '' }

function Appointment() {
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [created, setCreated] = useState<Prescription | null>(null)

  const update =
    (field: keyof typeof emptyForm) =>
    (e: { target: { value: string } }) =>
      setForm((f) => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    setErrors([])
    setCreated(null)
    try {
      const res = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrors(data.errors ?? [data.error ?? `Erreur ${res.status}`])
        return
      }
      setCreated(data)
      setForm(emptyForm)
    } catch (err) {
      setErrors([`Backend injoignable : ${(err as Error).message}`])
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section>
      <h2>Nouvelle ordonnance</h2>
      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '32rem' }}
      >
        <label style={{ display: 'flex', flexDirection: 'column' }}>
          Patient
          <input value={form.patient} onChange={update('patient')} maxLength={255} required />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column' }}>
          Docteur
          <input value={form.doctor} onChange={update('doctor')} maxLength={255} required />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column' }}>
          Ordonnance
          <textarea value={form.content} onChange={update('content')} rows={8} required />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Création…' : "Créer l'ordonnance"}
        </button>
      </form>

      {errors.length > 0 && (
        <ul role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      {created && (
        <p role="status">
          Ordonnance créée pour {created.patient}. Code : <strong>{created.code}</strong>, valable
          jusqu'au {formatDate(created.validation_date)}.
        </p>
      )}
    </section>
  )
}

export default Appointment
