const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbySLzX5wqLVSajoVO7JLzq-wi8Xq1Eh76PRvAuNF3sKHnKdvSxZCMn9_FnPylcLtBaE/exec'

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

export class MessagesUpstreamError extends Error {
  constructor(message, diagnostics) {
    super(message)
    this.name = 'MessagesUpstreamError'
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
  const message = typeof payload.message === 'string' ? payload.message.trim() : ''

  if (!name || name.length > 100) {
    throw new RsvpValidationError('Nama wali wajib diisi dan maksimal 100 karakter.')
  }

  if (!['hadir', 'belum'].includes(attendance)) {
    throw new RsvpValidationError('Pilihan kehadiran tidak valid.')
  }

  if (attendance === 'hadir' && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 4)) {
    throw new RsvpValidationError('Jumlah tamu tidak valid.')
  }

  if (payload.message !== undefined && typeof payload.message !== 'string') {
    throw new RsvpValidationError('Pesan dan doa tidak valid.')
  }

  if (message.length > 500) {
    throw new RsvpValidationError('Pesan dan doa maksimal 500 karakter.')
  }

  const data = new URLSearchParams({
    name,
    attendance,
    guestCount: String(guestCount),
    message,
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
  const responseText = responseBody.trim()
  const messageSaveNotConfirmed = Boolean(message) && responseText === 'OK'
  const expectedResponse = message ? 'OK:MESSAGE_SAVED' : 'OK'
  if (!response.ok || responseText !== expectedResponse) {
    throw new RsvpUpstreamError(
      messageSaveNotConfirmed
        ? 'Google Apps Script belum mengonfirmasi penyimpanan pesan. Deploy ulang Code.gs terbaru.'
        : 'Google Apps Script gagal menyimpan konfirmasi.',
      {
        status: response.status,
        contentType: response.headers.get('content-type') || 'unknown',
        responseBodyType: getResponseBodyType(responseBody),
        responseBodyLength: responseBody.length,
        messageSaveNotConfirmed,
      },
    )
  }

  return { ok: true }
}

export async function getGuestMessagesFromSheet() {
  const messagesUrl = new URL(APPS_SCRIPT_URL)
  messagesUrl.searchParams.set('action', 'messages')

  let response
  try {
    response = await fetch(messagesUrl, { method: 'GET' })
  } catch (error) {
    throw new MessagesUpstreamError('Tidak dapat terhubung ke Google Apps Script.', {
      reason: error instanceof Error ? error.message : 'Unknown network error',
    })
  }

  const responseBody = await response.text()
  let result
  try {
    result = JSON.parse(responseBody)
  } catch {
    const responseBodyType = getResponseBodyType(responseBody)
    throw new MessagesUpstreamError('Google Apps Script mengembalikan data pesan yang tidak valid.', {
      status: response.status,
      contentType: response.headers.get('content-type') || 'unknown',
      responseBodyType,
      responseBodyLength: responseBody.length,
      deploymentHint: responseBodyType === 'html'
        ? 'Pastikan doGet versi terbaru sudah dideploy pada URL Apps Script yang digunakan.'
        : undefined,
    })
  }

  if (!response.ok || !result?.ok || !Array.isArray(result.messages)) {
    throw new MessagesUpstreamError('Google Apps Script gagal mengambil pesan dan doa.', {
      status: response.status,
      contentType: response.headers.get('content-type') || 'unknown',
      responseBodyType: getResponseBodyType(responseBody),
      responseBodyLength: responseBody.length,
    })
  }

  const messages = result.messages.slice(0, 30).map(entry => {
    const name = typeof entry?.name === 'string' ? entry.name.trim() : ''
    const message = typeof entry?.message === 'string' ? entry.message.trim() : ''
    if (!name || name.length > 100 || !message || message.length > 500) {
      throw new MessagesUpstreamError('Google Apps Script mengembalikan format pesan yang tidak valid.', {
        status: response.status,
        responseBodyType: 'json',
      })
    }

    return { name, message }
  })

  return { ok: true, messages }
}
