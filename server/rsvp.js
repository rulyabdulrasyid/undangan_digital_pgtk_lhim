const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyWWQxLlNkRRQJwVG5KJoqgyaOz_f2e4aKcFHgTLkcd_BsKTJtFyK6ArDkSUtls1IpM/exec'

export class RsvpValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'RsvpValidationError'
  }
}

export class RsvpUpstreamError extends Error {
  constructor(message) {
    super(message)
    this.name = 'RsvpUpstreamError'
  }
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
  } catch {
    throw new RsvpUpstreamError('Tidak dapat terhubung ke Google Apps Script.')
  }

  const responseBody = await response.text()
  if (!response.ok || responseBody.trim() !== 'OK') {
    throw new RsvpUpstreamError('Google Apps Script gagal menyimpan konfirmasi.')
  }

  return { ok: true }
}
