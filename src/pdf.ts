import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { dateText, demoNotice, type Snapshot } from './domain'

import { priceRows } from './quote-text'

async function rasterLogo() {
  const image = new Image()
  image.src = '/brand/logo-mark.svg'
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 240
  canvas.height = 240
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Logo rendering unavailable')
  ctx.drawImage(image, 0, 0, 240, 240)
  return canvas.toDataURL('image/png')
}

async function loadFont(name: string) {
  const response = await fetch('/fonts/' + name + '.ttf')
  if (!response.ok) throw new Error('PDF font unavailable')
  const font = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(font)
  })
}

export async function downloadPdf(q: Snapshot) {
  const doc = new jsPDF({ format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true })
  const [logo, regular, bold] = await Promise.all([
    rasterLogo(), loadFont('LiberationSans-Regular'), loadFont('LiberationSans-Bold')
  ])
  doc.addFileToVFS('LiberationSans-Regular.ttf', regular)
  doc.addFileToVFS('LiberationSans-Bold.ttf', bold)
  doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal')
  doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold')
  const green = '#103e35'
  const text = '#182b27'
  doc.setProperties({ title: q.id + ' · Umrah quotation', author: q.draft.settings.company })
  doc.addImage(logo, 'PNG', 16, 14, 15, 15)
  doc.setTextColor(green).setFont('LiberationSans', 'bold').setFontSize(17)
  const companyLines: string[] = doc.splitTextToSize(q.draft.settings.company, 149)
  doc.text(companyLines, 35, 20)
  const titleY = 20 + (companyLines.length - 1) * 7
  doc.setFont('LiberationSans', 'normal').setFontSize(10).text('UMRAH PACKAGE QUOTATION', 35, titleY + 6)
  const warningY = titleY + 16
  doc.setFillColor('#fff3da').roundedRect(16, warningY, 178, 10, 2, 2, 'F')
  doc.setTextColor('#75450b').setFont('LiberationSans', 'bold').setFontSize(9).text(demoNotice, 105, warningY + 6.3, { align: 'center' })
  let y = warningY + 21
  const write = (value: string, size = 10, bold = false) => {
    doc.setFont('LiberationSans', bold ? 'bold' : 'normal').setTextColor(text).setFontSize(size)
    const lines: string[] = doc.splitTextToSize(value, 178)
    const lineHeight = size * .43 + .5
    for (const line of lines) {
      if (y > 272) { doc.addPage(); y = 19 }
      doc.text(line, 16, y)
      y += lineHeight
    }
  }
  write(q.id, 17, true)
  write(q.customer + '  |  Issued ' + dateText(q.created.slice(0, 10)))
  write(`${dateText(q.draft.arrival)} to ${dateText(q.checkout)}  |  ${q.totalNights} nights`)
  y += 4
  for (const h of q.hotels) {
    write(h.city, 11, true)
    write(h.name + '  |  ' + h.distance + ' m  |  ' + h.nights + ' nights')
    write(dateText(h.from) + ' to ' + dateText(h.to), 9)
    y += 3
  }
  write('Airline: ' + q.airline)
  write('Prices per person', 12, true)
  autoTable(doc, {
    startY: y + 1, margin: { left: 16, right: 16, bottom: 22 }, head: [['Room category', 'Price per person']],
    body: priceRows(q), theme: 'striped', headStyles: { fillColor: [16, 62, 53], textColor: 255 }, columnStyles: { 1: { halign: 'right' } },
    styles: { font: 'LiberationSans', fontSize: 10, cellPadding: 2.8, textColor: [24, 43, 39] }
  })
  const result = doc as jsPDF & { lastAutoTable: { finalY: number } }
  y = result.lastAutoTable.finalY + 8
  write('Included: ' + q.includes.join(', '))
  write('Excluded: ' + (q.excludes.join(', ') || 'None listed'))
  y += 2
  write('Valid through ' + dateText(q.validUntil) + '. Subject to availability.', 9)
  const contacts = [q.draft.settings.email, q.draft.settings.phone].filter(Boolean)
  if (contacts.length) write(contacts.join('  |  '), 9)
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page).setTextColor('#52655f').setFontSize(8)
    doc.text(demoNotice, 16, 284)
    doc.text(String(page) + ' / ' + doc.getNumberOfPages(), 194, 284, { align: 'right' })
  }
  doc.save(q.id + '.pdf')
}
