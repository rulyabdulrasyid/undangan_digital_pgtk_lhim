import { getGuestMessagesFromSheet, MessagesUpstreamError } from '../server/rsvp.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ ok: false, error: 'Method not allowed.' })
  }

  try {
    const result = await getGuestMessagesFromSheet()
    return res.status(200).json(result)
  } catch (error) {
    if (error instanceof MessagesUpstreamError) {
      console.error('Google Apps Script messages upstream error.', error.diagnostics)
      return res.status(502).json({
        ok: false,
        error: error.diagnostics?.deploymentHint || error.message,
      })
    }

    console.error('Unexpected messages API error.', error)
    return res.status(502).json({ ok: false, error: 'Gagal memuat pesan dan doa.' })
  }
}
