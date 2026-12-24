import {PDFDocument, StandardFonts, rgb} from 'pdf-lib'
import {drawLogo, loadBrandLogo, savePdf, wrap} from '../../lib/receiptPdf'
import {money} from '../../lib/demo'

const navy = rgb(0.043, 0.141, 0.431)
const ink = rgb(0.059, 0.09, 0.165)
const muted = rgb(0.278, 0.333, 0.412)
const rule = rgb(0.886, 0.91, 0.941)
const width = 390
const height = 720
const margin = 24

// The built-in PDF fonts cover plain Latin text only.
const plain = value => String(value ?? '').replace(/[^\x20-\x7E]/g, '?')

export async function makeGivingStatement(summary, year) {
  const pdf = await PDFDocument.create()
  const logo = await pdf.embedPng(await loadBrandLogo())
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  pdf.setTitle('SKEB Giving statement ' + year)
  let page, y

  function newPage(first) {
    page = pdf.addPage([width, height])
    if (first) {
      drawLogo(page, logo, height - 24)
      y = height - 104
    } else y = height - 44
  }
  const text = (value, x, size, font = regular, color = ink) => page.drawText(plain(value), {x, y, size, font, color})
  const right = (value, size, font = regular, color = ink) => {
    const out = plain(value)
    page.drawText(out, {x: width - margin - font.widthOfTextAtSize(out, size), y, size, font, color})
  }

  newPage(true)
  text('Giving statement ' + year, margin, 20, bold, navy)
  y -= 26
  text(
    summary.count + (summary.count === 1 ? ' gift' : ' gifts') + ', total ' + money(summary.total),
    margin,
    11,
    regular,
    muted
  )
  y -= 26

  Object.entries(summary.byType).forEach(([label, amount]) => {
    text(label, margin, 11)
    right(money(amount), 11, bold)
    y -= 18
  })
  y -= 6
  page.drawLine({start: {x: margin, y}, end: {x: width - margin, y}, thickness: 0.6, color: rule})
  y -= 22
  text('Gifts', margin, 13, bold, navy)
  y -= 22

  summary.items.forEach(item => {
    const lines = wrap(plain(item.to + (item.detail ? ' - ' + item.detail : '')), bold, 10.5, 230)
    const rowHeight = 14 + lines.length * 13 + 8
    if (y - rowHeight < 54) newPage(false)
    text(item.date + '  ' + item.type, margin, 8.5, regular, muted)
    right(money(item.amount), 11, bold)
    y -= 14
    lines.forEach(line => {
      text(line, margin, 10.5, bold)
      y -= 13
    })
    y -= 4
    page.drawLine({start: {x: margin, y}, end: {x: width - margin, y}, thickness: 0.4, color: rule})
    y -= 10
  })

  if (summary.items.length === 0) {
    text('No gifts recorded in ' + year + '.', margin, 11, regular, muted)
    y -= 20
  }
  const note = wrap(
    'Prototype statement for demonstration. It is not a tax receipt and no real money moved.',
    regular,
    8.5,
    width - 2 * margin
  )
  if (y < 70) newPage(false)
  y -= 6
  note.forEach(line => {
    text(line, margin, 8.5, regular, muted)
    y -= 11
  })
  return pdf.save()
}

export async function downloadGivingStatement(summary, year) {
  const bytes = await makeGivingStatement(summary, year)
  await savePdf(bytes, 'skeb-giving-statement-' + year + '.pdf')
}

export async function makeFundRecord(cause, ledger) {
  const pdf = await PDFDocument.create()
  const logo = await pdf.embedPng(await loadBrandLogo())
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  pdf.setTitle('SKEB fund record - ' + plain(cause.name))
  let page = pdf.addPage([width, height]),
    y = height - 104
  drawLogo(page, logo, height - 24)
  const text = (value, x, size, font = regular, color = ink) => page.drawText(plain(value), {x, y, size, font, color})
  const right = (value, size, font = regular, color = ink) =>
    page.drawText(plain(value), {x: width - margin - font.widthOfTextAtSize(plain(value), size), y, size, font, color})
  const room = needed => {
    if (y < needed) {
      page = pdf.addPage([width, height])
      y = height - 44
    }
  }

  wrap(plain(cause.name), bold, 18, width - 2 * margin).forEach(line => {
    text(line, margin, 18, bold, navy)
    y -= 22
  })
  text(cause.org, margin, 11, regular, muted)
  y -= 26
  ;[
    ['Received', ledger.received],
    ['Paid out', ledger.paid],
    ['Fees', ledger.fees],
    ['Still held', ledger.held]
  ].forEach(([label, amount]) => {
    text(label, margin, 11)
    right(money(amount), 11, bold)
    y -= 18
  })
  y -= 12
  for (const entry of ledger.entries) {
    const lines = wrap(plain(entry.title), bold, 10, 220)
    const note =
      entry.kind === 'out'
        ? (entry.proof || 'Awaiting proof') + '. Requested by ' + entry.requested + ', approved by ' + entry.approved
        : ''
    const noteLines = note ? wrap(plain(note), regular, 8, width - 2 * margin) : []
    room(54 + 14 + lines.length * 13 + noteLines.length * 10)
    text(entry.date + '  ' + entry.ref, margin, 8, regular, muted)
    right((entry.kind === 'out' ? '-' : '+') + money(entry.amount), 10.5, bold)
    y -= 13
    lines.forEach(line => {
      text(line, margin, 10, bold)
      y -= 13
    })
    noteLines.forEach(line => {
      text(line, margin, 8, regular, muted)
      y -= 10
    })
    right('Balance ' + money(entry.balance), 8, regular, muted)
    y -= 8
    page.drawLine({start: {x: margin, y}, end: {x: width - margin, y}, thickness: 0.4, color: rule})
    y -= 12
  }
  room(70)
  wrap(
    'Sample record for a prototype. It is not audited and no real money moved.',
    regular,
    8.5,
    width - 2 * margin
  ).forEach(line => {
    text(line, margin, 8.5, regular, muted)
    y -= 11
  })
  return pdf.save()
}

export async function downloadFundRecord(cause, ledger) {
  await savePdf(await makeFundRecord(cause, ledger), 'skeb-fund-record-' + cause.id + '.pdf')
}
