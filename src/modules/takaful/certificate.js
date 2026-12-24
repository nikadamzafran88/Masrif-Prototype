import {PDFDocument, StandardFonts, rgb} from 'pdf-lib'
import {drawLogo, loadBrandLogo, savePdf, wrap} from '../../lib/receiptPdf'
import {dataUrlBytes} from '../../lib/saveFile'
import {money} from '../../lib/demo'
import {fmt, operator, planById} from './data'

const navy = rgb(0.043, 0.141, 0.431)
const ink = rgb(0.059, 0.09, 0.165)
const muted = rgb(0.278, 0.333, 0.412)
const rule = rgb(0.886, 0.91, 0.941)
const width = 390
const margin = 24

// The built-in PDF fonts cover plain Latin text only.
const plain = value => String(value ?? '').replace(/[^\x20-\x7E]/g, '?')

export function certificateRows(policy) {
  const plan = planById(policy.planId)
  return [
    ['Certificate number', policy.id],
    ['Takaful operator', operator.name],
    ['Plan', plan.name],
    ['Covered person', policy.insured || policy.holder],
    ['Certificate holder', policy.holder],
    ...(policy.child ? [['Education fund for', policy.child]] : []),
    ['Cover', money(plan.cover)],
    ['Valid from', fmt(policy.validFrom)],
    ['Valid until', fmt(policy.validUntil)],
    ['Nominee', policy.nominee.name + ' (' + policy.nominee.relationship + ')'],
    ['Contribution paid', money(policy.contribution) + (policy.frequency === 'Monthly' ? ' (first month)' : '')]
  ]
}

export async function makeCertificate(policy) {
  const pdf = await PDFDocument.create()
  const logo = await pdf.embedPng(await loadBrandLogo())
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const rows = certificateRows(policy).map(([label, value]) => ({label, lines: wrap(plain(value), bold, 11, 200)}))
  const rowHeights = rows.map(row => Math.max(30, row.lines.length * 14 + 16))
  const height = 250 + rowHeights.reduce((sum, h) => sum + h, 0) + 190
  const page = pdf.addPage([width, height])
  pdf.setTitle('SKEB Takaful certificate ' + policy.id)
  drawLogo(page, logo, height - 28)
  const center = (value, y, size, font = regular, color = ink) =>
    page.drawText(plain(value), {x: (width - font.widthOfTextAtSize(plain(value), size)) / 2, y, size, font, color})
  center('Takaful certificate', height - 100, 20, bold, navy)
  center('Sample certificate for the prototype', height - 120, 10, regular, muted)

  let y = height - 156
  rows.forEach((row, i) => {
    page.drawLine({start: {x: margin, y: y + 8}, end: {x: width - margin, y: y + 8}, thickness: 0.5, color: rule})
    page.drawText(plain(row.label), {x: margin, y: y - 8, size: 10, font: regular, color: muted})
    row.lines.forEach((line, j) =>
      page.drawText(line, {
        x: width - margin - bold.widthOfTextAtSize(line, 11),
        y: y - 8 - j * 14,
        size: 11,
        font: bold,
        color: ink
      })
    )
    y -= rowHeights[i]
  })

  const QR = (await import('qrcode')).default
  const qr = await pdf.embedPng(dataUrlBytes(await QR.toDataURL('SKEB-TAKAFUL:' + policy.id, {width: 240, margin: 2})))
  page.drawImage(qr, {x: (width - 110) / 2, y: y - 120, width: 110, height: 110})
  center('Scan to check this certificate', y - 136, 9, regular, muted)
  wrap(
    'Prototype certificate for demonstration only. It is not a real takaful contract and nothing is insured.',
    regular,
    8.5,
    width - 2 * margin
  ).forEach((line, i) => center(line, y - 160 - i * 11, 8.5, regular, muted))
  return pdf.save()
}

export async function downloadCertificate(policy) {
  await savePdf(await makeCertificate(policy), 'skeb-takaful-certificate-' + policy.id + '.pdf')
}
