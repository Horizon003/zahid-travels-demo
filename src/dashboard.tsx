import { Link } from 'react-router-dom'
import {
  ArrowDownUp, ArrowRight, Building2, CalendarDays, ChevronRight, Compass, FileText, Landmark, Play, Plus, Ticket
} from 'lucide-react'
import { dateText, money, today, type State } from './domain'
import { Empty, Heading, Status } from './ui'
import { PackagePresets } from './presets'
import { OrderOverview } from './orders'
import type { Staff } from './office'

function JourneyMotif() {
  return <svg className="journey-motif" viewBox="0 0 510 278" fill="none" aria-hidden="true">
    <defs>
      <pattern id="banner-grid" width="29" height="29" patternUnits="userSpaceOnUse"><path d="M 29 0 L 0 0 0 29" stroke="#cde6dc" strokeOpacity=".12" /></pattern>
      <radialGradient id="banner-fade"><stop stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></radialGradient>
      <mask id="banner-mask"><ellipse cx="323" cy="142" rx="231" ry="170" fill="url(#banner-fade)"/></mask>
    </defs>
    <rect width="510" height="278" fill="url(#banner-grid)" mask="url(#banner-mask)"/>
    {[0, 1, 2, 3, 4, 5].map((v) => <path key={v}
      d={`M${125 + v * 19} 281V${157 + v * 10}Q${125 + v * 19} ${92 + v * 12} 320 ${-16 + v * 23}Q${515 - v * 19} ${92 + v * 12} ${515 - v * 19} ${157 + v * 10}V281`}
      stroke={v === 2 ? '#c59b54' : '#9dc8b5'} strokeOpacity={v === 2 ? '.57' : '.30'} />)}
    <path d="M66 221 C143 219 169 174 234 169 S326 202 366 133 S412 67 467 69" stroke="#e2bd79" strokeOpacity=".77" strokeDasharray="4 6" />
    <circle cx="234" cy="169" r="13" stroke="#e2bd79" strokeOpacity=".53"/><circle cx="234" cy="169" r="4" fill="#e2bd79"/>
    <circle cx="435" cy="73" r="3" fill="#e2bd79"/>
    <path d="M351 60v20m-10-10h20m-17-7 14 14m0-14-14 14" stroke="#e2bd79" strokeOpacity=".77"/>
    <path d="M401 192v12m-6-6h12M171 70v12m-6-6h12" stroke="#b8d8c9" strokeOpacity=".69"/>
  </svg>
}

export function Dashboard({ data, actor, start, sample, template, tour }:
  { data: State; actor: Staff; start: () => void; sample: () => void; template: (nights: number) => void; tour: () => void }) {
  const saved = data.quotes.filter(q => q.status === 'Saved')
  const stats = [
    { name: 'Makkah hotels', value: data.hotels.filter(h => h.active && h.city === 'Makkah').length, icon: Building2, sub: 'Active hotel records', to: '/hotels?city=Makkah' },
    { name: 'Madinah hotels', value: data.hotels.filter(h => h.active && h.city === 'Madinah').length, icon: Landmark, sub: 'Active hotel records', to: '/hotels?city=Madinah' },
    { name: 'Saved quotations', value: saved.length, icon: FileText, sub: 'In your local history', to: '/quotes' },
    { name: 'SAR exchange rate', value: money(data.settings.exchange), unit: 'PKR', icon: ArrowDownUp, sub: 'Per 1 SAR', to: '/settings' }
  ]
  const quick = [
    { title: 'Manage hotel rates', sub: 'Makkah and Madinah records', icon: Building2, to: '/hotels' },
    { title: 'Manage service rates', sub: 'Flights, visa, BRNs and transport', icon: Ticket, to: '/services' },
    { title: 'Review exchange rate', sub: 'Currency and pricing defaults', icon: ArrowDownUp, to: '/settings' }
  ]
  return <div className="dashboard">
    <Heading title="Dashboard" action={<div className="today"><CalendarDays size={16}/>{dateText(today())}</div>}>Welcome, {actor.name}. Create a quote or open an order.</Heading>
    <section className="hero" data-enter>
      <JourneyMotif/>
      <div className="hero-body">
        <div className="hero-label"><Compass size={15}/> UMRAH PACKAGE BUILDER</div>
        <h2>Create an Umrah quote</h2>
        <p>Choose hotels and flights, compare room prices, then turn the customer’s choice into a bill.</p>
        <div className="hero-actions">
          <button className="btn hero-primary" onClick={start}><Plus size={18}/>{data.draft ? 'Resume quote' : 'Create quote'}</button>
          <button className="btn hero-secondary" onClick={sample}><Play size={15}/>Try the sample package</button>
        </div>
      </div>
    </section>
    <PackagePresets onChoose={template}/>
    <OrderOverview orders={data.orders ?? []}/>
    <div className={actor.role === 'admin' ? 'dashboard-lower' : 'dashboard-lower employee-recent'}>
      <section className="panel recent">
        <header className="section-heading"><div><h2>Recent quotes</h2><p>Open a quote to download it or reuse its details.</p></div><Link className="text-link" to="/quotes">View all<ChevronRight size={15}/></Link></header>
        {saved.length ? <div className="recent-table">
          <div className="recent-labels"><span>Quotation</span><span>Issued</span><span>Status</span><span /></div>
          {[...saved].sort((a, b) => b.snapshot.created.localeCompare(a.snapshot.created)).slice(0, 3).map(q =>
            <Link key={q.id} to={'/quotes/' + q.id} className="recent-row">
              <span className="recent-name"><span className="file-icon"><FileText size={17}/></span><span><strong>{q.id}</strong><small>{q.snapshot.customer}</small><small className="recent-mobile-date">{dateText(q.snapshot.created.slice(0, 10))}</small></span></span>
              <span className="recent-date">{dateText(q.snapshot.created.slice(0, 10))}</span>
              <Status active labels={['Saved', 'Archived']}/><ChevronRight className="row-chevron" size={17}/>
            </Link>
          )}
        </div> : <Empty title="No saved quotations">Your saved packages will appear here.</Empty>}
      </section>
      {actor.role === 'admin' && <section className="panel quick">
        <header className="section-heading"><div><h2>Rate settings</h2></div></header>
        {quick.map(({ title, sub, icon: Icon, to }) => <Link className="quick-row" to={to} key={to}>
          <span className="quick-icon"><Icon size={18}/></span><span><strong>{title}</strong><small>{sub}</small></span><ChevronRight size={17}/>
        </Link>)}
      </section>}
    </div>
    {actor.role === 'admin' && <div className="stats" aria-label="Workspace overview">
      {stats.map(({ name, value, unit, icon: Icon, sub, to }, i) =>
        <Link to={to} className="stat panel" key={name}>
          <div className="stat-top"><span className={'tile-icon tone-' + i}><Icon size={20}/></span><ArrowRight size={16} className="stat-arrow"/></div>
          <div className="stat-name">{name}</div><div className="stat-value">{value}{unit && <small>{unit}</small>}</div><div className="stat-sub">{sub}</div>
        </Link>
      )}
    </div>}
    <footer className="workspace-footer"><span>Sample rates are for illustration only.</span><button className="text-link" onClick={tour}>Sample walkthrough</button></footer>
  </div>
}
