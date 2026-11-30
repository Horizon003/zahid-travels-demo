import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import rateApi from './api/sar-rate.js'

function localRates(): Plugin {
  function middleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
    if (req.url?.split('?')[0] !== '/api/sar-rate') { next(); return }
    void rateApi.fetch(new Request('http://localhost/api/sar-rate', { method: req.method })).then(async result => {
      res.statusCode = result.status
      res.setHeader('Content-Type', 'application/json')
      res.end(await result.text())
    })
  }
  return {
    name: 'local-sar-rates',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) }
  }
}
export default defineConfig({ plugins: [react(), localRates()], test: { include: ['tests/*.test.ts'] } })
