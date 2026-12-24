/* The shop's side of an order. Pure functions: no screens and no storage. */

/* Contact details for the three sample orders. Made up for the prototype. */
const sample = {
  'SO-1001': {phone: '+60 10 000 0001', note: 'I will collect after my 4pm class.'},
  'SO-1002': {
    phone: '+60 10 000 0002',
    address: 'Hostel block B, room 214, UMPSA',
    note: 'Please call when you arrive.'
  },
  'SO-0999': {phone: '+60 10 000 0003'}
}

export const orderBuckets = [
  ['new', 'New', ['New']],
  ['progress', 'In progress', ['Accepted', 'Packed']],
  ['history', 'History', ['Completed', 'Cancelled']]
]
export const declineReasons = ['Out of stock', 'Cannot meet the time', 'Buyer asked to cancel', 'Other']
export const quickReplies = [
  'Your order is being prepared.',
  'Your order is ready.',
  'I am on the way.',
  'Sorry, it will be a bit late.'
]

export const stepsFor = method =>
  method === 'Delivery'
    ? ['Placed', 'Accepted', 'On the way', 'Delivered']
    : ['Placed', 'Accepted', 'Ready', 'Collected']
export const stepOf = status => ({New: 0, Accepted: 1, Packed: 2, Completed: 3})[status] ?? 0
export const statusLabel = order =>
  order.status === 'Packed'
    ? stepsFor(order.method)[2]
    : order.status === 'Completed'
      ? stepsFor(order.method)[3]
      : order.status
export const nextStatus = status => ({New: 'Accepted', Accepted: 'Packed', Packed: 'Completed'})[status] || ''
export function nextAction(order) {
  const delivery = order.method === 'Delivery'
  return (
    {
      New: 'Accept order',
      Accepted: delivery ? 'Send out for delivery' : 'Mark as ready',
      Packed: delivery ? 'Mark as delivered' : 'Mark as collected'
    }[order.status] || ''
  )
}

/* Adds details and the buyer's side: an order the buyer cancelled or was refunded for is cancelled for the shop too. */
export function shopView(order, buyer) {
  const refunded = buyer?.escrow === 'refunded'
  return {
    ...sample[order.id],
    ...order,
    status: refunded ? 'Cancelled' : order.status,
    reason: order.reason || (refunded ? buyer.refundReason : ''),
    messages: (buyer ? buyer.messages : order.messages) || []
  }
}

/* What the shop receives when a buyer places an order in SKEB Market. */
export function fromMarket(entry, address) {
  return {
    id: entry.id,
    buyer: 'Demo buyer',
    phone: '+60 10 000 0000',
    address,
    market: true,
    placedAt: entry.placedAt,
    lines: entry.items.map(line => ({
      productId: line.productId,
      name: line.name,
      variant: line.variant,
      extras: line.extras,
      note: line.note,
      qty: line.qty,
      price: line.price
    })),
    total: entry.total,
    method: entry.method,
    status: 'New',
    date: entry.date,
    paid: false
  }
}

/* sign -1 takes the ordered items out of stock, +1 puts them back. */
export const moveStock = (products, lines, sign) =>
  products.map(product => {
    const qty = lines.filter(line => line.productId === product.id).reduce((sum, line) => sum + line.qty, 0)
    return qty ? {...product, stock: Math.max(0, product.stock + sign * qty)} : product
  })
