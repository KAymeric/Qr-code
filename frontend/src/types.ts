export type Prescription = {
  uuid: string
  consumed: boolean
  doctor: string
  patient: string
  code: string
  content: string
  creation_date: string
  validation_date: string
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR')
}

export function isExpired(prescription: Prescription): boolean {
  return new Date(prescription.validation_date) <= new Date()
}

export function statusLabel(prescription: Prescription): string {
  if (prescription.consumed) return 'Consommée'
  if (isExpired(prescription)) return 'Expirée'
  return 'Valide'
}
