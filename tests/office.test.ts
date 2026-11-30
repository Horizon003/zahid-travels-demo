import { expect, it } from 'vitest'
import { calculate, snapshot } from '../src/domain'
import { applyStaffRates, makeDraft, seed } from '../src/repository'
import { advancePaid, beginOrder, defaultStaff, ordersFor, paid, pakistanDay, remaining, takePayment } from '../src/office'

it('adds Single with the actual nightly rate and charges for group transport once', () => {
  const state = seed()
  const draft = makeDraft(state, true, 'office-test')
  expect(calculate(draft, true)?.[4].amount).toBe('452932.00')
  draft.hotels[0].rates[0].single = '200'
  draft.transportId = 'transport-1'
  expect(calculate(draft, true)?.[4].amount).toBe('490932.00')
  expect(calculate(draft)?.[0].amount).toBe('281172.00')
})

it('applies current approved rates and strips manual overrides from employee drafts', () => {
  const state = seed()
  const draft = makeDraft(state, true, 'office-test')
  draft.ticketManual = true
  draft.ticket = '99999'
  draft.stays[0].override = true
  draft.extras = '5000'
  state.settings.exchange = '77'
  const approved = applyStaffRates(draft, state)
  expect(approved).toMatchObject({ ticketManual: false, extras: '0', exchange: '77' })
  expect(approved.stays[0].override).toBe(false)
  expect(calculate(approved)?.[0].amount).toBe('274869.00')
})

it('locks selected prices, tracks the original advance and rejects overpayments', () => {
  const state = seed()
  const q = snapshot(makeDraft(state, true, 'office-test'), 'UMR-TEST', '2026-11-30T18:59:00Z')!
  const o = beginOrder(q, 'Sharing', '100000.25', defaultStaff[2], 1, '2026-11-30T19:00:00Z')!
  expect(o).toMatchObject({ id: 'ZT-0001', total: '1367860.00', billedBy: { name: 'Employee 2' } })
  expect(remaining(o)).toBe('1267859.75')
  expect(beginOrder(q, 'Sharing', '1367860.01', defaultStaff[2], 1, o.created)).toBeNull()
  expect(takePayment(o, '1267859.76', defaultStaff[0], o.created)).toBeNull()
  const done = takePayment(o, remaining(o), defaultStaff[0], o.created)!
  expect(advancePaid(done)).toBe('100000.25')
  expect(paid(done)).toBe('1367860.00')
  expect(remaining(done)).toBe('0.00')
  expect(done.payments[1].by.name).toBe('Admin')
  expect(pakistanDay(o.created)).toBe('2026-12-01')
  expect(ordersFor([done], 'today', '', 'ZT-0001', '2026-12-01')).toEqual([done])
  expect(ordersFor([done], 'yesterday', '', '', '2026-12-01')).toEqual([])
})
