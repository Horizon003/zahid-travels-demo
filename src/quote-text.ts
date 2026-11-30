import { packagesFor } from './office'
import { dateText, demoNotice, money, type Snapshot } from './domain'

export const priceRows = (q: Snapshot) => packagesFor(q).map(({ name, price }) => [name, 'PKR ' + money(price.amount)])
export function quoteText(q: Snapshot) {
  return [
    q.draft.settings.company, demoNotice, `${q.id} · ${q.customer}`,
    `Issued ${dateText(q.created.slice(0, 10))}`,
    `${dateText(q.draft.arrival)} to ${dateText(q.checkout)} · ${q.totalNights} nights`,
    ...q.hotels.map(h => `${h.city}: ${h.name} · ${h.distance} m · ${h.nights} nights (${dateText(h.from)} to ${dateText(h.to)})`),
    `Airline: ${q.airline}`, '', 'Package prices per person',
    ...priceRows(q).map(([label, value]) => `${label}: ${value}`), '',
    'Included: ' + q.includes.join(', '), 'Excluded: ' + (q.excludes.join(', ') || 'None listed'),
    'Valid through ' + dateText(q.validUntil) + '. Subject to availability.',
    [q.draft.settings.email, q.draft.settings.phone].filter(Boolean).join(' · ')
  ].filter((line, i, lines) => line || i < lines.length - 1).join('\n')
}
