import { RsvpUpstreamError, RsvpValidationError, submitRsvpToSheet } from '../server/rsvp.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ ok: false, error: 'Method not allowed.' })
  }

  try {
    const result = await submitRsvpToSheet(req.body)
    return res.status(200).json(result)
  } catch (error) {
    if (error instanceof RsvpValidationError) {
      return res.status(400).json({ ok: false, error: error.message })
    }

    if (error instanceof RsvpUpstreamError) {
      console.error('Google Apps Script RSVP upstream error.', error.diagnostics)
      return res.status(502).json({ ok: false, error: error.message })
    } else {
      console.error('Unexpected RSVP API error.', error)
    }
    return res.status(502).json({ ok: false, error: 'Gagal menyimpan konfirmasi.' })
  }
}
