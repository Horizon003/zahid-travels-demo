import Decimal from 'decimal.js'
import type { Order, RateFeed, Staff } from './office'

export const cities = ['Makkah', 'Madinah'] as const
export const rooms = ['Sharing', 'Quad', 'Triple', 'Double'] as const
export const kinds = ['Visa', 'BRNs', 'Airline', 'Transport'] as const
export const occupancy = [1, 4, 3, 2] as const
export const demoNotice = 'DEMO QUOTATION — NOT VALID FOR BOOKING'
export type City = typeof cities[number]
export type Kind = typeof kinds[number]
export type RoomValues = [string, string, string, string]
export type Currency = 'SAR' | 'PKR'
export type Basis = 'person' | 'group'
export type Rounding = 'exact' | 'rupee' | '100' | '500'
export type Rate = { id: string; from: string; to: string; amounts: RoomValues; single?: string }
export type Hotel = {
  id: string; city: City; name: string; location: string; distance: string;
  category: string; shuttle: boolean; active: boolean; rates: Rate[]
}
export type Service = {
  id: string; kind: Kind; name: string; currency: Currency; basis: Basis; amount: string; active: boolean
}
export type Settings = {
  company: string; exchange: string; margin: string; rounding: Rounding; validity: string; email: string; phone: string
}
export type Stay = { hotelId: string; nights: string; override: boolean; amounts: RoomValues; reason: string }
export type Draft = {
  id: string; step: number; reached: number; arrival: string; stays: [Stay, Stay]; hotels: Hotel[]; catalog: Service[];
  visaId: string; brnId: string; airlineId: string; transportId?: string; pax: string; ticket: string; ticketManual: boolean; noTicket: boolean;
  ticketConfirmed: string; exchange: string; margin: string; extras: string; extraBasis: Basis; rounding: Rounding;
  settings: Settings; customer: string; inclusions: string; exclusions: string; duplicatedFrom?: string
}
export type Price = { amount: string; group: string; staySAR: string[]; serviceSAR: string; pkrExtras: string; ticketPKR: string; margin: string }
export type Snapshot = {
  id: string; created: string; draft: Draft; prices: Price[]; single?: Price; customer: string; checkout: string; totalNights: number;
  hotels: { city: City; name: string; distance: string; nights: string; from: string; to: string }[];
  airline: string; includes: string[]; excludes: string[]; validUntil: string
}
export type Quote = { id: string; status: 'Saved' | 'Archived'; snapshot: Snapshot; version: 1 }
export type State = { version: 1; hotels: Hotel[]; services: Service[]; settings: Settings; draft: Draft | null; quotes: Quote[]; nextQuote: number;
  staff?: Staff[]; orders?: Order[]; nextOrder?: number; drafts?: Record<string, Draft | null>;
  rateFeed?: RateFeed; autoRate?: boolean
}

const Money = Decimal.clone({ precision: 40 })
const decimal = (v: string | number) => new Money(v)
export const amount = (v: string, min = 0, max = 1_000_000_000) => (
  /^\d+(\.\d{1,6})?$/.test(v.trim()) && decimal(v).gte(min) && decimal(v).lte(max)
)
export const integer = (v: string, min: number, max: number) => /^\d+$/.test(v) && amount(v, min, max)
export const dateValid = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s < '1900-01-01' || s > '9990-01-01') return false
  const d = new Date(s + 'T00:00:00Z')
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === s
}
export const addDays = (s: string, days: number) => {
  if (!dateValid(s)) return ''
  const date = new Date(s + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
export const today = () => new Date().toISOString().slice(0, 10)
export const uid = () => globalThis.crypto.randomUUID?.() ??
  Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join('')
export const money = (s: string | number) => {
  const [whole, fraction] = decimal(s).toFixed(2).split('.')
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (fraction === '00' ? '' : '.' + fraction)
}
export const dateText = (s: string) => dateValid(s) ? new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
}).format(new Date(s + 'T00:00:00Z')) : '—'

export const totalNights = (d: Draft) => d.stays.reduce((sum, stay) => sum + (integer(stay.nights, 0, 365) ? +stay.nights : 0), 0)
export function stayDetails(d: Draft, index: number) {
  const stay = d.stays[index]
  const hotel = d.hotels.find(h => h.id === stay.hotelId && h.active && h.city === cities[index])
  const from = addDays(d.arrival, index === 0 || !integer(d.stays[0].nights, 0, 365) ? 0 : +d.stays[0].nights)
  const to = from && integer(stay.nights, 0, 365) ? addDays(from, +stay.nights) : ''
  const rate = hotel?.rates.find(r => from && to && r.from <= from && r.to >= to)
  return { stay, hotel, from, to, rate, amounts: stay.override ? stay.amounts : rate?.amounts }
}
export const serviceFor = (d: Draft, kind: Kind) => d.catalog.find(s => s.active && s.kind === kind &&
  s.id === ({ Visa: d.visaId, BRNs: d.brnId, Airline: d.airlineId, Transport: d.transportId })[kind])
export const unusual = (s: string) => amount(s) && +s > 0 && (+s < 30000 || +s > 500000)
const perPerson = (value: string, basis: Basis, pax: string) => decimal(value).div(basis === 'group' ? pax : 1)
export const airlineTicket = (s: Service, pax: string, exchange: string) => {
  if (!integer(pax, 1, 1000) || !amount(exchange, 0.000001, 1_000_000)) return ''
  return perPerson(s.amount, s.basis, pax).mul(s.currency === 'SAR' ? exchange : 1).toString()
}
export function ticketValue(d: Draft) {
  if (d.noTicket) return '0'
  const airline = serviceFor(d, 'Airline')
  return d.ticketManual || !airline ? d.ticket : airlineTicket(airline, d.pax, d.exchange)
}
export function validateHotels(d: Draft): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!dateValid(d.arrival)) errors.arrival = 'Choose a valid arrival date.'
  if (!totalNights(d)) errors.stays = 'Enter at least one night across the two cities.'
  d.stays.forEach((stay, i) => {
    if (!integer(stay.nights, 0, 365)) { errors['nights' + i] = 'Enter a whole number from 0 to 365.'; return }
    if (+stay.nights === 0) return
    const { hotel, rate } = stayDetails(d, i)
    if (!hotel) errors['hotel' + i] = 'Choose an active hotel for this stay.'
    else if (!stay.override && !rate && !errors.arrival) errors['rate' + i] = 'No single rate covers this stay. Change dates or enter a manual demo rate.'
    if (stay.override) {
      if (!stay.reason.trim()) errors['reason' + i] = 'Enter a reason for the override.'
      stay.amounts.forEach((v, j) => { if (!amount(v)) errors['override' + i + j] = 'Enter a valid SAR amount.' })
    }
  })
  return errors
}
export function validateServices(d: Draft, requireConfirmation = false): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!integer(d.pax, 1, 1000)) errors.pax = 'Enter a whole number from 1 to 1,000.'
  if (!amount(d.exchange, 0.000001, 1_000_000)) errors.exchange = 'Enter a positive exchange rate.'
  if (!amount(d.margin)) errors.margin = 'Enter a nonnegative amount.'
  if (!amount(d.extras)) errors.extras = 'Enter a nonnegative amount.'
  if (d.visaId && !serviceFor(d, 'Visa')) errors.visa = 'Choose a visa or select No visa.'
  if (d.brnId && !serviceFor(d, 'BRNs')) errors.brns = 'Choose a BRN charge or select No BRNs.'
  if (d.transportId && !serviceFor(d, 'Transport')) errors.transport = 'Choose a transport option or leave it out.'
  if (!d.noTicket) {
    if (!serviceFor(d, 'Airline')) errors.airline = 'Choose an airline or exclude the ticket.'
    const ticket = ticketValue(d)
    if (d.ticketManual && !amount(ticket, 0.000001)) errors.ticket = 'Enter a positive ticket price or select Ticket not included.'
    if (requireConfirmation && ticketUnusual(d) && d.ticketConfirmed !== ticket) errors.ticket = 'Confirm this unusual ticket amount.'
  }
  return errors
}
export function ticketUnusual(d: Draft) {
  const v = ticketValue(d)
  return !d.noTicket && !!v && (d.ticketManual ? unusual(v) : decimal(v).gt(500000) || decimal(v).lt(30000))
}
export function calculate(d: Draft, includeSingle = false): Price[] | null {
  if (Object.keys(validateHotels(d)).length || Object.keys(validateServices(d)).length) return null
  const services = [serviceFor(d, 'Visa'), serviceFor(d, 'BRNs'), serviceFor(d, 'Transport')].filter(s => s !== undefined)
  const sumService = (currency: Currency) => services.filter(s => s.currency === currency)
    .reduce((sum, s) => sum.plus(perPerson(s.amount, s.basis, d.pax)), decimal(0))
  const sar = sumService('SAR')
  const extras = sumService('PKR').plus(perPerson(d.extras, d.extraBasis, d.pax))
  const ticket = decimal(ticketValue(d))
  return (includeSingle ? [...occupancy, 1] : occupancy).map((divisor, i) => {
    const stays = cities.map((_, j) => {
      const { stay, amounts, rate } = stayDetails(d, j)
      if (!+stay.nights) return decimal(0)
      const nightly = i === 4 ? (!stay.override && rate?.single ? rate.single : amounts![3]) : amounts![i]
      return decimal(nightly).mul(stay.nights).div(divisor)
    })
    const raw = stays[0].plus(stays[1]).plus(sar).mul(d.exchange).plus(extras).plus(ticket).plus(d.margin)
    const rounded = d.rounding === 'exact' ? raw.toDecimalPlaces(2) : d.rounding === 'rupee'
      ? raw.toDecimalPlaces(0) : raw.div(d.rounding).ceil().mul(d.rounding)
    return {
      amount: rounded.toFixed(2), group: rounded.mul(d.pax).toFixed(2), staySAR: stays.map(v => v.toFixed(2)),
      serviceSAR: sar.toFixed(2), pkrExtras: extras.toFixed(2), ticketPKR: ticket.toFixed(2), margin: decimal(d.margin).toFixed(2)
    }
  })
}
export function snapshot(d: Draft, id: string, created: string): Snapshot | null {
  const prices = calculate(d, true)
  if (!prices || Object.keys(validateServices(d, true)).length) return null
  const airline = d.noTicket ? 'Ticket not included' : serviceFor(d, 'Airline')?.name ?? 'Airline ticket'
  const split = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean)
  const hotels = cities.flatMap((city, i) => {
    const { stay, hotel, from, to } = stayDetails(d, i)
    return +stay.nights && hotel ? [{ city, name: hotel.name, distance: hotel.distance, nights: stay.nights, from, to }] : []
  })
  return {
    id, created, draft: structuredClone(d), prices: prices.slice(0, 4), single: prices[4], customer: d.customer.trim() || 'Sample customer',
    checkout: addDays(d.arrival, totalNights(d)), totalNights: totalNights(d), hotels, airline,
    includes: ['Accommodation', ...(d.visaId ? ['Visa service'] : []), ...(d.brnId ? ['BRN charges'] : []),
      ...(!d.noTicket ? ['Airline ticket'] : []), ...(d.transportId ? [serviceFor(d, 'Transport')!.name] : []), ...split(d.inclusions)],
    excludes: [...(d.noTicket ? ['Airline ticket'] : []), ...split(d.exclusions).filter(v => !d.transportId || v.toLowerCase() !== 'ground transfers')],
    validUntil: addDays(created.slice(0, 10), +d.settings.validity)
  }
}
export function hotelErrors(h: Hotel): Record<string, string> {
  const e: Record<string, string> = {}
  if (!h.name.trim()) e.name = 'Enter a hotel name.'
  if (!integer(h.distance, 0, 100000)) e.distance = 'Enter distance in whole metres.'
  if (!h.rates.length) e.rates = 'Add at least one rate period.'
  h.rates.forEach((r, i) => {
    if (!dateValid(r.from) || !dateValid(r.to) || r.from >= r.to) e['range' + i] = 'Set a valid start and a later end date.'
    else if (h.rates.slice(0, i).some(other => r.from < other.to && other.from < r.to)) e['range' + i] = 'This period overlaps another rate period.'
    if (r.single && !amount(r.single)) e['single' + i] = 'Enter a valid SAR amount.'
    r.amounts.forEach((v, j) => { if (!amount(v)) e['rate' + i + j] = 'Enter a valid SAR amount.' })
  })
  return e
}
