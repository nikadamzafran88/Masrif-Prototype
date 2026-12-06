import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { drawLogo, loadBrandLogo, savePdf, wrap } from '../../receiptPdf'
import { money } from '../../demo'

const navy = rgb(.043, .141, .431)
const ink = rgb(.059, .09, .165)
const muted = rgb(.278, .333, .412)
const rule = rgb(.886, .91, .941)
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
    if (first) { drawLogo(page, logo, height - 24); y = height - 104 } else y = height - 44
  }
  const text = (value, x, size, font = regular, color = ink) => page.drawText(plain(value), {x, y, size, font, color})
  const right = (value, size, font = regular, color = ink) => {
    const out = plain(value)
    page.drawText(out, {x: width - margin - font.widthOfTextAtSize(out, size), y, size, font, color})
  }

  newPage(true)
  text('Giving statement ' + year, margin, 20, bold, navy); y -= 26
  text(summary.count + (summary.count === 1 ? ' gift' : ' gifts') + ', total ' + money(summary.total), margin, 11, regular, muted); y -= 26

  Object.entries(summary.byType).forEach(([label, amount]) => {
    text(label, margin, 11); right(money(amount), 11, bold); y -= 18
  })
  y -= 6
  page.drawLine({start: {x: margin, y}, end: {x: width - margin, y}, thickness: .6, color: rule}); y -= 22
  text('Gifts', margin, 13, bold, navy); y -= 22

  summary.items.forEach(item => {
    const lines = wrap(plain(item.to + (item.detail ? ' - ' + item.detail : '')), bold, 10.5, 230)
    const rowHeight = 14 + lines.length * 13 + 8
    if (y - rowHeight < 54) newPage(false)
    text(item.date + '  ' + item.type, margin, 8.5, regular, muted); right(money(item.amount), 11, bold); y -= 14
    lines.forEach(line => { text(line, margin, 10.5, bold); y -= 13 })
    y -= 4
    page.drawLine({start: {x: margin, y}, end: {x: width - margin, y}, thickness: .4, color: rule}); y -= 10
  })

  if (summary.items.length === 0) { text('No gifts recorded in ' + year + '.', margin, 11, regular, muted); y -= 20 }
  const note = wrap('Prototype statement for demonstration. It is not a tax receipt and no real money moved.', regular, 8.5, width - 2 * margin)
  if (y < 70) newPage(false)
  y -= 6
  note.forEach(line => { text(line, margin, 8.5, regular, muted); y -= 11 })
  return pdf.save()
}

export async function downloadGivingStatement(summary, year) {
  const bytes = await makeGivingStatement(summary, year)
  await savePdf(bytes, 'skeb-giving-statement-' + year + '.pdf')
}
