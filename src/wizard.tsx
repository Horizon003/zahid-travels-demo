import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, BedDouble, Building2, CalendarDays, Calculator, Check, ChevronDown, ChevronsUpDown,
  CircleDollarSign, FileText, MapPin, Plus, RefreshCw, Save, Search, Ticket, Users
} from 'lucide-react'
import {
  addDays, amount, calculate, cities, dateText, money, occupancy, rooms, serviceFor, snapshot, stayDetails,
  ticketUnusual, ticketValue, totalNights, validateHotels, validateServices, type Draft, type Hotel, type Kind,
  type Price, type Quote, type State, type Stay
} from './domain'
import { quoteId, refreshDraft } from './repository'
import { Checkbox, Field, focusError, Heading, Input, Notice, Select } from './ui'
import { QuoteSheet, QuoteTools } from './quotes'
import { RoundingSelect, roundingLabels } from './settings'
import type { Ask, Commit, Notify } from './app'

const steps = [
  { name: 'Hotels', icon: Building2, title: 'Select your hotels', next: 'Continue to services' },
  { name: 'Services', icon: Ticket, title: 'Add visa, BRNs and tickets', next: 'Calculate prices' },
  { name: 'Prices', icon: Calculator, title: 'Compare package prices', next: 'Review quotation' },
  { name: 'Quote', icon: FileText, title: 'Review customer quotation', next: 'Save quotation' }
]

type Errors = Record<string, string>
type Patch = (v: Partial<Draft>) => void

function HotelSearch({ label, hotels, value, onValue, error }: {
  label: string; hotels: Hotel[]; value: string; onValue: (id: string) => void; error?: string
}) {
  const id = useId()
  const ref = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(-1)
  const [bounds, setBounds] = useState({ above: false, height: 236 })
  useEffect(() => {
    if (!open) return
    const measure = () => {
      const field = ref.current?.getBoundingClientRect()
      if (!field) return
      const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
      const bottom = document.querySelector('.wizard-actions')?.getBoundingClientRect().top ?? window.innerHeight
      const visibleBottom = window.visualViewport?.height ?? window.innerHeight
      const below = Math.min(visibleBottom, bottom) - field.bottom - 8
      const above = field.top - top - 8
      const placeAbove = below < 236 && above > below
      setBounds({ above: placeAbove, height: Math.max(94, Math.min(236, placeAbove ? above : below)) })
    }
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
    }
  }, [open])
  const selection = hotels.find(h => h.id === value)
  const results = hotels.filter(h => [h.name, h.location, h.city].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const close = () => { setOpen(false); setIndex(-1); setQuery('') }
  const choose = (h: Hotel) => { onValue(h.id); close() }
  const key = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') { if (open) event.preventDefault(); close(); return }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) setOpen(true)
      if (!results.length) return
      const next = event.key === 'ArrowDown' ? Math.min(index + 1, results.length - 1) : index < 0 ? results.length - 1 : Math.max(index - 1, 0)
      setIndex(next)
      requestAnimationFrame(() => document.getElementById(id + '-opt-' + next)?.scrollIntoView({ block: 'nearest' }))
    }
    if (open && event.key === 'Enter') {
      event.preventDefault()
      if (results[index]) choose(results[index])
    }
  }
  return <Field label={label} id={id} error={error}>
    <div className="combo">
      <Search size={17} className="combo-search"/>
      <input id={id} ref={ref} role="combobox" aria-expanded={open} aria-controls={open ? id + '-list' : undefined} aria-autocomplete="list"
        aria-activedescendant={open && index >= 0 ? id + '-opt-' + index : undefined} aria-invalid={!!error}
        aria-describedby={error ? id + '-error' : undefined} placeholder={open ? 'Search by name or location' : 'Choose a hotel'}
        autoComplete="off" value={open ? query : selection?.name ?? ''}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={close}
        onKeyDown={key} onChange={e => { setOpen(true); setQuery(e.target.value); setIndex(-1) }}/>
      <button tabIndex={-1} className="combo-toggle" type="button" aria-label="Show hotel options"
        onMouseDown={e => e.preventDefault()} onClick={() => { if (open) close(); else { ref.current?.focus(); setOpen(true) } }}><ChevronsUpDown size={16}/></button>
      {open && <div className={bounds.above ? "combo-menu above" : "combo-menu"} style={{ maxHeight: bounds.height }}><ul id={id + '-list'} role="listbox" aria-label={label}>
        {results.map((h, i) => <li key={h.id} id={id + '-opt-' + i} role="option" aria-selected={h.id === value}
          className={i === index ? 'focused' : ''} onMouseDown={e => e.preventDefault()} onClick={() => choose(h)}>
          <div><strong>{h.name}</strong><small>{h.location || h.city} · {h.distance} m</small></div>{h.id === value && <Check size={17}/>}
        </li>)}
      </ul>{!results.length && <p role="status">No hotels match your search.</p>}</div>}
    </div>
  </Field>
}

function HotelsStep({ d, patch, errors }: { d: Draft; patch: Patch; errors: Errors }) {
  const updateStay = (index: number, change: Partial<Stay>) => patch({
    stays: d.stays.map((s, i) => i === index ? { ...s, ...change } : s) as Draft['stays']
  })
  return <>
    <section className="panel form-panel">
      <div className="panel-title"><span className="tile-icon"><CalendarDays size={19}/></span><div><h3>Travel dates</h3><p>Set your arrival date and the nights in each city.</p></div></div>
      <div className="form-grid">
        <Input label="Arrival date" type="date" value={d.arrival} error={errors.arrival} onValue={arrival => patch({ arrival })}/>
        <div className="computed-date"><span>Checkout date</span><strong>{dateText(addDays(d.arrival, totalNights(d)))}</strong></div>
      </div>
      {errors.stays && <p className="field-error" tabIndex={-1} data-error-focus>{errors.stays}</p>}
    </section>
    {cities.map((city, i) => {
      const { stay, hotel, from, to, rate, amounts } = stayDetails(d, i)
      const nightsZero = stay.nights !== '' && +stay.nights === 0
      const missingRate = hotel && !rate && from && to && !nightsZero && !stay.override
      return <section className="panel form-panel" key={city}>
        <div className="panel-title"><span className="tile-icon"><Building2 size={19}/></span><div><h3>{city} stay</h3><p>{nightsZero ? 'No accommodation needed.' : `${dateText(from)} – ${dateText(to)}`}</p></div></div>
        <div className="stay-controls">
          {!nightsZero && <HotelSearch label={city + ' hotel'} value={stay.hotelId} error={errors['hotel' + i]}
            hotels={d.hotels.filter(h => h.city === city && h.active)}
            onValue={hotelId => updateStay(i, { hotelId, override: false, reason: '', amounts: ['', '', '', ''] })}/>}
          <Input label={city + ' nights'} value={stay.nights} inputMode="numeric" onValue={nights => updateStay(i, { nights })} error={errors['nights' + i]}/>
        </div>
        {hotel && !nightsZero && <>
          <div className="stay-info"><span><MapPin size={16}/>{hotel.location || 'Location not provided'}</span><span>{hotel.distance} m</span><span>{hotel.category}</span>{hotel.shuttle && <span>Shuttle available</span>}</div>
          {missingRate && <div tabIndex={-1} data-error-focus={errors['rate' + i] ? true : undefined}>
            <Notice kind="warning">No single rate covers this stay. Change dates or enter a manual demo rate.</Notice>
          </div>}
          {amounts?.every(v => amount(v)) && <div className="stay-rates">
            <span>{stay.override ? 'Manual demo rates' : 'Catalog rates'} · SAR per night</span>
            <div className="rate-inline">{rooms.map((r, j) => <span key={r}><small>{r} / {j ? 'room' : 'bed'}</small><strong>{money(amounts[j])}</strong></span>)}</div>
          </div>}
          <Checkbox label="Use a manual demo rate" checked={stay.override} onValue={override => updateStay(i, { override, amounts: rate?.amounts ?? stay.amounts })}/>
          {stay.override && <div className="override form-stack">
            <Input label={city + ' override reason'} value={stay.reason} onValue={reason => updateStay(i, { reason })} error={errors['reason' + i]} maxLength={160}/>
            <div className="form-grid">{rooms.map((room, j) => <Input key={room} label={room + (j ? ' per room per night' : ' per bed per night')} prefix="SAR" inputMode="decimal"
              value={stay.amounts[j]} error={errors['override' + i + j]} onValue={v => {
                const values = [...stay.amounts] as Stay['amounts']
                values[j] = v
                updateStay(i, { amounts: values })
              }}/>)}</div>
          </div>}
        </>}
      </section>
    })}
  </>
}

function ServiceSelect({ label, kind, draft, value, set, error }: {
  label: string; kind: Kind; draft: Draft; value: string; set: (v: string) => void; error?: string
}) {
  return <Select label={label} value={value} onValue={set} error={error}>
    <option value="">{kind === 'Airline' ? 'Choose an airline' : kind === 'Visa' ? 'No visa' : 'No BRNs'}</option>
    {value && !serviceFor(draft, kind) && <option value={value} disabled>Previously selected service is unavailable</option>}
    {draft.catalog.filter(s => s.kind === kind && s.active).map(s => <option value={s.id} key={s.id}>
      {s.name} · {s.currency} {money(s.amount)} / {s.basis}
    </option>)}
  </Select>
}
function ServicesStep({ d, patch, errors }: { d: Draft; patch: Patch; errors: Errors }) {
  const [ticketEdit, setTicketEdit] = useState<string | null>(null)
  const ticket = ticketValue(d)
  const displayTicket = ticketEdit ?? ((d.ticketManual && !amount(ticket)) || !ticket ? ticket : money(ticket))
  return <>
    <section className="panel form-panel">
      <div className="panel-title"><span className="tile-icon"><Ticket size={19}/></span><div><h3>Visa and airline services</h3><p>Choose charges from the draft’s rate catalog.</p></div></div>
      <div className="form-grid">
        <ServiceSelect label="Visa category" kind="Visa" draft={d} value={d.visaId} set={visaId => patch({ visaId })} error={errors.visa}/>
        <ServiceSelect label="BRNs / service charges" kind="BRNs" draft={d} value={d.brnId} set={brnId => patch({ brnId })} error={errors.brns}/>
      </div>
      <Checkbox label="Ticket not included" checked={d.noTicket} onValue={noTicket => patch({ noTicket, ticketConfirmed: '' })}/>
      {!d.noTicket && <>
        <div className="form-grid">
          <ServiceSelect label="Airline" kind="Airline" draft={d} value={d.airlineId} set={airlineId => patch({ airlineId, ticketManual: false, ticket: '', ticketConfirmed: '' })} error={errors.airline}/>
          <Input label="Ticket price per person" prefix="PKR" inputMode="decimal" value={displayTicket} onFocus={e => setTicketEdit(e.currentTarget.value)} onBlur={() => setTicketEdit(null)}
            onValue={v => {
              setTicketEdit(v)
              patch({ ticket: v.replace(/,/g, ''), ticketManual: true, ticketConfirmed: '' })
            }} error={errors.ticket}
            hint={d.ticketManual ? 'Manual price override' : 'Calculated from the selected airline rate'}/>
        </div>
        {d.ticketManual && <button className="text-link start" onClick={() => patch({ ticketManual: false, ticket: '', ticketConfirmed: '' })}>Use catalog ticket price</button>}
        {ticketUnusual(d) && <Notice kind="warning">Please check the ticket amount. PKR {money(ticket)} {d.ticketConfirmed === ticket
          ? 'was confirmed for this draft.' : 'is outside the demo range of PKR 30,000 to 500,000 and requires confirmation.'}</Notice>}
      </>}
    </section>
    <section className="panel form-panel">
      <div className="panel-title"><span className="tile-icon"><CircleDollarSign size={19}/></span><div><h3>Pricing inputs</h3><p>Set the group size, exchange rate and optional charges.</p></div></div>
      <div className="form-grid">
        <Input label="Travellers (pax)" value={d.pax} onValue={pax => patch({ pax, ticketConfirmed: '' })} error={errors.pax} inputMode="numeric"/>
        <Input label="Exchange rate (PKR per SAR)" prefix="PKR" value={d.exchange} onValue={exchange => patch({ exchange, ticketConfirmed: '' })} error={errors.exchange} inputMode="decimal"/>
        <Input label="Transport or service fee" prefix="PKR" value={d.extras} onValue={extras => patch({ extras })} error={errors.extras} inputMode="decimal"/>
        <Select label="Fee basis" value={d.extraBasis} onValue={v => patch({ extraBasis: v as Draft['extraBasis'] })}><option value="person">Per person</option><option value="group">Per group</option></Select>
        <Input label="Internal margin per person" prefix="PKR" value={d.margin} onValue={margin => patch({ margin })} error={errors.margin} inputMode="decimal"/>
      </div>
    </section>
  </>
}

function Summary({ d, prices }: { d: Draft; prices: Price[] | null }) {
  const duration = totalNights(d)
  const validRate = amount(d.exchange, .000001, 1_000_000)
  return <aside className="summary panel">
    <details open>
      <summary><span className="tile-icon"><FileText size={18}/></span><strong>Package summary</strong><ChevronDown className="summary-arrow" size={17}/></summary>
      <div className="summary-body">
        <div className="summary-main"><CalendarDays size={18}/><div><strong>{duration} nights</strong><small>{dateText(d.arrival)} – {dateText(addDays(d.arrival, duration))}</small></div></div>
        {cities.map((city, i) => {
          const { hotel, stay } = stayDetails(d, i)
          return <div className="summary-place" key={city}><div><strong>{city}</strong><small>{+stay.nights === 0 ? 'No stay' : hotel?.name ?? 'Choose a hotel'}</small></div><span>{/^\d+$/.test(stay.nights) ? stay.nights : '—'} n</span></div>
        })}
        <div className="summary-facts"><span><Users size={16}/>Travellers <strong>{d.pax || '—'}</strong></span>
          <span><CircleDollarSign size={16}/>1 SAR <strong>{validRate ? d.exchange + ' PKR' : '—'}</strong></span></div>
        {prices && <div className="summary-prices"><span>Estimates per person</span>{rooms.map((r, i) => <div key={r}><span>{r}</span><strong>PKR {money(prices[i].amount)}</strong></div>)}</div>}
      </div>
    </details>
  </aside>
}

function PricesStep({ d, prices, patch, changeStep }: { d: Draft; prices: Price[]; patch: Patch; changeStep: (i: number) => void }) {
  const mismatches = rooms.filter((_, i) => +d.pax % occupancy[i])
  return <>
    <div className="price-tools"><p><strong>{totalNights(d)} nights</strong> · {d.pax} travellers · {d.exchange} PKR/SAR</p>
      <RoundingSelect value={d.rounding} change={rounding => patch({ rounding })}/></div>
    <div className="price-grid" aria-live="polite">
      {rooms.map((room, i) => <section className="price-card panel" key={room}>
        <div className="price-category"><span className="tile-icon"><BedDouble size={18}/></span><h3>{room}</h3></div>
        <div className="price-value"><small>PKR</small>{money(prices[i].amount)}</div><p>Per person</p>
        <div className="group-price"><span>Group estimate</span><strong>PKR {money(prices[i].group)}</strong></div>
      </section>)}
    </div>
    {mismatches.length > 0 && <Notice kind="warning">The group size does not divide evenly into {mismatches.join(', ')} rooms. Group estimates only multiply the per-person price and do not allocate rooms.</Notice>}
    <section className="panel form-panel">
      <div className="panel-title"><span className="tile-icon"><Calculator size={19}/></span><div><h3>Calculation details</h3>
        <p>{d.noTicket ? 'Airline ticket excluded' : 'Includes ticket at PKR ' + money(ticketValue(d)) + ' per person'} · {roundingLabels[d.rounding]}</p></div></div>
      <div className="button-row"><button className="btn secondary" onClick={() => changeStep(0)}>Edit hotel inputs</button><button className="btn secondary" onClick={() => changeStep(1)}>Edit service inputs</button></div>
      <div className="breakdowns">{rooms.map((r, i) => <details key={r}><summary>{r} breakdown <ChevronDown size={16}/></summary>
        <dl>{cities.map((c, j) => <div key={c}><dt>{c} accommodation per person</dt><dd>SAR {money(prices[i].staySAR[j])}</dd></div>)}
          <div><dt>Visa and BRN charges billed in SAR</dt><dd>SAR {money(prices[i].serviceSAR)}</dd></div>
          <div><dt>SAR conversion applied</dt><dd>{d.exchange} PKR/SAR</dd></div>
          <div><dt>PKR services and extras per person</dt><dd>PKR {money(prices[i].pkrExtras)}</dd></div>
          <div><dt>Airline ticket per person</dt><dd>PKR {money(prices[i].ticketPKR)}</dd></div>
          <div><dt>Internal margin per person</dt><dd>PKR {money(prices[i].margin)}</dd></div></dl>
      </details>)}</div>
    </section>
  </>
}

export function Wizard({ data, commit, ask, notify, start, sample, fresh }: {
  data: State; commit: Commit; ask: Ask; notify: Notify; start: () => void; sample: () => void; fresh: () => void
}) {
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(false)
  const [issued] = useState(() => new Date().toISOString())
  const d = data.draft
  if (!d) return <>
    <Heading title="New Umrah package">Start with your own itinerary or use the 20-night sample.</Heading>
    <section className="panel form-panel start-draft"><span className="tile-icon"><Building2 size={20}/></span><h2>Choose how to start</h2>
      <div className="button-row"><button className="btn primary" onClick={start}><Plus size={17}/>Start draft</button>
        <button className="btn secondary" onClick={sample}>Try the sample package</button></div>
    </section>
  </>
  const hotelErrors = validateHotels(d)
  const serviceErrors = validateServices(d)
  const prices = calculate(d)
  const preview = d.step === 3 ? snapshot(d, quoteId(data.nextQuote), issued) : null
  const patch: Patch = v => commit(s => ({ ...s, draft: { ...s.draft!, ...v } }))
  const go = (step: number, fields: Partial<Draft> = {}) => {
    patch({ ...fields, step, reached: Math.max(d.reached, step) })
    setAttempt(false)
    window.scrollTo(0, 0)
    requestAnimationFrame(() => document.getElementById('step-title')?.focus({ preventScroll: true }))
  }
  const advance = (target: number) => {
    if (target < 1) { go(target); return }
    if (Object.keys(hotelErrors).length) {
      if (d.step !== 0) go(0)
      setAttempt(true)
      focusError()
      return
    }
    if (target > 1 && Object.keys(serviceErrors).length) {
      if (d.step !== 1) go(1)
      setAttempt(true)
      focusError()
      return
    }
    if (target > 1 && ticketUnusual(d) && d.ticketConfirmed !== ticketValue(d)) {
      const value = ticketValue(d)
      ask({
        title: 'Please check the ticket amount',
        body: 'The ticket price is PKR ' + money(value) + ' per person, outside the usual range for this demo. Confirm it or return to correct the amount.',
        label: 'Confirm ticket amount',
        action: () => go(target, { ticketConfirmed: value })
      })
      return
    }
    go(target)
  }
  const save = () => {
    if (!preview) return
    const q: Quote = { id: preview.id, status: 'Saved', snapshot: preview, version: 1 }
    commit(s => ({ ...s, draft: null, quotes: [q, ...s.quotes], nextQuote: s.nextQuote + 1 }), 'Your quotation is saved on this browser.')
    navigate('/quotes/' + q.id)
  }
  const refresh = () => ask({
    title: 'Refresh catalog rates?', body: 'Load current hotel and service records, plus the default exchange rate, margin and rounding. Manual hotel and ticket overrides will be kept.',
    label: 'Refresh rates', action: () => { commit(s => ({ ...s, draft: refreshDraft(s.draft!, s) }), 'Draft rates refreshed.'); setAttempt(false) }
  })
  const draftAction = <div className="button-row draft-top-actions">
    <button className="btn secondary" onClick={refresh}><RefreshCw size={16}/>Refresh rates</button>
    <button className="btn secondary" onClick={fresh}><Plus size={16}/>Start fresh</button>
  </div>
  return <div className="wizard">
    <Heading title="New Umrah package" action={draftAction}>
      {d.duplicatedFrom ? 'Draft duplicated from ' + d.duplicatedFrom + '. Original rates are retained.' : 'Build your itinerary and prepare a customer quotation.'}
    </Heading>
    <nav className="stepper panel" aria-label="Package steps">
      {steps.map(({ name, icon: Icon }, i) => <button className={d.step === i ? 'current' : i < d.step ? 'complete' : ''} key={name}
        disabled={i > d.reached} aria-current={d.step === i ? 'step' : undefined} onClick={() => i <= d.step ? go(i) : advance(i)}>
        <span>{i < d.step ? <Check size={17}/> : <Icon size={17}/>}</span><strong>{name}</strong>
      </button>)}
    </nav>
    <div className="step-heading"><span className="eyebrow">STEP {d.step + 1} OF 4</span><h2 id="step-title" tabIndex={-1}>{steps[d.step].title}</h2></div>
    <div className={'wizard-layout' + (d.step >= 2 ? ' full-step' : '')}>
      <div className="wizard-content">
        {d.step === 0 && <HotelsStep d={d} patch={patch} errors={attempt ? hotelErrors : {}}/>}
        {d.step === 1 && <ServicesStep d={d} patch={patch} errors={attempt ? serviceErrors : {}}/>}
        {d.step === 2 && prices && <PricesStep d={d} prices={prices} patch={patch} changeStep={go}/>}
        {d.step >= 2 && !prices && <Notice kind="error">Review the hotel and service inputs before continuing.</Notice>}
        {d.step === 3 && preview && <>
          <section className="panel form-panel no-print">
            <Input label="Customer name (optional)" value={d.customer} onValue={customer => patch({ customer })} placeholder="Sample customer" maxLength={90}/>
            <div className="form-grid">
              <label className="field">Additional inclusions (one per line)<textarea rows={3} value={d.inclusions} onChange={e => patch({ inclusions: e.target.value })} maxLength={450}/></label>
              <label className="field">Exclusions (one per line)<textarea rows={3} value={d.exclusions} onChange={e => patch({ exclusions: e.target.value })} maxLength={450}/></label>
            </div>
          </section>
          <QuoteTools quote={preview} notify={notify}/>
          <QuoteSheet quote={preview}/>
        </>}
      </div>
      {d.step < 2 && <Summary d={d} prices={prices}/>}
    </div>
    <div className="wizard-actions no-print">
      <div className="button-row">
        {d.step > 0 && <button className="btn secondary" onClick={() => go(d.step - 1)}><ArrowLeft size={17}/>Back</button>}
        <button className="btn secondary save-draft" onClick={() => commit(s => s, 'Draft saved on this browser.')}><Save size={16}/>Save draft</button>
      </div>
      <button className="btn primary" disabled={d.step === 3 && !preview}
        onClick={() => d.step === 3 ? save() : advance(d.step + 1)}>{steps[d.step].next}{d.step === 3 ? <Save size={17}/> : <ArrowRight size={17}/>}</button>
    </div>
  </div>
}
