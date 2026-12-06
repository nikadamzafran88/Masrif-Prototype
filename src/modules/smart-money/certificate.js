import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { drawLogo, loadBrandLogo, savePdf, wrap } from '../../receiptPdf'
import { badges } from './data'

const navy = rgb(.043, .141, .431)
const ink = rgb(.059, .09, .165)
const muted = rgb(.278, .333, .412)
const width = 390
const height = 520
const margin = 28

// The built-in PDF fonts cover plain Latin text only.
const plain = value => String(value ?? '').replace(/[^\x20-\x7E]/g, '?')

export async function makeCertificate({name, date, earned}) {
  const pdf = await PDFDocument.create()
  const logo = await pdf.embedPng(await loadBrandLogo())
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const page = pdf.addPage([width, height])
  pdf.setTitle('SKEB Smart Money certificate')
  page.drawRectangle({x: 12, y: 12, width: width - 24, height: height - 24, borderColor: navy, borderWidth: 1.5})
  drawLogo(page, logo, height - 40)
  const center = (value, y, size, font = regular, color = ink) =>
    page.drawText(plain(value), {x: (width - font.widthOfTextAtSize(plain(value), size)) / 2, y, size, font, color})
  center('Certificate of completion', height - 130, 22, bold, navy)
  center('This is to recognise', height - 168, 11, regular, muted)
  center(name, height - 204, 24, bold)
  wrap('for finishing all four learning paths in SKEB Smart Money: budgeting, Islamic banking, halal and haram money, and saving and investing.', regular, 11, width - 2 * margin - 20)
    .forEach((line, i) => center(line, height - 240 - i * 15, 11, regular, ink))
  center('Badges earned: ' + earned, height - 340, 11, bold, navy)
  center('Date: ' + date, height - 362, 11, regular, muted)
  wrap('Sample certificate for the prototype. It is not an accredited qualification.', regular, 8.5, width - 2 * margin)
    .forEach((line, i) => center(line, 52 - i * 11, 8.5, regular, muted))
  return pdf.save()
}

export async function downloadCertificate(details) {
  await savePdf(await makeCertificate(details), 'skeb-smart-money-certificate.pdf')
}

export const badgeCount = ids => Object.keys(ids).filter(id => badges.some(badge => badge.id === id)).length
