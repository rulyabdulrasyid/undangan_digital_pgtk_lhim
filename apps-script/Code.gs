const SPREADSHEET_ID = '165yZ53K-ZzyL_by-2ThjHxWC8KxCECJaJ8cx7Z8J4P0';
const SHEET_NAME = 'RSVP';

function doPost(e) {
  const data = e && e.parameter ? e.parameter : {};
  const name = String(data.name || '').trim();
  const attendance = String(data.attendance || '');
  const guestCount = attendance === 'hadir' ? Number(data.guestCount) : 0;
  const message = String(data.message || '').trim();

  if (!name || name.length > 100) throw new Error('Nama wali tidak valid.');
  if (!['hadir', 'belum'].includes(attendance)) throw new Error('Pilihan kehadiran tidak valid.');
  if (attendance === 'hadir' && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 4)) {
    throw new Error('Jumlah tamu tidak valid.');
  }
  if (message.length > 500) throw new Error('Pesan dan doa maksimal 500 karakter.');

  const sheet = getRsvpSheet();
  sheet.appendRow([
    new Date(),
    name,
    attendance === 'hadir' ? 'Hadir' : 'Berhalangan',
    guestCount,
    message,
  ]);

  return ContentService.createTextOutput(message ? 'OK:MESSAGE_SAVED' : 'OK');
}

function doGet(e) {
  if (!e || !e.parameter || e.parameter.action !== 'messages') {
    return createJsonResponse({ ok: false, error: 'Unsupported action.' });
  }

  try {
    const sheet = getRsvpSheet();
    const lastRow = sheet.getLastRow();
    const messages = [];

    if (lastRow > 1) {
      const rows = sheet.getRange(2, 1, lastRow - 1, 5).getDisplayValues();
      for (let index = rows.length - 1; index >= 0 && messages.length < 30; index -= 1) {
        const name = String(rows[index][1] || '').trim();
        const message = String(rows[index][4] || '').trim();
        if (name && message) messages.push({ name, message });
      }
    }

    return createJsonResponse({ ok: true, messages });
  } catch (error) {
    console.error('Unable to load public RSVP messages.', error);
    return createJsonResponse({ ok: false, error: 'Unable to load messages.' });
  }
}

function getRsvpSheet() {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Tab "' + SHEET_NAME + '" tidak ditemukan.');
  return sheet;
}

function createJsonResponse(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
