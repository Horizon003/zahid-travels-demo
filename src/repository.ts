import { z } from 'zod'
import { packageChoices } from './office'
import {
  amount, cities, dateValid, hotelErrors, integer, kinds, snapshot, uid,
  type Draft, type Hotel, type Quote, type Service, type Settings, type State
} from './domain'

export const storageKey = 'zahid-travels-demo:v1'
export const sampleArrival = '2027-01-15'
export const companyDefaults: Settings = {
  company: 'Zahid Travels & Tours', exchange: '76', margin: '0', rounding: 'exact', validity: '7', email: '', phone: ''
}
const hotel = (id: string, city: Hotel['city'], name: string, location: string, distance: string, bed: number, room: number, category = 'Standard'): Hotel => ({
  id, city, name, location, distance, category, shuttle: +distance > 1400, active: true,
  rates: [{ id: id + '-rate', from: '2026-12-01', to: '2028-01-01', amounts: [String(bed), String(room), String(room), String(room)] }]
})
const service = (id: string, kind: Service['kind'], name: string, value: number, currency: Service['currency'], basis: Service['basis'] = 'person'): Service =>
  ({ id, kind, name, amount: String(value), currency, basis, active: true })

export function makeDraft(state: Pick<State, 'hotels' | 'services' | 'settings'>, sample = false, id: string = uid()): Draft {
  const { settings } = state
  const active = (id: string) => state.services.some(s => s.id === id && s.active) ? id : ''
  return {
    id, step: 0, reached: 0, arrival: sampleArrival,
    stays: cities.map((city, index) => ({
      hotelId: sample ? state.hotels.find(h => h.city === city && h.id === ['m-1', 'd-1'][index] && h.active)?.id ?? '' : '',
      nights: '10', override: false, amounts: ['', '', '', ''], reason: ''
    })) as Draft['stays'],
    hotels: structuredClone(state.hotels), catalog: structuredClone(state.services),
    visaId: sample ? active('visa-1') : '', brnId: sample ? active('brn-1') : '',
    airlineId: sample ? active('air-1') : '', pax: '5', ticket: '', ticketManual: false, noTicket: false,
    ticketConfirmed: '', exchange: settings.exchange, margin: settings.margin, extras: '0', extraBasis: 'person',
    rounding: settings.rounding, settings: { ...settings }, customer: '', inclusions: '',
    exclusions: 'Meals\nGround transfers'
  }
}

export function seed(): State {
  const state: State = {
    version: 1, settings: { ...companyDefaults }, draft: null, nextQuote: 4, quotes: [],
    hotels: [
      hotel('m-1', 'Makkah', 'Emaar Al Khair Al Masi', 'Shahra Hijra', '850', 32, 160),
      hotel('m-2', 'Makkah', 'Safa Courtyard (Sample)', 'Ajyad', '650', 43, 205, 'Comfort'),
      hotel('m-3', 'Makkah', 'Jabal Gate (Sample)', 'Misfalah', '1400', 24, 125, 'Economy'),
      hotel('m-4', 'Makkah', 'Mina Crescent (Sample)', 'Al Aziziyah', '2300', 20, 110, 'Economy'),
      hotel('d-1', 'Madinah', 'Standard 1 Hotel / Elaf Quba', '', '450', 27, 135),
      hotel('d-2', 'Madinah', 'Quba Lantern (Sample)', 'Quba Road', '900', 25, 120, 'Economy'),
      hotel('d-3', 'Madinah', 'Anwar Terrace (Sample)', 'Central district', '300', 48, 220, 'Comfort'),
      hotel('d-4', 'Madinah', 'Palm Court Suites (Sample)', 'Bani Khidrah', '1050', 31, 150)
    ],
    services: [
      service('visa-1', 'Visa', '5 Pax (demo)', 575, 'SAR'),
      service('visa-2', 'Visa', 'Individual visa (Sample)', 610, 'SAR'),
      service('visa-3', 'Visa', 'Group visa desk (Sample)', 2800, 'SAR', 'group'),
      service('brn-1', 'BRNs', 'Standard BRN (demo)', 132, 'SAR'),
      service('brn-2', 'BRNs', 'BRN coordination (Sample)', 560, 'SAR', 'group'),
      service('brn-3', 'BRNs', 'BRN paperwork (Sample)', 12000, 'PKR'),
      service('transport-1', 'Transport', 'Airport and city transfers (Sample)', 500, 'SAR', 'group'),
      service('air-1', 'Airline', 'Saudi Airline', 175000, 'PKR'),
      service('air-2', 'Airline', 'Crescent Air (Sample)', 188000, 'PKR'),
      service('air-3', 'Airline', 'Oasis Airways (Sample)', 2150, 'SAR')
    ]
  }
  const examples = [
    { name: 'Sample customer', date: '2026-11-28', nights: ['10', '10'], hotels: ['m-1', 'd-1'] },
    { name: 'Family package (Sample)', date: '2026-11-26', nights: ['8', '6'], hotels: ['m-2', 'd-3'] },
    { name: 'Group package (Sample)', date: '2026-11-23', nights: ['12', '8'], hotels: ['m-3', 'd-2'] }
  ]
  state.quotes = examples.map((example, i) => {
    const id = quoteId(3 - i)
    const draft = makeDraft(state, true, 'sample-' + i)
    draft.customer = example.name
    draft.stays.forEach((s, j) => { s.nights = example.nights[j]; s.hotelId = example.hotels[j] })
    return { id, status: 'Saved', snapshot: snapshot(draft, id, example.date + 'T12:00:00Z')!, version: 1 }
  })
  return state
}

export const quoteId = (counter: number) => 'UMR-' + String(counter).padStart(4, '0')
export function refreshDraft(d: Draft, state: State): Draft {
  return {
    ...d, hotels: structuredClone(state.hotels), catalog: structuredClone(state.services), settings: { ...state.settings },
    exchange: state.settings.exchange, margin: state.settings.margin, rounding: state.settings.rounding, ticketConfirmed: '', step: 0, reached: 0
  }
}
export function duplicateDraft(quote: Quote): Draft {
  return {
    ...structuredClone(quote.snapshot.draft), id: uid(), step: 0, reached: 0, duplicatedFrom: quote.id
  }
}

const s = z.string()
const b = z.boolean()
const n = z.number().int()
const four = z.tuple([s, s, s, s])
const citySchema = z.enum(cities)
const rounding = z.enum(['exact', 'rupee', '100', '500'])
const basis = z.enum(['person', 'group'])
const validAmount = s.refine(v => amount(v))
const hotelSchema = z.object({
  id: s, city: citySchema, name: s, location: s, distance: s, category: s, shuttle: b, active: b,
  rates: z.array(z.object({ id: s, from: s, to: s, amounts: four, single: s.optional() }))
}).refine(h => !Object.keys(hotelErrors(h)).length)
const serviceSchema = z.object({
  id: s, kind: z.enum(kinds), name: s, currency: z.enum(['SAR', 'PKR']), basis, amount: validAmount, active: b
}).refine(v => v.name.trim() && (v.kind !== 'Airline' || +v.amount > 0))
const settingsSchema = z.object({
  company: s.refine(v => !!v.trim()), exchange: s.refine(v => amount(v, 0.000001, 1_000_000)), margin: validAmount,
  rounding, validity: s.refine(v => integer(v, 1, 365)), email: s, phone: s
})
const staySchema = z.object({ hotelId: s, nights: s, override: b, amounts: four, reason: s })
const draftSchema = z.object({
  id: s, step: n.min(0).max(3), reached: n.min(0).max(3), arrival: s, stays: z.tuple([staySchema, staySchema]),
  hotels: z.array(hotelSchema), catalog: z.array(serviceSchema), visaId: s, brnId: s, airlineId: s, transportId: s.optional(), pax: s,
  ticket: s, ticketManual: b, noTicket: b, ticketConfirmed: s, exchange: s, margin: s, extras: s, extraBasis: basis,
  rounding, settings: settingsSchema, customer: s, inclusions: s, exclusions: s, duplicatedFrom: s.optional()
})
const priceAmount = s.refine(v => /^\d+(\.\d{2})?$/.test(v))
const price = z.object({
  amount: priceAmount, group: priceAmount, staySAR: z.array(priceAmount).length(2), serviceSAR: priceAmount,
  pkrExtras: priceAmount, ticketPKR: priceAmount, margin: priceAmount
})
const snap = z.object({
  id: s, created: s.refine(v => dateValid(v.slice(0, 10))), draft: draftSchema, prices: z.array(price).length(4), single: price.optional(),
  customer: s, checkout: s, totalNights: n, hotels: z.array(z.object({
    city: citySchema, name: s, distance: s, nights: s, from: s, to: s
  })), airline: s, includes: z.array(s), excludes: z.array(s), validUntil: s
})
const actorSchema = z.object({ id: s, name: s })
const orderSchema = z.object({
  id: s, created: s, billedBy: actorSchema, quote: snap, choice: z.enum(packageChoices), unitPrice: priceAmount, total: priceAmount,
  payments: z.array(z.object({ id: s, amount: priceAmount, at: s, by: actorSchema, kind: z.enum(['advance', 'payment']) }))
})
const feedSchema = z.object({ rate: validAmount, date: s, source: s, fetched: s })
const stateSchema = z.object({
  version: z.literal(1), nextQuote: n.positive(), draft: draftSchema.nullable(), settings: settingsSchema,
  hotels: z.array(hotelSchema), services: z.array(serviceSchema),
  quotes: z.array(z.object({ id: s, status: z.enum(['Saved', 'Archived']), snapshot: snap, version: z.literal(1) })),
  staff: z.array(actorSchema.extend({ role: z.enum(['admin', 'employee']), pinHash: s.optional() })).optional(),
  orders: z.array(orderSchema).optional(), nextOrder: n.positive().optional(),
  drafts: z.record(s, draftSchema.nullable()).optional(), rateFeed: feedSchema.optional(), autoRate: b.optional()
})

export interface Repository {
  load(): { state: State; warning: string }
  save(state: State): boolean
}
export function localRepository(storage: () => Pick<Storage, 'getItem' | 'setItem'>): Repository {
  return {
    load() {
      try {
        const stored = storage().getItem(storageKey)
        if (!stored) return { state: seed(), warning: '' }
        const saved = stateSchema.safeParse(JSON.parse(stored))
        if (saved.success) {
          const state = saved.data
          if (!state.services.some(service => service.kind === 'Transport')) {
            state.services.push(service('transport-1', 'Transport', 'Airport and city transfers (Sample)', 500, 'SAR', 'group'))
          }
          return { state, warning: '' }
        }
      } catch {
        return { state: seed(), warning: 'Local data could not be read. Sample records are available for this session.' }
      }
      return { state: seed(), warning: 'Local data was incompatible. Sample records have been loaded.' }
    },
    save(state) {
      try { storage().setItem(storageKey, JSON.stringify(state)); return true }
      catch { return false }
    }
  }
}


export function applyStaffRates(draft: Draft, state: State): Draft {
  const approved = refreshDraft(draft, state)
  return {
    ...approved, ticket: '', ticketManual: false, extras: '0', extraBasis: 'person',
    stays: draft.stays.map(stay => ({ ...stay, override: false, reason: '', amounts: ['', '', '', ''] })) as Draft['stays']
  }
}
