import {money} from './demo'

export const receiptLogo = '/brand/skeb-navy.png'
export const receiptBrand = ''
export const receiptNotice = 'Demo receipt. No money moved.'

export function receiptDetails(item) {
  return {
    amount: money(Math.abs(item.amount)),
    rows: [
      ['Status', 'Successful'],
      ['Recipient', item.name],
      ['Date', item.date],
      ['Reference', item.reference?.trim() || item.id],
      ...(item.reference?.trim() && item.reference.trim() !== item.id ? [['Transaction ID', item.id]] : []),
      ['Category', item.category],
      ...(item.zakatType ? [['Zakat type', item.zakatType]] : []),
      ...(item.orderRef ? [['Order', item.orderRef]] : []),
      ...(item.invoiceRef ? [['Invoice', item.invoiceRef]] : []),
      ...(item.ticketRef ? [['Ticket', item.ticketRef]] : []),
      ...(item.certificate
        ? [
            ['Plan', item.plan],
            ['Certificate', item.certificate]
          ]
        : []),
      ...(item.giftType
        ? [
            ['Giving type', item.giftType],
            ['Cause', item.cause]
          ]
        : []),
      ...(item.bank
        ? [
            ['Bank', item.bank],
            ['Account', '•••• ' + item.account]
          ]
        : [])
    ]
  }
}
