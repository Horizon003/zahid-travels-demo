import { describe, expect, it } from 'vitest'
import { calculate, hotelErrors, snapshot, stayDetails, ticketValue, validateHotels, validateServices } from '../src/domain'
import { duplicateDraft, localRepository, makeDraft, refreshDraft, seed, storageKey } from '../src/repository'
import { quoteText } from '../src/quote-text'

const sample = () => makeDraft(seed(), true, 'test-draft')
const prices = (d = sample()) => calculate(d)?.map(p => p.amount)
const base = ['273572.00', '284782.00', '303465.33', '340832.00']

describe('demo pricing', () => {
  it('reproduces the four default prices and each accommodation basis', () => {
    const d = sample()
    expect(prices(d)).toEqual(base)
    expect(calculate(d)?.map(p => p.staySAR)).toEqual([
      ['320.00', '270.00'], ['400.00', '337.50'], ['533.33', '450.00'], ['800.00', '675.00']
    ])
  })
  it('recalculates each price at exchange rate 77', () => {
    expect(prices({ ...sample(), exchange: '77' })).toEqual(['274869.00', '286226.50', '305155.67', '343014.00'])
  })
  it('increases each category by precisely PKR 10,000 for the ticket increment', () => {
    expect(prices({ ...sample(), ticketManual: true, ticket: '185000' }))
      .toEqual(['283572.00', '294782.00', '313465.33', '350832.00'])
  })
  it('divides SAR and PKR group charges by pax exactly once', () => {
    const d = sample()
    const price = calculate({ ...d, visaId: 'visa-3', extras: '5000', extraBasis: 'group' })?.[0]
    expect(price).toMatchObject({ amount: '273432.00', serviceSAR: '692.00', pkrExtras: '1000.00', group: '1367160.00' })
  })
  it('converts airline group rates using full decimal precision before rounding', () => {
    const d = { ...sample(), pax: '3' }
    d.catalog = d.catalog.map(s => s.id === d.airlineId ? { ...s, amount: '1000', basis: 'group', currency: 'SAR' } : s)
    expect(calculate(d)?.[0].ticketPKR).toBe('25333.33')
    expect(prices(d)?.[0]).toBe('123905.33')
  })
  it('handles a zero-night city without requiring its hotel', () => {
    const d = sample()
    d.stays[0].nights = '0'
    d.stays[0].hotelId = ''
    expect(stayDetails(d, 1).from).toBe(d.arrival)
    expect(prices(d)?.[0]).toBe('249252.00')
    d.stays[1].nights = '0'
    expect(validateHotels(d)).toHaveProperty('stays')
    expect(calculate(d)).toBeNull()
  })
  it('rejects invalid pax, exchange rates, fractional nights and zero overrides for included tickets', () => {
    expect(calculate({ ...sample(), pax: '0' })).toBeNull()
    expect(calculate({ ...sample(), pax: '1.5' })).toBeNull()
    expect(calculate({ ...sample(), exchange: '-10' })).toBeNull()
    expect(calculate({ ...sample(), exchange: 'Infinity' })).toBeNull()
    const d = sample()
    d.stays[0].nights = '2.5'
    expect(calculate(d)).toBeNull()
    expect(validateServices({ ...sample(), ticketManual: true, ticket: '0' })).toHaveProperty('ticket')
    expect(prices({ ...sample(), noTicket: true })?.[0]).toBe('98572.00')
  })
  it('requires a matching full-stay period or a reasoned manual override', () => {
    const d = sample()
    d.hotels[0].rates[0].to = '2027-01-25'
    expect(validateHotels(d)).not.toHaveProperty('rate0')
    d.hotels[0].rates[0].to = '2027-01-24'
    expect(validateHotels(d)).toHaveProperty('rate0')
    d.arrival = '2028-03-15'
    expect(validateHotels(d)).toHaveProperty('rate1')
    d.arrival = '2027-01-15'
    d.stays[0] = { ...d.stays[0], override: true, amounts: ['32', '160', '160', '160'], reason: '' }
    expect(validateHotels(d)).toHaveProperty('reason0')
    d.stays[0].reason = 'Demo supplier sample'
    expect(prices(d)).toEqual(base)
  })
  it('allows adjacent seasons but rejects overlap and a stay spanning a season change', () => {
    const d = sample()
    const h = d.hotels[0]
    const first = h.rates[0]
    first.to = '2027-01-18'
    h.rates.push({ ...first, id: 'r2', from: '2027-01-18', to: '2028-01-01' })
    expect(hotelErrors(h)).toEqual({})
    expect(validateHotels(d)).toHaveProperty('rate0')
    h.rates[1].from = '2027-01-17'
    expect(hotelErrors(h)).toHaveProperty('range1')
  })
  it('rounds at display and derives group estimates from the displayed amount', () => {
    expect(prices({ ...sample(), rounding: 'rupee' })?.[2]).toBe('303465.00')
    expect(prices({ ...sample(), rounding: '100' })).toEqual(['273600.00', '284800.00', '303500.00', '340900.00'])
    const p = calculate({ ...sample(), rounding: '500' })?.[0]
    expect(p).toMatchObject({ amount: '274000.00', group: '1370000.00' })
  })
  it('requires explicit unusual-ticket acknowledgement before creating a quote', () => {
    const d = { ...sample(), ticketManual: true, ticket: '1750000' }
    expect(snapshot(d, 'UMR-X', '2026-11-30T12:00:00Z')).toBeNull()
    expect(snapshot({ ...d, ticketConfirmed: ticketValue(d) }, 'UMR-X', '2026-11-30T12:00:00Z')).not.toBeNull()
  })
})

describe('local repository', () => {
  it('keeps saved snapshots and duplicated drafts independent of later rates', () => {
    const state = seed()
    const saved = state.quotes[0]
    const frozen = structuredClone(saved)
    const d = duplicateDraft(saved)
    state.settings.exchange = '77'
    state.hotels[0].rates[0].amounts[0] = '42'
    expect(saved).toEqual(frozen)
    expect(prices(d)).toEqual(base)
    expect(prices(refreshDraft(d, state))?.[0]).toBe('282569.00')
    expect(quoteText(saved.snapshot)).toContain('PKR 303,465.33')
    expect(quoteText(saved.snapshot)).not.toMatch(/margin|wholesale|exchange rate|175,000/i)
  })
  it('round trips state, restores seeds on incompatible data and reports write errors', () => {
    let value = ''
    const repo = localRepository(() => ({ getItem: () => value, setItem: (key, json) => {
      expect(key).toBe(storageKey); value = json
    } }))
    const state = seed()
    state.draft = sample()
    state.draft.pax = ''
    expect(repo.save(state)).toBe(true)
    expect(repo.load().state).toEqual(state)
    value = '{"version":99}'
    expect(repo.load()).toMatchObject({ state: seed(), warning: expect.stringContaining('incompatible') })
    const unavailable = localRepository(() => { throw Error('unavailable') })
    expect(unavailable.save(state)).toBe(false)
    expect(unavailable.load().warning).not.toBe('')
  })
})
