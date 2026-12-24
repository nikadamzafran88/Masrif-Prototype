import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fromMarket, moveStock, nextAction, shopView} from '../src/modules/business/orders.js'

const entry = {
  id: 'MKT-1',
  placedAt: 1,
  items: [{productId: 's1', name: 'Case', variant: '', qty: 2, price: 100}],
  total: 200,
  method: 'Pickup',
  date: '2026-12-11'
}

test('a market order reaches the shop and takes stock', () => {
  const order = fromMarket(entry, '')
  assert.equal(order.status, 'New')
  assert.equal(order.market, true)
  assert.equal(moveStock([{id: 's1', stock: 5}], order.lines, -1)[0].stock, 3)
})

test('the next step depends on pickup or delivery', () => {
  assert.equal(nextAction({status: 'Accepted', method: 'Pickup'}), 'Mark as ready')
  assert.equal(nextAction({status: 'Accepted', method: 'Delivery'}), 'Send out for delivery')
  assert.equal(nextAction({status: 'Cancelled', method: 'Pickup'}), '')
})

test('an order the buyer cancelled is cancelled for the shop', () => {
  const view = shopView(fromMarket(entry, ''), {escrow: 'refunded', refundReason: 'Cancelled before preparing'})
  assert.equal(view.status, 'Cancelled')
  assert.equal(view.reason, 'Cancelled before preparing')
})

test('a shop has defaults, and the seller can change what buyers see', async () => {
  const {shopOf, hoursText} = await import('../src/modules/market/data.js')
  assert.equal(shopOf({shopName: 'A'}).delivery, true)
  const shop = shopOf({shopName: 'A', delivery: false, paused: true, days: ['Mon', 'Tue', 'Wed']})
  assert.equal(shop.closed, true)
  assert.equal(shop.delivery, false)
  assert.equal(hoursText(shop), 'Mon to Wed, 09:00 to 17:00')
})

test('food: extras make their own cart line, and a food shop closes after hours', async () => {
  const {addLine, shopOf} = await import('../src/modules/market/data.js')
  let items = addLine([], {productId: 'p3', qty: 1}, 10)
  items = addLine(items, {productId: 'p3', extras: ['Fried egg'], note: 'No sambal', qty: 2}, 10)
  assert.equal(items.length, 2)
  const food = {shopName: 'A', category: 'Food and drink', days: ['Fri'], opensAt: '09:00', closesAt: '17:00'}
  assert.equal(shopOf(food, new Date(2026, 11, 11, 12)).closed, false)
  assert.equal(shopOf(food, new Date(2026, 11, 11, 20)).closed, true)
  assert.equal(shopOf({...food, category: 'Other'}, new Date(2026, 11, 11, 20)).closed, false)
})
