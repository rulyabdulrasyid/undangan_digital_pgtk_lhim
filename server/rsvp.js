const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbx8Dgtt-8X5PlsodESd4Z_BhzlH6mxNO-XvdEO1H4185X7xW5efqotceIVnRcQbs8xC/exec'

export class RsvpValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'RsvpValidationError'
  }
}

export class RsvpUpstreamError extends Error {
  constructor(message, diagnostics) {
    super(message)
    this.name = 'RsvpUpstreamError'
    this.diagnostics = diagnostics
  }
}

function getResponseBodyType(body) {
  const trimmedBody = body.trim()
  if (!trimmedBody) return 'empty'
  if (/^<(?:!doctype|html)/i.test(trimmedBody)) return 'html'
  if (/^(?:\{|\[)/.test(trimmedBody)) return 'json'
  return trimmedBody === 'OK' ? 'expected-text' : 'text'
}

export async function submitRsvpToSheet(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new RsvpValidationError('Data konfirmasi tidak valid.')
  }

  const name = typeof payload.name === 'string' ? payload.name.trim() : ''
  const attendance = payload.attendance
  const guestCount = attendance === 'hadir' ? Number(payload.guestCount) : 0

  if (!name || name.length > 100) {
    throw new RsvpValidationError('Nama wali wajib diisi dan maksimal 100 karakter.')
  }

  if (!['hadir', 'belum'].includes(attendance)) {
    throw new RsvpValidationError('Pilihan kehadiran tidak valid.')
  }

  if (attendance === 'hadir' && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 4)) {
    throw new RsvpValidationError('Jumlah tamu tidak valid.')
  }

  const data = new URLSearchParams({
    name,
    attendance,
    guestCount: String(guestCount),
  })

  let response
  try {
    response = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: data.toString(),
    })
  } catch (error) {
    throw new RsvpUpstreamError('Tidak dapat terhubung ke Google Apps Script.', {
      reason: error instanceof Error ? error.message : 'Unknown network error',
    })
  }

  const responseBody = await response.text()
  if (!response.ok || responseBody.trim() !== 'OK') {
    throw new RsvpUpstreamError('Google Apps Script gagal menyimpan konfirmasi.', {
      status: response.status,
      contentType: response.headers.get('content-type') || 'unknown',
      responseBodyType: getResponseBodyType(responseBody),
      responseBodyLength: responseBody.length,
    })
  }

  return { ok: true }
}
