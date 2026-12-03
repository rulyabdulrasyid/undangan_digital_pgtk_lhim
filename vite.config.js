import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { RsvpUpstreamError, RsvpValidationError, submitRsvpToSheet } from './server/rsvp.js'

function localRsvpApi() {
  return {
    name: 'local-rsvp-api',
    configureServer(server) {
      server.middlewares.use('/api/rsvp', (req, res) => {
        const respond = (status, body) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(body))
        }

        if (req.method !== 'POST') {
          res.setHeader('Allow', 'POST')
          respond(405, { ok: false, error: 'Method not allowed.' })
          return
        }

        let body = ''
        req.setEncoding('utf8')
        req.on('data', chunk => {
          body += chunk
        })
        req.on('end', async () => {
          if (body.length > 4096) {
            respond(413, { ok: false, error: 'Request body is too large.' })
            return
          }

          let payload
          try {
            payload = JSON.parse(body)
          } catch {
            respond(400, { ok: false, error: 'Invalid JSON body.' })
            return
          }

          try {
            respond(200, await submitRsvpToSheet(payload))
          } catch (error) {
            if (error instanceof RsvpValidationError) {
              respond(400, { ok: false, error: error.message })
              return
            }

            if (error instanceof RsvpUpstreamError) {
              console.error('Google Apps Script RSVP upstream error.', error.diagnostics)
            } else {
              console.error('Unexpected RSVP API error.', error)
            }
            respond(502, { ok: false, error: 'Gagal menyimpan konfirmasi.' })
          }
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [localRsvpApi(), vue()],
})
