import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import {
  getGuestMessagesFromSheet,
  MessagesUpstreamError,
  RsvpUpstreamError,
  RsvpValidationError,
  submitRsvpToSheet,
} from './rsvp.js'

const originalFetch = globalThis.fetch
const appsScript = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8')

afterEach(() => {
  globalThis.fetch = originalFetch
})

test('Apps Script appends the five RSVP values in spreadsheet column order', () => {
  let appendedRow
  let openedSheetId
  let selectedSheetName
  const sheet = { appendRow: row => { appendedRow = row } }
  const context = {
    Date,
    SpreadsheetApp: {
      openById: id => {
        openedSheetId = id
        return {
          getSheetByName: name => {
            selectedSheetName = name
            return sheet
          },
        }
      },
    },
    ContentService: {
      createTextOutput: content => ({ content }),
    },
  }

  vm.runInNewContext(appsScript, context)
  const result = vm.runInNewContext(
    "doPost({ parameter: { name: 'Bunda Rani', attendance: 'hadir', guestCount: '2', message: 'Semangat!' } })",
    context,
  )

  assert.equal(openedSheetId, '165yZ53K-ZzyL_by-2ThjHxWC8KxCECJaJ8cx7Z8J4P0')
  assert.equal(selectedSheetName, 'RSVP')
  assert.ok(appendedRow[0] instanceof Date)
  assert.deepEqual(Array.from(appendedRow.slice(1)), ['Bunda Rani', 'Hadir', 2, 'Semangat!'])
  assert.equal(result.content, 'OK:MESSAGE_SAVED')
})

test('Apps Script reads named messages from the last spreadsheet column', () => {
  const rows = [
    ['time 1', 'Ayah pertama', 'Hadir', '1', 'Doa pertama'],
    ['time 2', 'Bunda tanpa pesan', 'Hadir', '2', ''],
    ['time 3', 'Bunda terbaru', 'Berhalangan', '0', 'Doa terbaru'],
  ]
  const context = {
    Date,
    SpreadsheetApp: {
      openById: () => ({
        getSheetByName: () => ({
          getLastRow: () => 4,
          getRange: () => ({ getDisplayValues: () => rows }),
        }),
      }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: content => ({
        content,
        setMimeType(mimeType) {
          this.mimeType = mimeType
          return this
        },
      }),
    },
  }

  vm.runInNewContext(appsScript, context)
  const result = vm.runInNewContext(
    "doGet({ parameter: { action: 'messages' } })",
    context,
  )

  assert.equal(result.mimeType, 'application/json')
  assert.deepEqual(JSON.parse(result.content), {
    ok: true,
    messages: [
      { name: 'Bunda terbaru', message: 'Doa terbaru' },
      { name: 'Ayah pertama', message: 'Doa pertama' },
    ],
  })
})

test('submits the optional message with the RSVP', async () => {
  let submittedData
  globalThis.fetch = async (_url, options) => {
    submittedData = new URLSearchParams(options.body)
    return { ok: true, text: async () => 'OK:MESSAGE_SAVED' }
  }

  const result = await submitRsvpToSheet({
    name: 'Ayah Bunda',
    attendance: 'hadir',
    guestCount: 2,
    message: 'Semoga acara berjalan lancar.',
  })

  assert.deepEqual(result, { ok: true })
  assert.equal(submittedData.get('message'), 'Semoga acara berjalan lancar.')
})

test('accepts an RSVP without a message when Apps Script acknowledges the row', async () => {
  let submittedData
  globalThis.fetch = async (_url, options) => {
    submittedData = new URLSearchParams(options.body)
    return { ok: true, text: async () => 'OK' }
  }

  const result = await submitRsvpToSheet({
    name: 'Ayah Bunda',
    attendance: 'belum',
    guestCount: 0,
  })

  assert.deepEqual(result, { ok: true })
  assert.equal(submittedData.get('guestCount'), '0')
  assert.equal(submittedData.get('message'), '')
})

test('does not report a message saved when the deployed script only returns the old RSVP acknowledgement', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    headers: { get: () => 'text/plain' },
    text: async () => 'OK',
  })

  await assert.rejects(
    submitRsvpToSheet({
      name: 'Ayah Bunda',
      attendance: 'hadir',
      guestCount: 2,
      message: 'Semoga acara berjalan lancar.',
    }),
    error => error instanceof RsvpUpstreamError && error.diagnostics.messageSaveNotConfirmed,
  )
})

test('rejects messages longer than 500 characters before contacting Sheets', async () => {
  let wasRequested = false
  globalThis.fetch = async () => {
    wasRequested = true
    throw new Error('Should not contact the upstream API')
  }

  await assert.rejects(
    submitRsvpToSheet({
      name: 'Ayah Bunda',
      attendance: 'belum',
      message: 'x'.repeat(501),
    }),
    RsvpValidationError,
  )
  assert.equal(wasRequested, false)
})

test('loads public messages through the Apps Script GET action', async () => {
  let requestedUrl
  globalThis.fetch = async url => {
    requestedUrl = new URL(url)
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify({
        ok: true,
        messages: [{ name: 'Ayah Bunda', message: 'Doa terbaik.' }],
      }),
    }
  }

  const result = await getGuestMessagesFromSheet()

  assert.equal(requestedUrl.searchParams.get('action'), 'messages')
  assert.deepEqual(result, {
    ok: true,
    messages: [{ name: 'Ayah Bunda', message: 'Doa terbaik.' }],
  })
})

test('identifies an Apps Script deployment that does not return JSON for messages', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    headers: { get: () => 'text/html; charset=utf-8' },
    text: async () => '<!DOCTYPE html><html><title>Error</title></html>',
  })

  await assert.rejects(
    getGuestMessagesFromSheet(),
    error => error instanceof MessagesUpstreamError
      && error.diagnostics.deploymentHint.includes('doGet'),
  )
})
