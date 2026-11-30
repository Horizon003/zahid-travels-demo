import { useState, type FormEvent, type ReactNode } from 'react'
import { Building2, CircleDollarSign, RotateCcw, Save } from 'lucide-react'
import { amount, integer, type Rounding, type Settings } from './domain'
import { seed } from './repository'
import { focusError, Heading, Input, Notice, Select } from './ui'
import type { Ask, Commit } from './app'

export const roundingLabels: Record<Rounding, string> = {
  exact: 'Exact · 2 decimals', rupee: 'Nearest rupee', '100': 'Round up to PKR 100', '500': 'Round up to PKR 500'
}
export function RoundingSelect({ value, change }: { value: Rounding; change: (v: Rounding) => void }) {
  return <Select label="Price rounding" value={value} onValue={v => change(v as Rounding)}>{
    Object.entries(roundingLabels).map(([v, label]) => <option key={v} value={v}>{label}</option>)
  }</Select>
}

export function Preferences({ settings, commit, ask, ratePanel }: { settings: Settings; commit: Commit; ask: Ask; ratePanel?: ReactNode }) {
  const [form, setForm] = useState(settings)
  const [attempt, setAttempt] = useState(false)
  const set = (patch: Partial<Settings>) => setForm(s => ({ ...s, ...patch }))
  const errors = {
    company: !form.company.trim() ? 'Enter a company name.' : '',
    validity: !integer(form.validity, 1, 365) ? 'Enter 1 to 365 days.' : '',
    exchange: !amount(form.exchange, 0.000001, 1_000_000) ? 'Enter a positive exchange rate.' : '',
    margin: !amount(form.margin) ? 'Enter a nonnegative margin.' : '',
    email: form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim()) ? 'Enter a valid email address.' : ''
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (Object.values(errors).some(Boolean)) { setAttempt(true); focusError(); return }
    commit(s => ({ ...s, autoRate: form.exchange !== s.settings.exchange ? false : s.autoRate, settings: { ...form, company: form.company.trim(), email: form.email.trim(), phone: form.phone.trim() } }), 'Workspace settings saved.')
  }
  return <>
    <Heading title="Settings">Manage company details and defaults for new packages.</Heading>
    <form className="settings-grid" onSubmit={submit} noValidate>
      <section className="panel form-panel">
        <div className="panel-title"><span className="tile-icon"><Building2 size={19}/></span><div><h2>Company details</h2><p>Shown on new customer quotations.</p></div></div>
        <Input label="Company name" value={form.company} onValue={company => set({ company })} error={attempt ? errors.company : ''} maxLength={84}/>
        <div className="form-grid"><Input label="Quotation email (optional)" type="email" value={form.email} onValue={email => set({ email })} error={attempt ? errors.email : ''} maxLength={100}/>
          <Input label="Quotation phone (optional)" type="tel" value={form.phone} onValue={phone => set({ phone })} maxLength={40}/></div>
        <Input label="Quotation validity (days)" inputMode="numeric" value={form.validity} onValue={validity => set({ validity })} error={attempt ? errors.validity : ''}/>
      </section>
      <section className="panel form-panel">
        <div className="panel-title"><span className="tile-icon"><CircleDollarSign size={19}/></span><div><h2>Pricing defaults</h2><p>Applied when you start a fresh draft.</p></div></div>
        <Input label="Default exchange rate (PKR per SAR)" prefix="PKR" inputMode="decimal" value={form.exchange} onValue={exchange => set({ exchange })} error={attempt ? errors.exchange : ''}/>
        <Input label="Default margin per person" prefix="PKR" inputMode="decimal" value={form.margin} onValue={margin => set({ margin })} error={attempt ? errors.margin : ''}/>
        <RoundingSelect value={form.rounding} change={rounding => set({ rounding })}/>
      </section>
      <div className="settings-actions"><button className="btn primary" type="submit"><Save size={17}/>Save settings</button></div>
    </form>
    {ratePanel}
    <section className="panel reset-panel">
      <div><h2>Reset sample data</h2><p>Restore the original catalog, settings and example quotations.</p></div>
      <button className="btn secondary reset" onClick={() => ask({
        title: 'Reset the demo?', body: 'All local changes will be removed, including drafts, catalog edits, staff accounts, quotations and order payments. The original samples will be restored.',
        label: 'Reset demo', destructive: true, action: () => commit(() => seed(), 'Sample data restored.')
      })}><RotateCcw size={17}/>Reset demo</button>
    </section>
    <Notice>Data is stored in this browser. Use sample customer names and contact details during the walkthrough.</Notice>
  </>
}
