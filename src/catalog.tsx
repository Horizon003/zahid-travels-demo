import { useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Archive, ArchiveRestore, Building2, MapPin, Pencil, Plus, Search, Ticket, Trash2 } from 'lucide-react'
import { amount, cities, dateText, hotelErrors, kinds, money, rooms, uid, type City, type Hotel, type Kind, type Service, type State } from './domain'
import { sampleArrival } from './repository'
import { Checkbox, Dialog, Empty, Field, focusError, Heading, Input, Select, Status } from './ui'
import type { Ask, Commit } from './app'

type CatalogProps = { data: State; commit: Commit; ask: Ask }
const matches = (needle: string, ...parts: string[]) => parts.join(' ').toLowerCase().includes(needle.trim().toLowerCase())
const statusMatch = (v: string, active: boolean) => v === 'all' || active === (v === 'active')

function CatalogTools({ value, onValue, status, onStatus, label, count, clear }: {
  value: string; onValue: (value: string) => void; status: string; onStatus: (v: string) => void; label: string; count: number; clear: () => void
}) {
  return <div className="catalog-tools">
    <label className="search"><Search size={18}/><input type="search" aria-label={label} placeholder={label} value={value} onChange={e => onValue(e.target.value)}/></label>
    <div className="inline-select"><Select label="Status" value={status} onValue={onStatus}><option value="active">Active</option><option value="archived">Archived</option><option value="all">All statuses</option></Select></div>
    <span className="record-count" aria-live="polite">{count} {count === 1 ? 'record' : 'records'}</span>
    {(value || status !== 'active') && <button className="text-link" onClick={clear}>Clear filters</button>}
  </div>
}
function Tabs<T extends string>({ values, selected, onValue, title }: { values: readonly T[]; selected: T; onValue: (v: T) => void; title: string }) {
  return <div className="tabs" role="group" aria-label={title}>
    {values.map(v => <button type="button" key={v} aria-pressed={v === selected} onClick={() => onValue(v)}>{v}</button>)}
  </div>
}
function RecordActions({ name, active, edit, archive, remove }: { name: string; active: boolean; edit: () => void; archive: () => void; remove?: () => void }) {
  const Icon = active ? Archive : ArchiveRestore
  return <div className="record-actions">
    <button className="btn compact secondary" aria-label={'Edit ' + name} onClick={edit}><Pencil size={15}/>Edit</button>
    <button className="icon-btn bordered" aria-label={(active ? 'Archive ' : 'Restore ') + name} title={active ? 'Archive' : 'Restore'} onClick={archive}><Icon size={17}/></button>
    {remove && <button className="icon-btn bordered reset" aria-label={'Delete ' + name} title="Delete archived record" onClick={remove}><Trash2 size={16}/></button>}
  </div>
}
function RecordEmpty({ filtered, clear, children }: { filtered: boolean; clear: () => void; children: ReactNode }) {
  return <Empty title={filtered ? 'No matching records' : 'No records in this view'}
    action={filtered && <button className="btn secondary" onClick={clear}>Clear filters</button>}>{children}</Empty>
}

const newPeriod = () => ({ id: uid(), from: '2026-12-01', to: '2028-01-01', amounts: ['', '', '', ''] as Hotel['rates'][number]['amounts'] })
export function Hotels({ data, commit, ask }: CatalogProps) {
  const [params, setParams] = useSearchParams()
  const city: City = params.get('city') === 'Madinah' ? 'Madinah' : 'Makkah'
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('active')
  const [editing, setEditing] = useState<Hotel | null>(null)
  const [isNew, setIsNew] = useState(false)
  const clear = () => { setQuery(''); setStatus('active') }
  const rows = data.hotels.filter(h => h.city === city && statusMatch(status, h.active) && matches(query, h.name, h.location, h.category))
  const add = () => {
    setIsNew(true)
    setEditing({ id: uid(), city, name: '', location: '', distance: '', category: 'Standard', shuttle: false, active: true, rates: [newPeriod()] })
  }
  const store = (h: Hotel) => {
    commit(s => ({ ...s, hotels: isNew ? [...s.hotels, h] : s.hotels.map(old => old.id === h.id ? h : old) }), isNew ? 'Hotel added to the catalog.' : 'Hotel record updated.')
    setParams({ city: h.city })
    setStatus(h.active ? 'active' : 'archived')
    setQuery('')
    setEditing(null)
  }
  const archive = (h: Hotel) => ask({
    title: (h.active ? 'Archive ' : 'Restore ') + h.name + '?',
    body: h.active ? 'This hotel will disappear from new package selections. Existing drafts and quotations keep their saved details.' : 'This hotel will be available in new drafts.',
    label: h.active ? 'Archive hotel' : 'Restore hotel',
    action: () => commit(s => ({ ...s, hotels: s.hotels.map(old => old.id === h.id ? { ...old, active: !old.active } : old) }),
      h.active ? 'Hotel archived. You can restore it from the archived filter.' : 'Hotel restored.')
  })
  const linkedHotel = (h: Hotel) =>
    data.quotes.some(q => q.snapshot.draft.stays.some(stay => stay.hotelId === h.id)) ||
    data.orders?.some(o => o.quote.draft.stays.some(stay => stay.hotelId === h.id)) ||
    Object.values(data.drafts ?? {}).some(draft => draft?.stays.some(stay => stay.hotelId === h.id))
  const remove = (h: Hotel) => ask({
    title: 'Delete archived hotel?',
    body: h.name + ' will be permanently removed from this browser’s catalog.',
    label: 'Delete hotel', destructive: true,
    action: () => commit(s => ({ ...s, hotels: s.hotels.filter(old => old.id !== h.id) }), 'Hotel deleted.')
  })
  return <>
    <Heading title="Hotel records" action={<button className="btn primary" onClick={add}><Plus size={18}/>Add hotel</button>}>
      Manage accommodation and seasonal rates for Makkah and Madinah.
    </Heading>
    <section className="panel catalog">
      <Tabs values={cities} selected={city} onValue={v => setParams({ city: v })} title="Hotel city"/>
      <CatalogTools value={query} onValue={setQuery} status={status} onStatus={setStatus} label="Search hotels" count={rows.length} clear={clear}/>
      {rows.length ? <table className="records hotel-records">
        <thead><tr><th>Hotel</th><th>Distance</th><th>Nightly rates · SAR</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(h => {
          const r = h.rates.find(r => r.from <= sampleArrival && r.to > sampleArrival) ?? [...h.rates].sort((a, b) => b.from.localeCompare(a.from))[0]
          return <tr key={h.id}>
            <td><div className="record-title"><span className="tile-icon"><Building2 size={18}/></span><div><strong>{h.name}</strong><small>{h.location || 'Location not provided'} · {h.category}</small></div></div></td>
            <td data-label="Distance"><span className="inline"><MapPin size={15}/>{money(h.distance)} m</span>{h.shuttle && <small>Shuttle available</small>}</td>
            <td data-label="Nightly rates"><div className="rate-inline">{rooms.map((room, i) => <span key={room}><small>{room}</small><strong>{money(r.amounts[i])}</strong></span>)}<span><small>Single</small><strong>{money(r.single || r.amounts[3])}</strong></span></div>
              <small>{dateText(r.from)} to {dateText(r.to)} (end excluded){h.rates.length > 1 && ' · ' + h.rates.length + ' periods'}</small></td>
            <td data-label="Status"><Status active={h.active}/></td>
            <td><RecordActions name={h.name} active={h.active} edit={() => { setIsNew(false); setEditing(structuredClone(h)) }} archive={() => archive(h)}
              remove={!h.active && !linkedHotel(h) ? () => remove(h) : undefined}/></td>
          </tr>
        })}</tbody>
      </table> : <RecordEmpty filtered={!!query || status !== 'active'} clear={clear}>Change your filters or add a hotel to this city.</RecordEmpty>}
    </section>
    {editing && <HotelEditor item={editing} isNew={isNew} save={store} close={() => setEditing(null)} ask={ask}/>}
  </>
}

function HotelEditor({ item, isNew, save, close, ask }: { item: Hotel; isNew: boolean; save: (h: Hotel) => void; close: () => void; ask: Ask }) {
  const [hotel, setHotel] = useState(item)
  const [attempt, setAttempt] = useState(false)
  const errors = attempt ? hotelErrors(hotel) : {}
  const set = (patch: Partial<Hotel>) => setHotel(h => ({ ...h, ...patch }))
  const period = (i: number, patch: Partial<Hotel['rates'][number]>) => setHotel(h => ({
    ...h, rates: h.rates.map((r, j) => j === i ? { ...r, ...patch } : r)
  }))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (Object.keys(hotelErrors(hotel)).length) { setAttempt(true); focusError(); return }
    const action = () => save({ ...hotel, name: hotel.name.trim(), location: hotel.location.trim() })
    if (item.active && !hotel.active && !isNew) ask({ title: 'Archive this hotel?', body: 'New drafts will no longer offer this hotel.', label: 'Archive hotel', action })
    else action()
  }
  return <Dialog title={isNew ? 'Add hotel' : 'Edit hotel'} close={close} wide>
    <form noValidate onSubmit={submit}>
      <div className="dialog-body form-stack">
        <div className="form-grid">
          <Input label="Hotel name" value={hotel.name} onValue={name => set({ name })} error={errors.name} maxLength={100}/>
          <Select label="City" value={hotel.city} onValue={v => set({ city: v as City })}>{cities.map(c => <option key={c}>{c}</option>)}</Select>
          <Input label="Location" value={hotel.location} onValue={location => set({ location })} maxLength={100}/>
          <Input label="Distance (metres)" value={hotel.distance} onValue={distance => set({ distance })} inputMode="numeric" error={errors.distance}/>
          <Select label="Category" value={hotel.category} onValue={category => set({ category })}>{['Economy','Standard','Comfort','Premium'].map(c => <option key={c}>{c}</option>)}</Select>
          <div className="check-pair"><Checkbox label="Shuttle available" checked={hotel.shuttle} onValue={shuttle => set({ shuttle })}/><Checkbox label="Active record" checked={hotel.active} onValue={active => set({ active })}/></div>
        </div>
        <div className="subheading"><h3>Rate periods</h3><p>Rates apply from the start date through the night before the end date.</p></div>
        {hotel.rates.map((r, i) => <fieldset className="rate-group" key={r.id}><legend>Rate period {i + 1}</legend>
          <div className="form-grid">
            <Input label="Start date" type="date" value={r.from} onValue={from => period(i, { from })} error={errors['range' + i]}/>
            <Input label="End date (exclusive)" type="date" value={r.to} onValue={to => period(i, { to })}/>
            {rooms.map((room, j) => <Input key={room} label={room + (j ? ' per room' : ' per bed')} prefix="SAR" inputMode="decimal"
              value={r.amounts[j]} error={errors['rate' + i + j]} onValue={v => {
                const amounts = [...r.amounts] as typeof r.amounts
                amounts[j] = v
                period(i, { amounts })
              }}/>)}
            <Input label="Single per room (optional)" prefix="SAR" inputMode="decimal" value={r.single ?? ''}
              hint="Uses the full Double room rate if left blank." error={errors['single' + i]} onValue={single => period(i, { single })}/>
          </div>
          {hotel.rates.length > 1 && <button type="button" className="text-link remove-rate" onClick={() => set({ rates: hotel.rates.filter(x => x.id !== r.id) })}><Trash2 size={16}/>Remove period</button>}
        </fieldset>)}
        <button className="btn secondary" type="button" onClick={() => set({ rates: [...hotel.rates, { ...newPeriod(), from: hotel.rates.at(-1)?.to ?? '', to: '' }] })}><Plus size={17}/>Add rate period</button>
      </div>
      <div className="dialog-actions"><button type="button" className="btn secondary" onClick={close}>Cancel</button><button className="btn primary" type="submit">Save hotel</button></div>
    </form>
  </Dialog>
}

export function Services({ data, commit, ask }: CatalogProps) {
  const [kind, setKind] = useState<Kind>('Visa')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('active')
  const [editing, setEditing] = useState<Service | null>(null)
  const [isNew, setIsNew] = useState(false)
  const rows = data.services.filter(s => s.kind === kind && statusMatch(status, s.active) && matches(query, s.name, s.currency, s.basis))
  const clear = () => { setQuery(''); setStatus('active') }
  const archive = (s: Service) => ask({
    title: (s.active ? 'Archive ' : 'Restore ') + s.name + '?',
    body: s.active ? 'This service will disappear from new draft selections. Saved quotations keep their original services.' : 'This service will be available in new drafts.',
    label: s.active ? 'Archive service' : 'Restore service',
    action: () => commit(data => ({ ...data, services: data.services.map(old => old.id === s.id ? { ...old, active: !old.active } : old) }),
      s.active ? 'Service archived. You can restore it from the archived filter.' : 'Service restored.')
  })
  return <>
    <Heading title="Service rates" action={<button className="btn primary" onClick={() => {
      setIsNew(true); setEditing({ id: uid(), name: '', kind, amount: '', currency: kind === 'Airline' ? 'PKR' : 'SAR', basis: 'person', active: true })
    }}><Plus size={18}/>Add service</button>}>Manage approved visa, BRN, airline ticket and transport rates.</Heading>
    <section className="panel catalog">
      <Tabs values={kinds} selected={kind} onValue={setKind} title="Service category"/>
      <CatalogTools value={query} onValue={setQuery} status={status} onStatus={setStatus} label="Search services" count={rows.length} clear={clear}/>
      {rows.length ? <table className="records">
        <thead><tr><th>Service</th><th>Amount</th><th>Pricing basis</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(s => <tr key={s.id}>
          <td><div className="record-title"><span className="tile-icon"><Ticket size={18}/></span><strong>{s.name}</strong></div></td>
          <td data-label="Amount"><strong>{s.currency} {money(s.amount)}</strong></td>
          <td data-label="Pricing basis">Per {s.basis}</td><td data-label="Status"><Status active={s.active}/></td>
          <td><RecordActions name={s.name} active={s.active} edit={() => { setIsNew(false); setEditing({ ...s }) }} archive={() => archive(s)}/></td>
        </tr>)}</tbody>
      </table> : <RecordEmpty filtered={!!query || status !== 'active'} clear={clear}>Change your filters or add a service in this category.</RecordEmpty>}
    </section>
    {editing && <ServiceEditor item={editing} isNew={isNew} close={() => setEditing(null)} ask={ask} save={s => {
      commit(data => ({ ...data, services: isNew ? [...data.services, s] : data.services.map(old => old.id === s.id ? s : old) }),
        isNew ? 'Service added to the catalog.' : 'Service record updated.')
      setKind(s.kind); setStatus(s.active ? 'active' : 'archived'); setQuery(''); setEditing(null)
    }}/>}
  </>
}

function ServiceEditor({ item, isNew, close, save, ask }: {
  item: Service; isNew: boolean; close: () => void; save: (s: Service) => void; ask: Ask
}) {
  const [s, setService] = useState(item)
  const [attempt, setAttempt] = useState(false)
  const set = (patch: Partial<Service>) => setService(old => ({ ...old, ...patch }))
  const nameError = s.name.trim() ? '' : 'Enter a service name.'
  const amountError = amount(s.amount, s.kind === 'Airline' ? 0.000001 : 0) ? '' : s.kind === 'Airline' ? 'Enter a positive ticket amount.' : 'Enter a nonnegative amount.'
  return <Dialog title={isNew ? 'Add service' : 'Edit service'} close={close}>
    <form noValidate onSubmit={e => {
      e.preventDefault()
      if (nameError || amountError) { setAttempt(true); focusError(); return }
      const action = () => save({ ...s, name: s.name.trim() })
      if (item.active && !s.active && !isNew) ask({ title: 'Archive this service?', body: 'New drafts will no longer offer this service.', label: 'Archive service', action })
      else action()
    }}>
      <div className="dialog-body form-stack">
        <Input label="Service name" value={s.name} onValue={name => set({ name })} error={attempt ? nameError : ''} maxLength={100}/>
        <div className="form-grid">
          <Select label="Type" value={s.kind} onValue={v => set({ kind: v as Kind })}>{kinds.map(k => <option key={k}>{k}</option>)}</Select>
          <Select label="Currency" value={s.currency} onValue={v => set({ currency: v as Service['currency'] })}><option>SAR</option><option>PKR</option></Select>
          <Input label="Amount" prefix={s.currency} inputMode="decimal" value={s.amount} onValue={v => set({ amount: v })} error={attempt ? amountError : ''}/>
          <Select label="Pricing basis" value={s.basis} onValue={v => set({ basis: v as Service['basis'] })}><option value="person">Per person</option><option value="group">Per group</option></Select>
        </div>
        <Field label="Availability"><Checkbox label="Active record" checked={s.active} onValue={active => set({ active })}/></Field>
      </div>
      <div className="dialog-actions"><button type="button" className="btn secondary" onClick={close}>Cancel</button><button className="btn primary">Save service</button></div>
    </form>
  </Dialog>
}
