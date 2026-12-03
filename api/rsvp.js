import { RsvpValidationError, submitRsvpToSheet } from '../server/rsvp.js'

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

    console.error('Gagal mengirim RSVP ke Google Apps Script.', error)
    return res.status(502).json({ ok: false, error: 'Gagal menyimpan konfirmasi.' })
  }
}
