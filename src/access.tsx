import { useState, type FormEvent } from 'react'
import { BriefcaseBusiness, KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { defaultStaff, hashPassword, passwordMatches, type Staff } from './office'
import { uid } from './domain'
import { Brand, Dialog, Heading, Input, Notice, Select } from './ui'
import type { Commit } from './app'

const sessionKey = 'zahid-office-session'
export function readLogin() {
  try { return sessionStorage.getItem(sessionKey) } catch { return null }
}
export function writeLogin(id: string | null) {
  try {
    if (id) sessionStorage.setItem(sessionKey, id)
    else sessionStorage.removeItem(sessionKey)
  } catch { /* Session can still be used in memory. */ }
}

export function Login({ staff, company, onLogin }: { staff: Staff[]; company: string; onLogin: (actor: Staff) => void }) {
  const [role, setRole] = useState<Staff['role'] | null>(null)
  const [selected, setSelected] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const profiles = staff.filter(person => person.role === role)
  const id = selected || profiles[0]?.id || ''
  const account = profiles.find(person => person.id === id)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!account || checking) return
    setChecking(true)
    try {
      if (await passwordMatches(account, password)) onLogin(account)
      else setError('That password doesn’t match this account.')
    } catch { setError('Sign-in could not be checked. Please try again.') }
    finally { setChecking(false) }
  }
  function choose(value: Staff['role']) {
    setRole(value); setSelected(''); setPassword(''); setError('')
  }
  return <main className="login-page">
    <section className="login-brand" aria-hidden="true">
      <div className="login-arch"/>
      <Brand light company={company}/>
      <div><h2>Travel office</h2><p>Prepare customer packages, confirm orders and issue receipts from one workspace.</p></div>
    </section>
    <section className="login-content">
      <div className="login-mobile-brand"><Brand company={company}/></div>
      <span className="demo-badge"><i/>Demo</span>
      <h1>{role ? (role === 'admin' ? 'Admin login' : 'Employee login') : 'Sign in to the workspace'}</h1>
      {role ? <form onSubmit={submit} className="form-stack">
        {role === 'employee' && <Select label="Employee account" value={id} onValue={v => { setSelected(v); setError('') }}>
          {profiles.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
        </Select>}
        <Input label="Password" type="password" autoComplete="current-password" value={password}
          onValue={v => { setPassword(v); setError('') }} error={error} required
          hint={!account?.pinHash ? 'Demo password: 123' : undefined}/>
        <button className="btn primary" type="submit" disabled={checking}><KeyRound size={16}/>{checking ? 'Checking…' : 'Sign in'}</button>
        <button type="button" className="text-link" onClick={() => setRole(null)}>Choose a different role</button>
      </form> : <div className="login-roles">
        <button className="preset panel" onClick={() => choose('admin')}><span className="tile-icon"><ShieldCheck size={20}/></span><span><strong>Admin login</strong><small>Manage rates, logins and billing</small></span></button>
        <button className="preset panel" onClick={() => choose('employee')}><span className="tile-icon"><BriefcaseBusiness size={20}/></span><span><strong>Employee login</strong><small>Build quotes, bill orders and record payments</small></span></button>
      </div>}
      <p className="login-note">Sample accounts and data are stored in this browser. Use test customer details only.</p>
    </section>
  </main>
}

export function StaffAccounts({ staff, commit }: { staff: Staff[]; commit: Commit }) {
  const [editing, setEditing] = useState<Staff | null>(null)
  const [isNew, setIsNew] = useState(false)
  return <>
    <Heading title="Employee accounts" action={<button className="btn primary" onClick={() => {
      setIsNew(true); setEditing({ id: uid(), role: 'employee', name: '' })
    }}>Add employee</button>}>Give each employee a separate login so receipts show who billed the order.</Heading>
    <section className="panel staff-list">
      {staff.filter(person => person.role === 'employee').map(person =>
        <div className="staff-row" key={person.id}>
          <span className="tile-icon"><UserRound size={18}/></span>
          <div><strong>{person.name}</strong><small>{person.pinHash ? 'Custom password' : 'Demo password'}</small></div>
          <button className="btn secondary" aria-label={'Edit ' + person.name} onClick={() => { setIsNew(false); setEditing(person) }}>Edit login</button>
        </div>
      )}
    </section>
    {editing && <StaffEditor staff={editing} accounts={staff} isNew={isNew} close={() => setEditing(null)} commit={commit}/>}
  </>
}

function StaffEditor({ staff, accounts, isNew, close, commit }: {
  staff: Staff; accounts: Staff[]; isNew: boolean; close: () => void; commit: Commit
}) {
  const [name, setName] = useState(staff.name)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!name.trim()) { setError('Enter a display name.'); return }
    if (accounts.some(person => person.id !== staff.id && person.name.toLowerCase() === name.trim().toLowerCase())) {
      setError('Choose a different name. This name is already in use.'); return
    }
    if ((isNew || password) && password.trim().length < 3) { setError('Use at least three characters.'); return }
    setBusy(true)
    try {
      const next = { ...staff, name: name.trim(), pinHash: password ? await hashPassword(staff.id, password) : staff.pinHash }
      const ok = commit(s => ({
        ...s, staff: isNew ? [...(s.staff ?? defaultStaff), next] : (s.staff ?? defaultStaff).map(person => person.id === next.id ? next : person)
      }), 'Employee login saved.')
      if (ok) close()
      else setError('The change could not be stored on this browser.')
    } catch { setError('The new password could not be saved.') }
    finally { setBusy(false) }
  }
  return <Dialog title={isNew ? 'Add employee' : 'Edit employee login'} close={close}>
    <form onSubmit={save}>
      <div className="dialog-body form-stack">
        <Input label="Display name" maxLength={64} value={name} onValue={setName}/>
        <Input label={isNew ? 'Password' : 'New password'} type="password" autoComplete="new-password" maxLength={128}
          value={password} onValue={setPassword} hint={isNew ? undefined : 'Leave blank to keep the current password.'}/>
        {error && <Notice kind="error">{error}</Notice>}
      </div>
      <div className="dialog-actions"><button className="btn secondary" type="button" onClick={close}>Cancel</button><button className="btn primary" disabled={busy}>Save login</button></div>
    </form>
  </Dialog>
}
