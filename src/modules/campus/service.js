/* SKEB Campus rules: opening hours, menus with merchant edits, pickup times, the order stages, refunds, sales and the activity record.
   Pure functions that take the time as milliseconds, so they can be tested without the screens. Money is in sen. */

import { finals, stageSeconds, stages } from './data.js'

export const isoDay = (date = new Date()) => {
  const d = new Date(date)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const minutesOf = clock => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5))
export const clockOf = minutes => String(Math.floor(minutes / 60) % 24).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
export const minuteNow = now => { const d = new Date(now); return d.getHours() * 60 + d.getMinutes() }
export const newRef = () => 'CMP-' + crypto.randomUUID().slice(0, 6).toUpperCase()

/* ----- stalls and menus ----- */
export const isOpen = (stall, minute) => minute >= minutesOf(stall.from) && minute < minutesOf(stall.to)
export const hoursText = stall => stall.from + ' to ' + stall.to
export const closedText = (stall, minute) => minute < minutesOf(stall.from) ? 'Opens at ' + stall.from : 'Closed for today. Opens at ' + stall.from

/* Merchant edits sit on top of the sample menu. */
export const menuOf = (stall, edits = {}) => stall.menu.map(entry => ({...entry, ...(edits[entry.id] || {})}))
export const lineTotal = (menu, cart) => menu.reduce((sum, entry) => sum + entry.price * (cart[entry.id] || 0), 0)
export const cartLines = (menu, cart) => menu.filter(entry => cart[entry.id] > 0).map(entry => ({id: entry.id, name: entry.name, price: entry.price, qty: cart[entry.id]}))
export const cartCount = cart => Object.values(cart).reduce((sum, qty) => sum + qty, 0)

/* Items that were sold out after they were added cannot be paid for. */
export const soldOutInCart = (menu, cart) => menu.filter(entry => cart[entry.id] > 0 && entry.sold).map(entry => entry.name)

/* Pickup times: 15 minutes apart, starting at least 15 minutes from now, until the stall closes. */
export function pickupSlots(stall, minute, count = 4) {
  const slots = [], close = minutesOf(stall.to)
  let t = Math.ceil((minute + 15) / 15) * 15
  while (slots.length < count && t <= close) { slots.push(clockOf(t)); t += 15 }
  return slots
}

/* ----- orders ----- */
const autoIndex = (order, now) => stageSeconds.reduce((index, from, i) => (now - order.placedAt) / 1000 >= from ? i : index, 0)

/* The stage comes from the clock, and the merchant can move it forward by hand. A busy stall declines after the first step.
   Collected, declined and cancelled are final. */
export function stageOf(order, now, stall) {
  if (order.final) return order.final
  if (stall && stall.busy && now - order.placedAt >= stageSeconds[1] * 1000 && !order.accepted) return 'Declined'
  const manual = order.stage ? stages.indexOf(order.stage) : -1
  return stages[Math.max(autoIndex(order, now), manual)]
}
export const isFinal = stage => finals.includes(stage)
export const canCancel = (order, now, stall) => stageOf(order, now, stall) === 'Sent'
export const canCollect = (order, now, stall) => stageOf(order, now, stall) === 'Ready'
export const queueNumber = order => 'A' + String(parseInt(order.ref.slice(-3), 36) % 90 + 10)

/* An order that ended without being collected, and has not been paid back yet. */
export const refundDue = (order, now, stall) => ['Declined', 'Cancelled'].includes(stageOf(order, now, stall)) && !order.refunded

/* Moves an order to its final stage once, so the refund and the alert happen once. */
export function settleStage(order, now, stall) {
  const stage = stageOf(order, now, stall)
  return isFinal(stage) && !order.final ? {...order, final: stage} : order
}

/* ----- merchant ----- */
export const ordersFor = (orders, stallId) => orders.filter(order => order.stallId === stallId)
export function salesFor(orders, stallId, today, now, stall) {
  const mine = ordersFor(orders, stallId).filter(order => order.date === today)
  const counted = mine.filter(order => !['Declined', 'Cancelled'].includes(stageOf(order, now, stall)))
  const collected = counted.filter(order => stageOf(order, now, stall) === 'Collected')
  const sum = list => list.reduce((total, order) => total + order.total, 0)
  return {orders: counted.length, sales: sum(counted), payout: sum(collected), waiting: sum(counted) - sum(collected)}
}

/* ----- activity record ----- */
/* One timeline from class check-ins, event tickets and campus orders, newest first. */
export function activityRecord({attendance = [], registrations = [], events = [], orders = []}) {
  const eventName = id => (events.find(entry => entry.id === id) || {name: 'Campus event'}).name
  return [
    ...attendance.map(entry => ({id: 'a' + entry.id, kind: 'Class', text: 'Checked in to ' + entry.name, at: entry.at})),
    ...registrations.map(entry => ({id: 'r' + entry.id, kind: 'Event', text: 'Ticket for ' + eventName(entry.eventId), at: entry.at})),
    ...orders.filter(order => order.final !== 'Declined' && order.final !== 'Cancelled').map(order => ({id: 'o' + order.id, kind: 'Order', text: order.stallName + ' · ' + order.ref, at: order.placedAt})),
  ].sort((a, b) => b.at - a.at)
}
export function activityText(name, records) {
  const rows = records.map(entry => new Date(entry.at).toLocaleString('en-GB') + '  ' + entry.kind + '  ' + entry.text)
  return ['Campus activity record', name, '', ...(rows.length ? rows : ['No activity yet.'])].join('\r\n')
}
