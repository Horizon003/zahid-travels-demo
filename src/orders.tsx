import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Banknote, CalendarDays, Download, FileSpreadsheet, FileText, MessageCircle, Printer, Receipt, Search } from 'lucide-react'
import { addDays, dateText, money, type State } from './domain'
import {
  advancePaid, beginOrder, ordersFor, orderTotals, packagesFor, paid, pakistanDay, paymentStatus, paymentValue, receiptNotice,
  receiptText, remaining, takePayment, type DateFilter, type Order, type PackageChoice, type Staff
} from './office'
import { Brand, Dialog, Empty, Heading, Input, Notice, Select } from './ui'
import type { Commit, Notify } from './app'

const moneyPKR = (value: string | number) => 'PKR ' + money(value)
const filters: [DateFilter, string][] = [
  ['all', 'All orders'], ['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'Last 7 days'],
  ['month', 'This month'], ['day', 'Specific day']
]

export function BillQuote({ data, actor, commit }: { data: State; actor: Staff; commit: Commit }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [choice, setChoice] = useState<PackageChoice | null>(null)
  const [advance, setAdvance] = useState('0')
  const [attempt, setAttempt] = useState(false)
  const quote = data.quotes.find(q => q.id === id)
  const existing = data.orders?.find(o => o.quote.id === id)
  if (!quote || quote.status !== 'Saved') {
    return <><Heading title="Quote unavailable">Open a saved quotation to create a bill.</Heading><Link className="btn secondary" to="/quotes">Open saved quotes</Link></>
  }
  if (existing) {
    return <><Heading title="This quote already has a receipt">{existing.id} · {existing.quote.customer}</Heading><Link className="btn primary" to={'/orders/' + existing.id}>Open receipt</Link></>
  }
  const counter = data.nextOrder ?? 1
  const draft = choice ? beginOrder(quote.snapshot, choice, advance, actor, counter, new Date().toISOString()) : null
  const selected = packagesFor(quote.snapshot).find(option => option.name === choice)
  const advanceError = attempt && choice && !draft ? 'Enter a valid advance from PKR 0 to the total bill amount.' : undefined
  function save(print: boolean) {
    setAttempt(true)
    if (!draft) {
      requestAnimationFrame(() => document.getElementById(choice ? 'booking-advance' : 'bill-choices')?.focus())
      return
    }
    commit(s => {
      if (s.orders?.some(order => order.quote.id === draft.quote.id)) return s
      return { ...s, orders: [draft, ...(s.orders ?? [])], nextOrder: counter + 1 }
    }, draft.id + ' saved to Recent Orders.')
    navigate('/orders/' + draft.id, { state: { print } })
  }
  return <>
    <Link className="text-link back-link" to={'/quotes/' + quote.id}><ArrowLeft size={17}/>Back to quotation</Link>
    <Heading title="Create bill">{quote.snapshot.customer} · {quote.id} · {quote.snapshot.draft.pax} travellers</Heading>
    <div className="billing-layout">
      <section className="panel form-panel">
        <h2>Choose the customer’s package</h2>
        <p className="hint">The bill uses the saved price for all {quote.snapshot.draft.pax} travellers.</p>
        <fieldset className="bill-choices" id="bill-choices" tabIndex={-1}>
          <legend className="sr-only">Package choice</legend>
          {packagesFor(quote.snapshot).map(({ name, price }) => <label className="bill-choice" key={name}>
            <input type="radio" name="package-choice" value={name} checked={choice === name} onChange={() => { setChoice(name); setAttempt(false) }}/>
            <span><strong>{name}</strong><small>{moneyPKR(price.amount)} per person</small></span>
            <strong>{moneyPKR(price.group)}</strong>
          </label>)}
        </fieldset>
        {attempt && !choice && <Notice kind="error">Choose the room option the customer accepted.</Notice>}
      </section>
      <section className="panel form-panel bill-payment">
        <div className="panel-title"><span className="tile-icon"><Banknote size={18}/></span><div><h2>Booking advance</h2><p>Leave at zero if the customer has yet to pay.</p></div></div>
        <Input id="booking-advance" label="Advance received" prefix="PKR" value={advance} inputMode="decimal"
          onValue={v => setAdvance(v.replace(/,/g, ''))} error={advanceError}/>
        <dl className="receipt-totals">
          <div><dt>Total bill</dt><dd>{selected ? moneyPKR(selected.price.group) : '—'}</dd></div>
          <div><dt>Advance</dt><dd>{paymentValue(advance) ? moneyPKR(advance) : '—'}</dd></div>
          <div><dt>Remaining balance</dt><dd>{draft ? moneyPKR(remaining(draft)) : '—'}</dd></div>
        </dl>
        <div className="button-row">
          <button className="btn primary" onClick={() => save(false)}><Receipt size={16}/>Save order</button>
          <button className="btn secondary" onClick={() => save(true)}><Printer size={16}/>Save &amp; print</button>
        </div>
      </section>
    </div>
  </>
}

export function OrdersChart({ orders, title = 'Orders in the last 7 days', anchor = pakistanDay(), days = 7 }: {
  orders: Order[]; title?: string; anchor?: string; days?: number
}) {
  const counts = new Map<string, number>()
  for (const order of orders) {
    const day = pakistanDay(order.created)
    counts.set(day, (counts.get(day) ?? 0) + 1)
  }
  const points = Array.from({ length: days }, (_, i) => {
    const date = addDays(anchor, i - days + 1)
    return { date, count: counts.get(date) ?? 0 }
  })
  const max = Math.max(1, ...points.map(point => point.count))
  return <section className="panel orders-chart">
    <div className="section-heading"><div><h2>{title}</h2><p>Orders grouped by Pakistan date</p></div></div>
    <ol className="order-bars" aria-label={title}>
      {points.map(point => <li key={point.date} aria-label={dateText(point.date) + ': ' + point.count + ' orders'}>
        <strong>{point.count}</strong><div className="chart-track"><i style={{ height: (point.count / max) * 100 + '%' }}/></div>
        <span>{dateText(point.date).split(' ').slice(0, 2).join(' ')}</span>
      </li>)}
    </ol>
  </section>
}

export function OrderOverview({ orders }: { orders: Order[] }) {
  const periods = [
    ['today', 'Today'], ['week', 'Last 7 days'], ['month', 'This month']
  ] as const
  return <section className="office-overview">
    <div className="office-heading"><div><h2>Order activity</h2><p>Track bookings and outstanding balances.</p></div><Link className="btn secondary" to="/orders">Open Recent Orders</Link></div>
    <div className="office-metrics">
      {periods.map(([key, label]) => <Link className="panel office-metric" to={'/orders?period=' + key} key={key}>
        <CalendarDays size={20}/><span>{label}<strong>{ordersFor(orders, key, '').length}</strong></span>
      </Link>)}
      <Link className="panel office-metric" to="/orders"><Banknote size={20}/><span>Total outstanding<strong>{moneyPKR(orderTotals(orders).due.toFixed(2))}</strong></span></Link>
    </div>
    <OrdersChart orders={orders}/>
  </section>
}

export function OrderHistory({ orders, company, notify }: { orders: Order[]; company: string; notify: Notify }) {
  const { search } = useLocation()
  const initial = new URLSearchParams(search).get('period')
  return <FilteredOrders key={initial} orders={orders} company={company} notify={notify}
    initial={filters.some(([key]) => key === initial) ? initial as DateFilter : 'all'}/>
}
function FilteredOrders({ orders, company, notify, initial }: { orders: Order[]; company: string; notify: Notify; initial: DateFilter }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<DateFilter>(initial)
  const [day, setDay] = useState(pakistanDay)
  const [busy, setBusy] = useState(false)
  const rows = ordersFor(orders, filter, day, query)
  const totals = orderTotals(rows)
  const title = (filter === 'day' ? dateText(day) : filters.find(([key]) => key === filter)?.[1]) ?? 'All orders'
  async function exportOrders(format: 'pdf' | 'xlsx') {
    setBusy(true)
    try {
      if (format === 'pdf') await (await import('./pdf')).downloadOrderReport(rows, company, title)
      else await (await import('./orders-xlsx')).downloadOrdersExcel(rows)
    } catch { notify('The order report could not be downloaded.', true) }
    finally { setBusy(false) }
  }
  const now = pakistanDay()
  const anchor = (filter === 'day' && day ? day : filter === 'yesterday' ? addDays(now, -1) : now)
  return <>
    <Heading title="Recent Orders" action={<div className="button-row">
      <button className="btn secondary" disabled={!rows.length || busy} onClick={() => void exportOrders('pdf')}><FileText size={16}/>Export PDF</button>
      <button className="btn secondary" disabled={!rows.length || busy} onClick={() => void exportOrders('xlsx')}><FileSpreadsheet size={16}/>Export Excel</button>
    </div>}>Search by receipt number or customer name. Open a receipt to print it or record a balance payment.</Heading>
    <section className="panel catalog">
      <div className="catalog-tools">
        <label className="search"><Search size={18}/><input type="search" aria-label="Search orders" placeholder="Search ZT number or customer" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <div className="inline-select"><Select label="Order date" value={filter} onValue={v => setFilter(v as DateFilter)}>{filters.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></div>
        {filter === 'day' && <Input label="Choose day" value={day} type="date" onValue={setDay}/>}
        <span className="record-count" aria-live="polite">{rows.length} {rows.length === 1 ? 'order' : 'orders'}</span>
      </div>
      {rows.length ? <table className="records order-records">
        <thead><tr><th>Receipt</th><th>Order date</th><th>Package</th><th>Billed by</th><th>Advance</th><th>Remaining</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{rows.map(o => <tr key={o.id}>
          <td><Link className="text-link" to={'/orders/' + o.id}>{o.id}</Link><strong className="table-customer">{o.quote.customer}</strong></td>
          <td data-label="Order date">{dateText(pakistanDay(o.created))}</td>
          <td data-label="Package">{o.choice} · {o.quote.totalNights} nights</td>
          <td data-label="Billed by">{o.billedBy.name}</td>
          <td data-label="Advance">{moneyPKR(advancePaid(o))}</td>
          <td data-label="Remaining">{moneyPKR(remaining(o))}</td>
          <td data-label="Status"><span className={'status ' + (paymentStatus(o) === 'Paid' ? 'active' : '')}>{paymentStatus(o)}</span></td>
          <td><Link className="btn compact secondary" to={'/orders/' + o.id} aria-label={'Open receipt ' + o.id}>Open</Link></td>
        </tr>)}</tbody>
      </table> : <Empty title={orders.length ? 'No orders match' : 'No orders yet'} action={<Link className="btn secondary" to="/quotes">Open saved quotes</Link>}>
        {orders.length ? 'Try another date or receipt number.' : 'Choose a customer’s package from a saved quotation to create the first bill.'}
      </Empty>}
    </section>
    <div className="office-metrics report-metrics">
      <div className="panel office-metric"><span>Total billed<strong>{moneyPKR(totals.billed.toFixed(2))}</strong></span></div>
      <div className="panel office-metric"><span>Total collected<strong>{moneyPKR(totals.collected.toFixed(2))}</strong></span></div>
      <div className="panel office-metric"><span>Remaining<strong>{moneyPKR(totals.due.toFixed(2))}</strong></span></div>
    </div>
    <OrdersChart orders={rows} title={filter === 'all' ? 'Matching orders in the last 7 days' : title + ' · order count'} anchor={anchor}
      days={filter === 'day' || filter === 'today' || filter === 'yesterday' ? 1 : filter === 'month' ? Number(now.slice(-2)) : 7}/>
  </>
}

export function ReceiptPage({ orders, actor, commit, notify }: { orders: Order[]; actor: Staff; commit: Commit; notify: Notify }) {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [payment, setPayment] = useState(false)
  const [busy, setBusy] = useState(false)
  const order = orders.find(o => o.id === id)
  const printOnOpen = !!location.state?.print && !!order
  useEffect(() => {
    if (!printOnOpen) return
    const timer = window.setTimeout(() => {
      navigate(location.pathname, { replace: true, state: null })
      window.print()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [printOnOpen, location.pathname, navigate])

  if (!order) return <><Heading title="Receipt not found"/><Link className="btn primary" to="/orders">Open Recent Orders</Link></>
  const q = order.quote
  async function download(o: Order) {
    setBusy(true)
    try { await (await import('./pdf')).downloadReceipt(o) }
    catch { notify('The receipt PDF could not be downloaded. Try again or choose Print.', true) }
    finally { setBusy(false) }
  }
  return <div className="saved-quote">
    <Link className="text-link back-link no-print" to="/orders"><ArrowLeft size={17}/>Back to Recent Orders</Link>
    <Heading title={'Receipt ' + order.id} action={+remaining(order) > 0 && <button className="btn primary" onClick={() => setPayment(true)}><Banknote size={16}/>Record payment</button>}>
      {q.customer} · {paymentStatus(order)} · {moneyPKR(remaining(order))} remaining
    </Heading>
    <div className="quote-view">
      <div className="quote-tools no-print">
        <a className="btn whatsapp" href={'https://wa.me/?text=' + encodeURIComponent(receiptText(order))} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/>Share receipt</a>
        <button className="btn secondary" disabled={busy} onClick={() => void download(order)}><Download size={16}/>{busy ? 'Preparing PDF…' : 'Download PDF'}</button>
        <button className="btn secondary" onClick={() => window.print()}><Printer size={16}/>Print receipt</button>
      </div>
      <article className="quote-sheet receipt-sheet" aria-label="Customer receipt">
        <div className="quote-top"><Brand company={q.draft.settings.company}/><span>Booking receipt</span></div>
        <div className="quote-notice">{receiptNotice}</div>
        <div className="quote-reference">
          <div><span className="eyebrow">RECEIPT</span><h2>{order.id}</h2><p>{q.customer}</p></div>
          <div><strong>{order.choice} · {q.totalNights} nights</strong><small>Issued {dateText(pakistanDay(order.created))}</small><small>Billed by {order.billedBy.name}</small></div>
        </div>
        <div className="receipt-travel">
          <strong>{dateText(q.draft.arrival)} – {dateText(q.checkout)}</strong>
          <span>{q.hotels.map(h => h.city + ': ' + h.name).join(' · ')}</span>
          <span>{q.airline} · Quote {q.id}</span>
          <span>Includes {q.includes.join(', ')}</span>
        </div>
        <table className="quote-table"><thead><tr><th>Selected package</th><th>Amount</th></tr></thead><tbody>
          <tr><th scope="row">{order.choice} × {q.draft.pax} travellers</th><td>{moneyPKR(order.total)}</td></tr>
          <tr><th scope="row">Per traveller</th><td>{moneyPKR(order.unitPrice)}</td></tr>
        </tbody></table>
        <dl className="receipt-totals">
          <div><dt>Booking advance</dt><dd>{moneyPKR(advancePaid(order))}</dd></div>
          <div><dt>Total paid</dt><dd>{moneyPKR(paid(order))}</dd></div>
          <div><dt>Remaining balance</dt><dd>{moneyPKR(remaining(order))}</dd></div>
        </dl>
        {!!order.payments.length && <div className="receipt-payments">
          <h3>Payment history</h3>
          {order.payments.map(p => <div key={p.id}><span>{dateText(pakistanDay(p.at))} · {p.by.name}</span><strong>{moneyPKR(p.amount)}</strong></div>)}
        </div>}
      </article>
    </div>
    {payment && <PaymentDialog order={order} actor={actor} commit={commit} close={() => setPayment(false)}/>}
  </div>
}

function PaymentDialog({ order, actor, commit, close }: { order: Order; actor: Staff; commit: Commit; close: () => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!takePayment(order, value, actor, new Date().toISOString())) {
      setError('Enter a payment greater than zero and no more than the amount remaining.')
      return
    }
    commit(s => ({
      ...s, orders: s.orders?.map(o => o.id === order.id ? takePayment(o, value, actor, new Date().toISOString()) ?? o : o)
    }), 'Payment recorded.')
    close()
  }
  return <Dialog title={'Record payment for ' + order.id} close={close}>
    <form onSubmit={submit}>
      <div className="dialog-body form-stack">
        <p>{order.quote.customer} has {moneyPKR(remaining(order))} remaining.</p>
        <Input label="Payment received" prefix="PKR" value={value} inputMode="decimal" onValue={v => { setValue(v.replace(/,/g, '')); setError('') }} error={error}/>
        <button type="button" className="text-link start" onClick={() => setValue(remaining(order))}>Use full remaining balance</button>
      </div>
      <div className="dialog-actions"><button className="btn secondary" type="button" onClick={close}>Cancel</button><button className="btn primary">Save payment</button></div>
    </form>
  </Dialog>
}
