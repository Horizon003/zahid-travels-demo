import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { dateText, demoNotice, money, type Snapshot } from './domain'

import { advancePaid, paid, pakistanDay, paymentStatus, receiptNotice, remaining, type Order } from './office'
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

async function brandedPdf(company: string, label: string, notice: string, landscape = false) {
  const doc = new jsPDF({ format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true, orientation: landscape ? 'landscape' : 'portrait' })
  const [logo, regular, bold] = await Promise.all([
    rasterLogo(), loadFont('LiberationSans-Regular'), loadFont('LiberationSans-Bold')
  ])
  doc.addFileToVFS('LiberationSans-Regular.ttf', regular)
  doc.addFileToVFS('LiberationSans-Bold.ttf', bold)
  doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal')
  doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold')
  const green = '#103e35'
  const width = doc.internal.pageSize.getWidth()
  doc.setProperties({ title: label, author: company })
  doc.addImage(logo, 'PNG', 16, 14, 15, 15)
  doc.setTextColor(green).setFont('LiberationSans', 'bold').setFontSize(17)
  const companyLines: string[] = doc.splitTextToSize(company, width - 61)
  doc.text(companyLines, 35, 20)
  const titleY = 20 + (companyLines.length - 1) * 7
  doc.setFont('LiberationSans', 'normal').setFontSize(10).text(label, 35, titleY + 6)
  const warningY = titleY + 16
  doc.setFillColor('#fff3da').roundedRect(16, warningY, width - 32, 10, 2, 2, 'F')
  doc.setTextColor('#75450b').setFont('LiberationSans', 'bold').setFontSize(9).text(notice, width / 2, warningY + 6.3, { align: 'center' })
  return { doc, start: warningY + 21 }
}

export async function downloadPdf(q: Snapshot) {
  const { doc, start } = await brandedPdf(q.draft.settings.company, 'UMRAH PACKAGE QUOTATION', demoNotice)
  let y = start
  const text = '#182b27'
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


const tableOptions = {
  theme: 'striped' as const, headStyles: { fillColor: [16, 62, 53] as [number, number, number], textColor: 255 },
  margin: { left: 16, right: 16, top: 16, bottom: 16 },
  styles: { font: 'LiberationSans', fontSize: 9, cellPadding: 2.6 }
}
const currency = (value: string) => 'PKR ' + money(value)
export async function downloadReceipt(o: Order) {
  const { doc, start } = await brandedPdf(o.quote.draft.settings.company, 'BOOKING RECEIPT · ' + o.id, receiptNotice)
  const q = o.quote
  autoTable(doc, {
    ...tableOptions, startY: start, head: [['Receipt details', o.id]],
    body: [
      ['Customer', q.customer], ['Selected package', o.choice + ' · ' + q.draft.pax + ' travellers'],
      ['Issued', dateText(pakistanDay(o.created))], ['Billed by', o.billedBy.name], ['Quotation', q.id],
      ['Travel dates', dateText(q.draft.arrival) + ' – ' + dateText(q.checkout) + ' · ' + q.totalNights + ' nights'],
      ...q.hotels.map(h => [h.city, h.name + ' · ' + h.nights + ' nights']),
      ['Flights', q.airline], ['Includes', q.includes.join(', ')],
      ['Price per traveller', currency(o.unitPrice)], ['Total bill', currency(o.total)],
      ['Booking advance', currency(advancePaid(o))], ['Total received', currency(paid(o))], ['Remaining balance', currency(remaining(o))]
    ]
  })
  if (o.payments.length) {
    const last = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
    autoTable(doc, {
      ...tableOptions, startY: last + 7, head: [['Payment', 'Date', 'Recorded by', 'Amount']],
      body: o.payments.map(p => [p.id, dateText(pakistanDay(p.at)), p.by.name, currency(p.amount)])
    })
  }
  doc.save(o.id + '-receipt.pdf')
}

export async function downloadOrderReport(orders: Order[], company: string, period: string) {
  const { doc, start } = await brandedPdf(company, 'RECENT ORDERS REPORT', 'DEMO REPORT — SAMPLE DATA', true)
  doc.setFont('LiberationSans', 'bold').setFontSize(12).setTextColor('#103e35')
  doc.text(period + ' · ' + orders.length + ' orders', 16, start)
  autoTable(doc, {
    ...tableOptions, startY: start + 5,
    head: [['Receipt', 'Date (PKT)', 'Customer', 'Package', 'Billed by', 'Total PKR', 'Advance PKR', 'Paid PKR', 'Due PKR', 'Status']],
    body: orders.map(o => [o.id, dateText(pakistanDay(o.created)), o.quote.customer, o.choice + ' · ' + o.quote.totalNights + ' nights',
      o.billedBy.name, money(o.total), money(advancePaid(o)), money(paid(o)), money(remaining(o)), paymentStatus(o)])
  })
  doc.save('zahid-orders-' + pakistanDay() + '.pdf')
}
