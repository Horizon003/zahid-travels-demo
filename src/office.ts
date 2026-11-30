import Decimal from 'decimal.js'
import { addDays, amount, dateText, money, rooms, type Snapshot } from './domain'

export type Staff = { id: string; role: 'admin' | 'employee'; name: string; pinHash?: string }
export type RateFeed = { rate: string; date: string; source: string; fetched: string }
export type BillActor = { id: string; name: string }
export type Payment = { id: string; amount: string; at: string; by: BillActor; kind: 'advance' | 'payment' }
export const packageChoices = [...rooms, 'Single'] as const
export type PackageChoice = typeof packageChoices[number]
export type Order = {
  id: string; created: string; billedBy: BillActor; quote: Snapshot; choice: PackageChoice;
  unitPrice: string; total: string; payments: Payment[]
}
export const defaultStaff: Staff[] = [
  { id: 'admin', role: 'admin', name: 'Admin' },
  ...[1, 2, 3, 4].map(n => ({ id: 'employee-' + n, role: 'employee' as const, name: 'Employee ' + n }))
]

export const demoPassword = '123'
export async function hashPassword(id: string, pin: string) {
  const value = new TextEncoder().encode('zahid-office:' + id + ':' + pin)
  const digest = await crypto.subtle.digest('SHA-256', value)
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}
export async function passwordMatches(staff: Staff, pin: string) {
  return staff.pinHash ? await hashPassword(staff.id, pin) === staff.pinHash : pin === demoPassword
}

const billNumber = (i: number) => 'ZT-' + String(i).padStart(4, '0')
export const staffLabel = (staff: Staff): BillActor => ({ id: staff.id, name: staff.name })
export const packagesFor = (quote: Snapshot) => [
  ...quote.prices.map((price, i) => ({ name: rooms[i] as PackageChoice, price })),
  ...(quote.single ? [{ name: 'Single' as const, price: quote.single }] : [])
]

export const paymentValue = (v: string) => /^\d+(\.\d{1,2})?$/.test(v.trim()) && amount(v, 0, 1e15)
export const paid = (order: Order) => order.payments.reduce((sum, p) => sum.plus(p.amount), new Decimal(0)).toFixed(2)
export const remaining = (order: Order) => new Decimal(order.total).minus(paid(order)).toFixed(2)
export const paymentStatus = (order: Order) => +remaining(order) === 0 ? 'Paid' : +paid(order) ? 'Part paid' : 'Unpaid'
export const advancePaid = (order: Order) => order.payments.find(p => p.kind === 'advance')?.amount ?? '0.00'

export function beginOrder(quote: Snapshot, choice: PackageChoice, advance: string, staff: Staff, counter: number, date: string): Order | null {
  const price = packagesFor(quote).find(item => item.name === choice)?.price
  if (!price || !paymentValue(advance) || new Decimal(advance).gt(price.group)) return null
  const by = staffLabel(staff)
  const id = billNumber(counter)
  return {
    id, created: date, billedBy: by, quote: structuredClone(quote), choice, unitPrice: price.amount, total: price.group,
    payments: +advance ? [{ id: id + '-01', amount: new Decimal(advance).toFixed(2), at: date, by, kind: 'advance' }] : []
  }
}

export function takePayment(order: Order, value: string, staff: Staff, at: string): Order | null {
  if (!paymentValue(value) || +value <= 0 || new Decimal(value).gt(remaining(order))) return null
  return { ...order, payments: [...order.payments, {
    id: order.id + '-' + String(order.payments.length + 1).padStart(2, '0'),
    amount: new Decimal(value).toFixed(2), at, by: staffLabel(staff), kind: 'payment'
  }] }
}
export const pakistanDay = (instant: string | Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(instant))

export type DateFilter = 'all' | 'today' | 'yesterday' | 'week' | 'month' | 'day'
export function ordersFor(orders: Order[], filter: DateFilter, day: string, query = '', now = pakistanDay()) {
  const needle = query.toLowerCase().trim()
  return orders.filter(o => {
    const date = pakistanDay(o.created)
    const matches = filter === 'all' || (filter === 'today' && date === now) ||
      (filter === 'yesterday' && date === addDays(now, -1)) || (filter === 'week' && date >= addDays(now, -6) && date <= now) ||
      (filter === 'month' && date.startsWith(now.slice(0, 7))) || (filter === 'day' && date === day)
    return matches && (o.id + ' ' + o.quote.customer + ' ' + o.quote.id + ' ' + o.billedBy.name).toLowerCase().includes(needle)
  }).sort((a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id, undefined, { numeric: true }))
}
export function orderTotals(orders: Order[]) {
  return orders.reduce((totals, order) => ({
    billed: totals.billed.plus(order.total), collected: totals.collected.plus(paid(order)),
    due: totals.due.plus(remaining(order))
  }), { billed: new Decimal(0), collected: new Decimal(0), due: new Decimal(0) })
}

export const receiptNotice = 'DEMO RECEIPT — SAMPLE ONLY'
export function receiptText(o: Order) {
  return [
    o.quote.draft.settings.company, receiptNotice, o.id + ' · ' + dateText(pakistanDay(o.created)),
    o.quote.customer + ' · ' + o.choice + ' · ' + o.quote.draft.pax + ' travellers',
    'Billed by ' + o.billedBy.name, 'Quote ' + o.quote.id,
    dateText(o.quote.draft.arrival) + ' to ' + dateText(o.quote.checkout) + ' · ' + o.quote.totalNights + ' nights',
    ...o.quote.hotels.map(h => h.city + ': ' + h.name + ' · ' + h.nights + ' nights'),
    'Flight: ' + o.quote.airline,
    'Total PKR ' + money(o.total), 'Advance PKR ' + money(advancePaid(o)),
    'Paid PKR ' + money(paid(o)), 'Remaining PKR ' + money(remaining(o))
  ].join('\n')
}
