import writeXlsxFile, { type SheetData } from 'write-excel-file/browser'
import { advancePaid, paid, pakistanDay, paymentStatus, remaining, type Order } from './office'

export async function downloadOrdersExcel(orders: Order[]) {
  const headings = ['Receipt ID', 'Order date (PKT)', 'Customer', 'Quotation', 'Package', 'Nights', 'Travellers', 'Billed by',
    'Total PKR', 'Advance PKR', 'Paid PKR', 'Remaining PKR', 'Payment status']
  const text = (value: string) => ({ value, type: String })
  const number = (value: string) => ({ value: Number(value), type: Number, format: '#,##0.00' })
  const rows: SheetData = [
    headings.map(value => ({ value, fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#103E35' })),
    ...orders.map(o => [
      text(o.id), text(pakistanDay(o.created)), text(o.quote.customer), text(o.quote.id), text(o.choice),
      o.quote.totalNights, +o.quote.draft.pax, text(o.billedBy.name),
      number(o.total), number(advancePaid(o)), number(paid(o)), number(remaining(o)), text(paymentStatus(o))
    ])
  ]
  await writeXlsxFile(rows, {
    sheet: 'Recent Orders', columns: [14, 19, 32, 15, 16, 10, 12, 22, 17, 17, 17, 18, 16].map(width => ({ width }))
  }).toFile('zahid-orders-' + pakistanDay() + '.xlsx')
}
