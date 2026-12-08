const FUSEAU = 'Europe/Paris'

const horloge = new Intl.DateTimeFormat('fr-FR', {
  timeZone: FUSEAU,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const calendrier = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSEAU,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const formaterDate = (jour: string): string =>
  jour.slice(0, 10).split('-').reverse().join('/')

export function decouperHorodatage(instant: string): {
  date: string
  heure: string
  minute: string
} {
  const parties = Object.fromEntries(
    horloge.formatToParts(new Date(instant)).map((p) => [p.type, p.value]),
  )
  return {
    date: `${parties.day}/${parties.month}/${parties.year}`,
    heure: parties.hour,
    minute: parties.minute,
  }
}

export const jourCourant = (maintenant: Date = new Date()): string => calendrier.format(maintenant)
