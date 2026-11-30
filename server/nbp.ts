import { extractText, getDocumentProxy } from 'unpdf'

export const rateSheet = 'https://www.nbp.com.pk/RateSheet/index.aspx'
export async function fetchSarRate() {
  const request = async (url: string) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(7000), redirect: 'error' })
    if (!res.ok) throw new Error('NBP returned HTTP ' + res.status)
    return res
  }
  const html = await (await request(rateSheet)).text()
  const sheets = [...html.matchAll(/NBP-RateSheet-(\d{2})-(\d{2})-(\d{4})\.pdf/gi)]
    .map(([name, day, month, year]) => ({ name, date: year + '-' + month + '-' + day }))
    .sort((a, b) => b.date.localeCompare(a.date))
  const sheet = sheets[0]
  if (!sheet) throw new Error('NBP did not list a dated rate sheet')
  const source = 'https://www.nbp.com.pk/RateSheetFiles/' + sheet.name
  const bytes = new Uint8Array(await (await request(source)).arrayBuffer())
  const { text } = await extractText(await getDocumentProxy(bytes), { mergePages: true })
  const result = /SAUDI\s+RIYAL\s+SAR\s+(\d+\.\d+)\s+(\d+\.\d+)/i.exec(text)
  if (!result || +result[1] <= 0 || +result[1] < +result[2]) throw new Error('SAR TT rates were missing or invalid')
  return { rate: result[1], date: sheet.date, source, fetched: new Date().toISOString() }
}
