import { useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { AlertCircle, Check, ChevronDown, X } from 'lucide-react'

export function Brand({ light = false, company = 'Zahid Travels & Tours' }: { light?: boolean; company?: string }) {
  const original = company === 'Zahid Travels & Tours'
  return <span className={'brand' + (light ? ' brand-light' : '')}>
    <img src={light ? '/brand/logo-inverted.svg' : '/brand/logo-mark.svg'} alt="" width="42" height="42" />
    <span>{original ? <>Zahid <small>TRAVELS &amp; TOURS</small></> : company}</span>
  </span>
}

export function Heading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{action}</div>
}

export function Field({ label, error, hint, children, id }: { label: string; error?: string; hint?: string; children: ReactNode; id?: string }) {
  return <div className="field">
    {id ? <label htmlFor={id}>{label}</label> : <span className="field-label">{label}</span>}
    {children}
    {error ? <small className="field-error" id={id && id + '-error'}><AlertCircle size={14} />{error}</small>
      : hint && <small className="hint" id={id && id + '-hint'}>{hint}</small>}
  </div>
}
type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  id?: string; label: string; value: string; onValue: (v: string) => void; error?: string; hint?: string; prefix?: string
}
export function Input({ id: provided, label, value, onValue, error, hint, prefix, ...rest }: InputProps) {
  const automatic = useId()
  const id = provided ?? automatic
  const control = <input {...rest} id={id} value={value} onChange={e => onValue(e.target.value)}
    aria-invalid={error ? true : undefined} aria-describedby={error ? id + '-error' : hint ? id + '-hint' : undefined} />
  return <Field id={id} label={label} error={error} hint={hint}>
    {prefix ? <div className="adorned"><span>{prefix}</span>{control}</div> : control}
  </Field>
}
export function Select({ id: provided, label, value, onValue, error, children }: {
  id?: string; label: string; value: string; onValue: (v: string) => void; error?: string; children: ReactNode
}) {
  const automatic = useId()
  const id = provided ?? automatic
  return <Field id={id} label={label} error={error}><div className="select-wrap">
    <select id={id} value={value} onChange={e => onValue(e.target.value)} aria-invalid={!!error}
      aria-describedby={error ? id + '-error' : undefined}>{children}</select><ChevronDown size={16} aria-hidden="true" />
  </div></Field>
}
export function Checkbox({ label, checked, onValue }: { label: string; checked: boolean; onValue: (v: boolean) => void }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={e => onValue(e.target.checked)} /><span>{label}</span></label>
}

export function Dialog({ title, children, close, wide = false, className = '' }:
  { title: string; children: ReactNode; close: () => void; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current!
    const returnTo = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (returnTo instanceof HTMLElement && returnTo.isConnected) returnTo.focus()
    }
  }, [])
  return <dialog ref={ref} className={`dialog ${wide ? 'wide' : ''} ${className}`} aria-labelledby={titleId}
    onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="dialog-inner">
      <header className="dialog-head"><h2 id={titleId}>{title}</h2><button className="icon-btn" aria-label="Close dialog" onClick={close}><X size={20}/></button></header>
      {children}
    </div>
  </dialog>
}

export type Confirmation = { title: string; body: string; label: string; action: () => void; destructive?: boolean }
export function Confirm({ value, close }: { value: Confirmation; close: () => void }) {
  return <Dialog title={value.title} close={close}>
    <div className="dialog-body"><p>{value.body}</p></div>
    <div className="dialog-actions"><button className="btn secondary" onClick={close}>Cancel</button>
      <button className={'btn ' + (value.destructive ? 'danger' : 'primary')} onClick={() => { close(); value.action() }}>{value.label}</button></div>
  </Dialog>
}
export function Notice({ children, kind = 'info' }: { children: ReactNode; kind?: 'info' | 'error' | 'warning' | 'success' }) {
  return <div className={'notice ' + kind} role={kind === 'error' ? 'alert' : 'status'}>
    {kind === 'success' ? <Check size={17} /> : <AlertCircle size={17} />}<div>{children}</div>
  </div>
}
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty"><h3>{title}</h3><p>{children}</p>{action}</div>
}
export function Status({ active, labels = ['Active', 'Archived'] }: { active: boolean; labels?: [string, string] }) {
  return <span className={'status ' + (active ? 'active' : '')}>{active && <span aria-hidden="true" />}{labels[active ? 0 : 1]}</span>
}
export function focusError() {
  requestAnimationFrame(() => {
    const scope = document.querySelector('dialog[open]') ?? document
    const target = scope.querySelector<HTMLElement>('[aria-invalid="true"], [data-error-focus]')
    if (!target) return
    for (let details = target.closest('details'); details; details = details.parentElement?.closest('details') ?? null) {
      details.open = true
    }
    target.focus()
  })
}
