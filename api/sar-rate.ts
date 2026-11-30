import { fetchSarRate } from '../server/nbp.js'

export const config = { maxDuration: 20 }

export default {
  async fetch(request: Request) {
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } })
    try {
      return Response.json(await fetchSarRate(), {
        headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' }
      })
    } catch (error) {
      console.error('NBP SAR rate request failed', error instanceof Error ? error.message : error)
      return Response.json({ error: 'The National Bank of Pakistan rate sheet is currently unavailable.' }, { status: 502 })
    }
  }
}
