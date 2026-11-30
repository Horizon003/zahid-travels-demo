import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  Building2, CircleHelp, FileText, LayoutDashboard, LogOut, Menu, PackagePlus, Receipt, Settings2, ShieldCheck, Ticket, Users
} from 'lucide-react'
import { type Draft, type Quote, type State } from './domain'
import { applyStaffRates, duplicateDraft, localRepository, makeDraft } from './repository'
import { Brand, Confirm, Dialog, Heading, Notice, type Confirmation } from './ui'
import { Dashboard } from './dashboard'
import { Wizard } from './wizard'
import { Hotels, Services } from './catalog'
import { History, SavedQuote } from './quotes'
import { Preferences } from './settings'
import { Login, StaffAccounts, readLogin, writeLogin } from './access'
import { defaultStaff, type Staff } from './office'
import { BillQuote, OrderHistory, ReceiptPage } from './orders'
import { RateFeedPanel, useAutoRate } from './fx'

export type Commit = (change: (s: State) => State, message?: string) => boolean
export type Notify = (message: string, error?: boolean) => void
export type Ask = (value: Confirmation) => void

const repository = localRepository(() => localStorage)
const adminRouteAllowed = (path: string) => !['/settings', '/hotels', '/services', '/staff'].includes(path)
const nav = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Create quote', path: '/packages/new', icon: PackagePlus },
  { name: 'Hotel rates', path: '/hotels', icon: Building2 },
  { name: 'Service rates', path: '/services', icon: Ticket },
  { name: 'Saved quotes', path: '/quotes', icon: FileText },
  { name: 'Settings', path: '/settings', icon: Settings2 },
  { name: 'Recent Orders', path: '/orders', icon: Receipt },
  { name: 'Employee accounts', path: '/staff', icon: Users }
]

function Navigation({ close, start, admin }: { close?: () => void; start: () => void; admin: boolean }) {
  return <nav aria-label="Main navigation">
    <p className="nav-label">WORKSPACE</p>
    {[nav[0], nav[1], nav[4], nav[6]].map(({ name, path, icon: Icon }) => <NavLink to={path} key={path} end={path === '/'}
      onClick={e => {
        close?.()
        if (path === '/packages/new' && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          e.preventDefault()
          start()
        }
      }}><Icon size={19} />{name}</NavLink>)}
    {admin && <>
      <p className="nav-label nav-separate">ADMINISTRATION</p>
      {[nav[2], nav[3], nav[5], nav[7]].map(({ name, path, icon: Icon }) =>
        <NavLink to={path} key={path} onClick={close}><Icon size={19}/>{name}</NavLink>)}
    </>}
  </nav>
}

function LocalCard() {
  return <div className="local-card"><ShieldCheck size={19}/><div><strong>Local workspace</strong><small>Changes stay on this browser.</small></div></div>
}

function useSplash() {
  const [splash, setSplash] = useState(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    try { return !sessionStorage.getItem('zahid-splash') } catch { return true }
  })
  useEffect(() => {
    try { sessionStorage.setItem('zahid-splash', '1') } catch { /* Session storage may be disabled. */ }
    if (splash) {
      const timer = setTimeout(() => setSplash(false), 1850)
      return () => clearTimeout(timer)
    }
  }, [splash])
  return splash
}

export function App() {
  const [initial] = useState(() => repository.load())
  const [actorId, setActorId] = useState(readLogin)
  const actorRef = useRef(actorId)
  const [data, setData] = useState(() => ({
    ...initial.state, draft: actorId ? initial.state.drafts?.[actorId] ?? null : null
  }))
  const current = useRef(data)
  const staff = data.staff ?? defaultStaff
  const actor = staff.find(person => person.id === actorId)
  const admin = actor?.role === 'admin'
  const [warning, setWarning] = useState(initial.warning)
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const [drawer, setDrawer] = useState(false)
  const [tour, setTour] = useState(false)
  const navigate = useNavigate()
  const route = useLocation()
  const splash = useSplash()

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4400)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => { window.scrollTo(0, 0) }, [route.pathname])

  const notify: Notify = (message, error = false) => setToast({ message, error })
  const commit: Commit = useCallback((change, message) => {
    const before = current.current
    const id = actorRef.current
    const signedIn = (before.staff ?? defaultStaff).find(person => person.id === id)
    if (!signedIn || !id) return false
    const next = { ...change(before) }
    if (signedIn.role === 'employee') {
      next.hotels = before.hotels
      next.services = before.services
      next.settings = before.settings
      next.staff = before.staff
      next.autoRate = before.autoRate
      next.rateFeed = before.rateFeed
    }
    const working = { ...next, drafts: { ...next.drafts, [id]: next.draft } }
    current.current = working
    setData(working)
    const ok = repository.save(working)
    if (!ok) setWarning('Local storage is unavailable. Changes are kept in memory until this page closes.')
    else {
      setWarning('')
      if (message) setToast({ message, error: false })
    }
    return ok
  }, [])
  useAutoRate(!!admin && !!data.autoRate, commit)

  function signIn(person: Staff) {
    const before = current.current
    let draft = before.drafts?.[person.id] ?? (person.role === 'admin' && !before.drafts ? initial.state.draft : null)
    if (draft && person.role === 'employee') {
      const approved = applyStaffRates(draft, before)
      const restored = { ...approved, step: draft.step, reached: draft.reached, ticketConfirmed: draft.ticketConfirmed }
      if (JSON.stringify(restored) !== JSON.stringify(draft)) draft = approved
    }
    const next = { ...before, draft }
    current.current = next
    setData(next)
    actorRef.current = person.id
    setActorId(person.id)
    writeLogin(person.id)
    const restricted = !adminRouteAllowed(route.pathname) && person.role === 'employee'
    if (restricted) navigate('/', { replace: true })
  }
  function signOut() {
    writeLogin(null)
    actorRef.current = null
    setActorId(null)
    setDrawer(false)
    setTour(false)
    setConfirm(null)
    setToast(null)
    navigate('/', { replace: true })
  }
  const openDraft = (draft: Draft) => {
    commit(s => ({ ...s, draft: admin ? draft : applyStaffRates(draft, s) }))
    navigate('/packages/new')
    window.scrollTo(0, 0)
  }
  const start = () => {
    if (!current.current.draft) openDraft(makeDraft(current.current))
    else navigate('/packages/new')
  }
  const replaceDraft = (factory: () => Draft, label: string) => {
    if (!current.current.draft) { openDraft(factory()); return }
    setConfirm({
      title: 'Replace the current draft?', body: 'Your current draft will be replaced. Saved quotations stay in your history.',
      label, action: () => openDraft(factory())
    })
  }
  const sample = () => {
    setTour(false)
    replaceDraft(() => makeDraft(current.current, true), 'Open sample package')
  }
  const template = (nights: number) => {
    replaceDraft(() => {
      const draft = makeDraft(current.current, true)
      draft.stays.forEach(stay => { stay.nights = String(nights) })
      return draft
    }, 'Use this template')
  }
  const duplicate = (quote: Quote) => replaceDraft(() => duplicateDraft(quote), 'Duplicate quotation')
  const page = nav.find(n => n.path === route.pathname)?.name ?? (route.pathname.startsWith('/orders/') ? 'Receipt' : 'Quotation details')
  const splashScreen = <div className="splash" role="status" aria-label="Opening Zahid Travels"><div className="splash-arch"/>
    <div className="splash-content"><Brand company={data.settings.company}/><p>Travel office</p></div></div>
  if (splash) return splashScreen
  if (!actor) return <Login staff={staff} company={data.settings.company} onLogin={signIn}/>
  const adminPage = (content: React.ReactNode) => admin ? content : <Navigate to="/" replace/>

  return <>
    <a className="skip" href="#workspace">Skip to content</a>
    <aside className="sidebar">
      <Link className="sidebar-brand" to="/" aria-label="Zahid Travels dashboard"><Brand light company={data.settings.company}/></Link>
      <Navigation start={start} admin={admin}/>
      <LocalCard />
    </aside>
    <div className="shell">
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><span aria-hidden="true">/</span><strong>{page}</strong></div>
        <button className="icon-btn menu-toggle" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={23}/></button>
        <Link className="mobile-brand" to="/" aria-label="Zahid Travels dashboard"><Brand company={data.settings.company}/></Link>
        <div className="top-tools"><button className="icon-btn help" aria-label="Sample walkthrough" title="Sample walkthrough" onClick={() => setTour(true)}><CircleHelp size={20}/></button><span className="demo-badge"><i />Demo</span>
          <span className="signed-in-name">{actor.name}</span>
          <button className="icon-btn" aria-label="Sign out" title={'Sign out of ' + actor.name} onClick={signOut}><LogOut size={19}/></button></div>
      </header>
      <main id="workspace" tabIndex={-1}>
        {warning && <Notice kind="warning">{warning}</Notice>}
        <Routes>
          <Route path="/" element={<Dashboard data={data} actor={actor} start={start} sample={sample} template={template} tour={() => setTour(true)}/>}/>
          <Route path="/packages/new" element={<Wizard key={data.draft?.id ?? 'new'} data={data} commit={commit} ask={setConfirm} notify={notify} start={start} template={template} storageWarning={!!warning} admin={admin}
            fresh={() => replaceDraft(() => makeDraft(current.current), 'Start fresh draft')}/>}/>
          <Route path="/hotels" element={adminPage(<Hotels data={data} commit={commit} ask={setConfirm}/>)}/>
          <Route path="/services" element={adminPage(<Services data={data} commit={commit} ask={setConfirm}/>)}/>
          <Route path="/quotes" element={<History quotes={data.quotes} commit={commit} ask={setConfirm} duplicate={duplicate} admin={admin}/>}/>
          <Route path="/quotes/:id" element={<SavedQuote quotes={data.quotes} commit={commit} ask={setConfirm} duplicate={duplicate} admin={admin} notify={notify} orders={data.orders ?? []}/>}/>
          <Route path="/quotes/:id/bill" element={<BillQuote data={data} actor={actor} commit={commit}/>}/>
          <Route path="/orders" element={<OrderHistory orders={data.orders ?? []} company={data.settings.company} notify={notify}/>}/>
          <Route path="/orders/:id" element={<ReceiptPage orders={data.orders ?? []} actor={actor} commit={commit} notify={notify}/>}/>
          <Route path="/staff" element={adminPage(<StaffAccounts staff={staff} commit={commit}/>)}/>
          <Route path="/settings" element={adminPage(<Preferences key={JSON.stringify(data.settings)} settings={data.settings} commit={commit}
            ask={setConfirm} ratePanel={<RateFeedPanel data={data} commit={commit}/>}/>)}/>
          <Route path="*" element={<><Heading title="Page not found">This link doesn’t lead to a workspace page.</Heading><Link className="btn primary" to="/">Return to dashboard</Link></>}/>
        </Routes>
      </main>
    </div>
    {drawer && <Dialog title="Navigation" className="nav-dialog" close={() => setDrawer(false)}><div className="drawer-actor">{actor.name}</div><Navigation start={start} admin={admin} close={() => setDrawer(false)}/><LocalCard /></Dialog>}
    {tour && <Dialog title="Sample package walkthrough" close={() => setTour(false)}>
      <div className="dialog-body"><p>Follow a 20-night stay from hotel selection to a customer quotation.</p>
        <ol className="tour-list"><li>Review 10 nights in Makkah and 10 in Madinah.</li><li>Check the visa, BRNs and airline ticket.</li><li>Compare the four room prices per person.</li><li>Preview, save and download the quotation.</li></ol></div>
      <div className="dialog-actions"><button className="btn secondary" onClick={() => setTour(false)}>Skip walkthrough</button><button className="btn primary" onClick={sample}>Open sample package</button></div>
    </Dialog>}
    {confirm && <Confirm value={confirm} close={() => setConfirm(null)} />}
    {toast && <div className="toast"><Notice kind={toast.error ? 'error' : 'success'}>{toast.message}</Notice></div>}
  </>
}
