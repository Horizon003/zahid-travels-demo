import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { amount, dateText, dateValid, type State } from './domain'
import { type RateFeed } from './office'
import { Checkbox, Notice } from './ui'
import type { Commit } from './app'

export async function latestRate(signal?: AbortSignal): Promise<RateFeed> {
  const result = await fetch('/api/sar-rate', { signal })
  if (!result.ok) throw new Error('The bank’s latest rate could not be fetched. The current rate is still in use.')
  const rate: RateFeed = await result.json()
  if (typeof rate.rate !== 'string' || !amount(rate.rate, 0.01, 10_000) || !dateValid(rate.date) ||
     !/^https:\/\/www\.nbp\.com\.pk\/RateSheetFiles\/NBP-RateSheet-/i.test(rate.source) ||
     !Number.isFinite(Date.parse(rate.fetched))) throw new Error('The bank returned an unreadable rate.')
  return rate
}

export function useAutoRate(enabled: boolean, commit: Commit) {
  // The commit function closes over refs. Switching the setting restarts the fetch schedule.
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    async function refresh() {
      try {
        const rate = await latestRate(controller.signal)
        if (!controller.signal.aborted) commit(s => {
          if (!s.autoRate || (s.rateFeed && s.rateFeed.date > rate.date)) return s
          return { ...s, rateFeed: rate, settings: { ...s.settings, exchange: rate.rate } }
        })
      } catch { /* The last approved rate stays active. Manual refresh shows service errors. */ }
    }
    void refresh()
    const timer = window.setInterval(refresh, 30 * 60 * 1000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [enabled, commit])
}

export function RateFeedPanel({ data, commit }: { data: State; commit: Commit }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const feed = data.rateFeed
  const refresh = async () => {
    setBusy(true); setError('')
    try {
      const rate = await latestRate()
      commit(s => ({
        ...s, rateFeed: rate, settings: s.autoRate ? { ...s.settings, exchange: rate.rate } : s.settings
      }), 'National Bank of Pakistan rate fetched.')
    } catch (e) { setError(e instanceof Error ? e.message : 'The rate could not be fetched.') }
    finally { setBusy(false) }
  }
  return <section className="panel form-panel fx-panel">
    <div className="section-heading"><div><h2>Live SAR exchange rate</h2><p>National Bank of Pakistan · Treasury TT selling rate</p></div>
      <button className="btn secondary" onClick={refresh} disabled={busy}><RefreshCw size={16}/>{busy ? 'Fetching…' : 'Fetch latest rate'}</button></div>
    {feed ? <div className="fx-values">
      <div><small>Latest published rate</small><strong>{feed.rate} PKR / SAR</strong></div>
      <div><small>Published</small><strong>{dateText(feed.date)}</strong></div>
      <div><small>Last fetched (Pakistan time)</small><strong>{new Date(feed.fetched).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })}</strong></div>
      <a className="text-link" href={feed.source} target="_blank" rel="noreferrer">View bank rate sheet</a>
    </div> : <p className="hint">Fetch the latest published rate to compare it with your approved rate.</p>}
    {error && <Notice kind="warning">{error}</Notice>}
    <div className="button-row">
      <Checkbox label="Automatically use the bank rate while Admin is signed in" checked={!!data.autoRate} onValue={autoRate => commit(s => ({ ...s, autoRate }))}/>
      {feed && feed.rate !== data.settings.exchange && <button className="btn primary" onClick={() => commit(s => ({ ...s, settings: { ...s.settings, exchange: feed.rate } }), 'Approved SAR rate updated.')}>Apply bank rate</button>}
    </div>
    <p className="hint">Current approved rate: {data.settings.exchange} PKR per SAR. Saved quotes and receipts retain their original rates.</p>
  </section>
}
