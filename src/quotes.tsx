import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Archive, ArchiveRestore, ArrowLeft, ChevronDown, Copy, Download, FileText, MessageCircle, Plus, Printer, Search, Share2, Trash2 } from 'lucide-react'
import { dateText, demoNotice, money, type Quote, type Snapshot } from './domain'
import { quoteText } from './quote-text'
import { packagesFor, type Order } from './office'
import { Brand, Dialog, Empty, Heading, Select, Status } from './ui'
import type { Ask, Commit, Notify } from './app'

export function QuoteSheet({ quote: q }: { quote: Snapshot }) {
  const settings = q.draft.settings
  return <article className="quote-sheet" aria-label="Customer quotation">
    <div className="quote-top"><Brand company={settings.company}/><span>Umrah package quotation</span></div>
    <div className="quote-notice">{demoNotice}</div>
    <div className="quote-reference">
      <div><span className="eyebrow">QUOTATION</span><h2>{q.id}</h2><p>{q.customer}</p></div>
      <div><strong>{q.totalNights} nights</strong><small>{dateText(q.draft.arrival)} – {dateText(q.checkout)}</small><small>Issued {dateText(q.created.slice(0, 10))}</small></div>
    </div>
    <div className="quote-hotels">
      {q.hotels.map(h => <div key={h.city}><h3>{h.city} · {h.nights} nights</h3><strong>{h.name}</strong>
        <p>{h.distance} m · {dateText(h.from)} – {dateText(h.to)}</p></div>)}
    </div>
    <p className="quote-airline"><strong>Airline</strong><span>{q.airline}</span></p>
    <table className="quote-table"><thead><tr><th>Room category</th><th>Price per person</th></tr></thead>
      <tbody>{packagesFor(q).map(({ name, price }) => <tr key={name}><th scope="row">{name}</th><td>PKR {money(price.amount)}</td></tr>)}</tbody>
    </table>
    <div className="quote-terms">
      <div><h3>Included</h3><p>{q.includes.join(' · ')}</p></div>
      <div><h3>Excluded</h3><p>{q.excludes.length ? q.excludes.join(' · ') : 'None listed'}</p></div>
    </div>
    <footer className="quote-footer">Valid through {dateText(q.validUntil)}. Subject to availability.
      {(settings.email || settings.phone) && <div>{[settings.email, settings.phone].filter(Boolean).join(' · ')}</div>}
    </footer>
  </article>
}

export function QuoteTools({ quote, notify, saved = false }: { quote: Snapshot; notify: Notify; saved?: boolean }) {
  const [manual, setManual] = useState(false)
  const [busy, setBusy] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(quoteText(quote)); notify('Quotation text copied.') }
    catch { setManual(true) }
  }
  const share = async () => {
    if (!navigator.share) { await copy(); return }
    try { await navigator.share({ title: quote.id, text: quoteText(quote) }) }
    catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) await copy() }
  }
  const download = async () => {
    setBusy(true)
    try { const { downloadPdf } = await import('./pdf'); await downloadPdf(quote) }
    catch { notify('PDF could not be downloaded. Please try again or use Print.', true) }
    finally { setBusy(false) }
  }
  const sharingActions = <>
    <button className="btn secondary" onClick={() => window.print()}><Printer size={17}/>Print</button>
    <button className="btn secondary" onClick={copy}><Copy size={17}/>Copy text</button>
    <button className="btn secondary" onClick={share}><Share2 size={17}/>Share</button>
  </>
  return <div className="quote-tools no-print">
    <button className={'btn ' + (saved ? 'primary' : 'secondary')} onClick={download} disabled={busy}><Download size={17}/>{busy ? 'Preparing PDF…' : 'Download PDF'}</button>
    {saved ? <>
      <a className="btn whatsapp" href={'https://wa.me/?text=' + encodeURIComponent(quoteText(quote))}
        target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/>Open WhatsApp</a>
      <details className="field-disclosure quote-extra">
        <summary>More sharing options <ChevronDown size={16}/></summary>
        <div className="disclosure-body button-row">{sharingActions}</div>
      </details>
    </> : sharingActions}
    {manual && <Dialog title="Copy quotation text" close={() => setManual(false)}>
      <div className="dialog-body form-stack"><p>Copy the selected text and paste it into your preferred app.</p>
        <textarea aria-label="Quotation text" readOnly value={quoteText(quote)} rows={9} autoFocus onFocus={e => e.currentTarget.select()}/></div>
      <div className="dialog-actions"><button className="btn secondary" onClick={() => setManual(false)}>Done</button></div>
    </Dialog>}
  </div>
}

function archiveQuote(q: Quote, commit: Commit, ask: Ask) {
  const archived = q.status === 'Archived'
  ask({
    title: archived ? 'Restore quotation?' : 'Archive quotation?',
    body: archived ? q.id + ' will appear among saved quotations again.' : q.id + ' will move to the archived view. You can restore it there.',
    label: archived ? 'Restore quotation' : 'Archive quotation',
    action: () => commit(s => ({ ...s, quotes: s.quotes.map(item => item.id === q.id
      ? { ...item, status: archived ? 'Saved' : 'Archived' } : item) }), archived ? 'Quotation restored.' : 'Quotation archived.')
  })
}
function removeQuote(q: Quote, commit: Commit, ask: Ask, after?: () => void) {
  ask({
    title: 'Delete ' + q.id + '?', body: 'This quotation will be permanently removed from local history.',
    label: 'Delete quotation', destructive: true,
    action: () => { commit(s => ({ ...s, quotes: s.quotes.filter(item => item.id !== q.id) }), 'Quotation deleted.'); after?.() }
  })
}
type HistoryProps = { quotes: Quote[]; commit: Commit; ask: Ask; duplicate: (q: Quote) => void; admin: boolean }
export function History({ quotes, commit, ask, duplicate, admin }: HistoryProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [date, setDate] = useState('all')
  const [sort, setSort] = useState('new')
  const [action, setAction] = useState<Quote | null>(null)
  const filtered = quotes.filter(q => {
    const matches = (q.id + ' ' + q.snapshot.customer).toLowerCase().includes(query.toLowerCase().trim())
    const month = q.snapshot.created.slice(0, 7)
    return matches && (status === 'all' || q.status === status) && (date === 'all' || month === date)
  }).sort((a, b) => (b.snapshot.created.localeCompare(a.snapshot.created) || b.id.localeCompare(a.id, undefined, { numeric: true })) * (sort === 'new' ? 1 : -1))
  const months = [...new Set(quotes.map(q => q.snapshot.created.slice(0, 7)))].sort().reverse()
  const clear = () => { setQuery(''); setStatus('all'); setDate('all'); setSort('new') }
  return <>
    <Heading title="Saved quotes" action={<Link className="btn primary" to="/packages/new"><Plus size={18}/>Create quote</Link>}>Search by customer name or quote number. Open a quote to share it or start a copy.</Heading>
    <section className="panel catalog">
      <div className="catalog-tools history-tools">
        <label className="search"><Search size={18}/><input type="search" aria-label="Search quotations" placeholder="Search by name or quote ID" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <div className="inline-select"><Select label="Status" value={status} onValue={setStatus}><option value="all">All statuses</option><option>Saved</option><option>Archived</option></Select></div>
        <div className="inline-select"><Select label="Issued" value={date} onValue={setDate}><option value="all">Any month</option>{months.map(m => <option value={m} key={m}>{new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</option>)}</Select></div>
        <div className="inline-select"><Select label="Sort" value={sort} onValue={setSort}><option value="new">Newest first</option><option value="old">Oldest first</option></Select></div>
      </div>
      {filtered.length ? <table className="records">
        <thead><tr><th>Quotation</th><th>Issued</th><th>Stay</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{filtered.map(q => <tr key={q.id}>
          <td><div className="record-title"><span className="tile-icon"><FileText size={18}/></span><div><Link className="text-link" to={'/quotes/' + q.id}>{q.id}</Link><small>{q.snapshot.customer}</small></div></div></td>
          <td data-label="Issued">{dateText(q.snapshot.created.slice(0, 10))}</td>
          <td data-label="Stay">{q.snapshot.totalNights} nights</td>
          <td data-label="Status"><Status active={q.status === 'Saved'} labels={['Saved', 'Archived']}/></td>
          <td><div className="record-actions"><Link className="btn compact secondary" to={'/quotes/' + q.id}>Open</Link>
            <button className="btn compact secondary" aria-label={'Actions for ' + q.id} onClick={() => setAction(q)}>Actions</button></div></td>
        </tr>)}</tbody>
      </table> : <Empty title={quotes.length ? 'No matching quotations' : 'No saved quotations'} action={quotes.length > 0 && <button className="btn secondary" onClick={clear}>Clear filters</button>}>
        {quotes.length ? 'Try another search or change the filters.' : 'Packages appear here after you save a quotation.'}
      </Empty>}
    </section>
    {action && <Dialog title={action.id + ' actions'} close={() => setAction(null)}>
      <div className="dialog-body form-stack">
        <button className="btn secondary" onClick={() => { setAction(null); duplicate(action) }}><Copy size={17}/>Duplicate into draft</button>
        {admin && <button className="btn secondary" onClick={() => { setAction(null); archiveQuote(action, commit, ask) }}><Archive size={17}/>{action.status === 'Archived' ? 'Restore quotation' : 'Archive quotation'}</button>}
        {admin && <button className="btn secondary reset" onClick={() => { setAction(null); removeQuote(action, commit, ask) }}><Trash2 size={17}/>Delete quotation</button>}
      </div>
    </Dialog>}
  </>
}

export function SavedQuote({ quotes, commit, ask, duplicate, notify, admin, orders }: HistoryProps & { notify: Notify; orders: Order[] }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const q = quotes.find(item => item.id === id)
  if (!q) return <><Heading title="Quotation not found">Find another quotation in your local history.</Heading><Link className="btn secondary" to="/quotes">Browse quotations</Link></>
  const order = orders.find(item => item.quote.id === q.id)
  return <div className="saved-quote">
    <Link className="text-link back-link no-print" to="/quotes"><ArrowLeft size={17}/>Back to saved quotes</Link>
    <Heading title={q.id} action={<Status active={q.status === 'Saved'} labels={['Saved', 'Archived']}/>}>
      {q.snapshot.customer} · {q.snapshot.totalNights} nights · Issued {dateText(q.snapshot.created.slice(0, 10))}
    </Heading>
    <div className="quote-view">
      {q.status === 'Saved' && <section className="panel accept-quote no-print">
        <div><h2>{order ? 'Receipt created' : 'Customer chose a package?'}</h2><p>{order ? order.id + ' · ' + order.choice : 'Select their room option and enter the booking advance.'}</p></div>
        <Link className="btn primary" to={order ? '/orders/' + order.id : '/quotes/' + q.id + '/bill'}>{order ? 'Open receipt' : 'Choose package & bill'}</Link>
      </section>}
      <QuoteTools quote={q.snapshot} notify={notify} saved/>
      <QuoteSheet quote={q.snapshot}/>
      <div className="quote-tools quote-management no-print">
        <button className="btn secondary" onClick={() => duplicate(q)}><Copy size={17}/>Duplicate into draft</button>
        {admin && <button className="btn secondary" onClick={() => archiveQuote(q, commit, ask)}>{q.status === 'Saved' ? <Archive size={17}/> : <ArchiveRestore size={17}/>}
          {q.status === 'Saved' ? 'Archive' : 'Restore'}</button>}
        {admin && !order && <button className="btn secondary reset" onClick={() => removeQuote(q, commit, ask, () => navigate('/quotes'))}><Trash2 size={17}/>Delete</button>}
      </div>
    </div>
  </div>
}
