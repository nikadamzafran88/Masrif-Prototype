/* SKEB Campus rules: opening hours, menus with merchant edits, pickup times, the order stages, refunds, sales and the activity record.
   Pure functions that take the time as milliseconds, so they can be tested without the screens. Money is in sen. */

export {isoDay} from '../../lib/date.js'
import {finals, stageSeconds, stages} from './data.js'

export const minutesOf = clock => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5))
export const clockOf = minutes =>
  String(Math.floor(minutes / 60) % 24).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
export const minuteNow = now => {
  const d = new Date(now)
  return d.getHours() * 60 + d.getMinutes()
}
export const newRef = () => 'CMP-' + crypto.randomUUID().slice(0, 6).toUpperCase()

/* ----- stalls and menus ----- */
export const isOpen = (stall, minute) => minute >= minutesOf(stall.from) && minute < minutesOf(stall.to)
export const hoursText = stall => stall.from + ' to ' + stall.to
export const closedText = (stall, minute) =>
  minute < minutesOf(stall.from) ? 'Opens at ' + stall.from : 'Closed for today. Opens at ' + stall.from

/* Merchant edits sit on top of the sample menu. */
export const menuOf = (stall, edits = {}) => stall.menu.map(entry => ({...entry, ...(edits[entry.id] || {})}))
export const lineTotal = (menu, cart) => menu.reduce((sum, entry) => sum + entry.price * (cart[entry.id] || 0), 0)
export const cartLines = (menu, cart) =>
  menu
    .filter(entry => cart[entry.id] > 0)
    .map(entry => ({id: entry.id, name: entry.name, price: entry.price, qty: cart[entry.id]}))
export const cartCount = cart => Object.values(cart).reduce((sum, qty) => sum + qty, 0)

/* Items that were sold out after they were added cannot be paid for. */
export const soldOutInCart = (menu, cart) =>
  menu.filter(entry => cart[entry.id] > 0 && entry.sold).map(entry => entry.name)

/* "Now" is the first pickup choice: the stall makes it as soon as it can. The rest are times. */
export const NOW = 'Now'
export const slotText = slot => (slot === NOW ? 'As soon as possible' : slot)
export const slotWords = slot => (slot === NOW ? 'now' : slot)
/* Pickup times: 15 minutes apart, starting at least 15 minutes from now, until the stall closes. */
export function pickupSlots(stall, minute, count = 4) {
  const slots = [],
    close = minutesOf(stall.to)
  let t = Math.ceil((minute + 15) / 15) * 15
  while (slots.length < count && t <= close) {
    slots.push(clockOf(t))
    t += 15
  }
  return slots
}

/* ----- orders ----- */
const autoIndex = (order, now) =>
  stageSeconds.reduce((index, from, i) => ((now - order.placedAt) / 1000 >= from ? i : index), 0)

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
export const queueNumber = order => 'A' + String((parseInt(order.ref.slice(-3), 36) % 90) + 10)

/* An order that ended without being collected, and has not been paid back yet. */
export const refundDue = (order, now, stall) =>
  ['Declined', 'Cancelled'].includes(stageOf(order, now, stall)) && !order.refunded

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
    ...attendance.map(entry => ({
      id: 'a' + entry.id,
      kind: 'Class',
      text: 'Checked in to ' + entry.name,
      at: entry.at
    })),
    ...registrations.map(entry => ({
      id: 'r' + entry.id,
      kind: 'Event',
      text: 'Ticket for ' + eventName(entry.eventId),
      at: entry.at
    })),
    ...orders
      .filter(order => order.final !== 'Declined' && order.final !== 'Cancelled')
      .map(order => ({
        id: 'o' + order.id,
        kind: 'Order',
        text: order.stallName + ' · ' + order.ref,
        at: order.placedAt
      }))
  ].sort((a, b) => b.at - a.at)
}
export function activityText(name, records) {
  const rows = records.map(entry => new Date(entry.at).toLocaleString('en-GB') + '  ' + entry.kind + '  ' + entry.text)
  return ['Campus activity record', name, '', ...(rows.length ? rows : ['No activity yet.'])].join('\r\n')
}

/* Distance in metres between two points on the earth (haversine). */
export function distanceMeters(a, b) {
  const rad = degrees => (degrees * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(h)))
}
/* Is a point inside the campus circle? Gives the state and how far from the centre. */
export function whereIs(point, site) {
  const meters = distanceMeters(point, site)
  return {state: meters <= site.radius ? 'on' : 'off', meters}
}
export const distanceText = meters =>
  meters < 1000 ? Math.max(10, Math.round(meters / 10) * 10) + ' m' : (meters / 1000).toFixed(1) + ' km'

/* Shop details: when it closes, how busy it is, and a rough wait. */
export const closesText = (stall, minute) => {
  const left = minutesOf(stall.to) - minute
  return left <= 60 ? 'Closes in ' + left + ' min' : 'Closes at ' + stall.to
}
/* Is a stall busy? The sample "busy" flag, or three or more orders already waiting. */
export const isBusy = (stall, queued) => stall.busy || queued >= 3

/* Which campus is the point at? The nearest one, and whether the point is inside its circle. */
export function whereAmI(point, campuses) {
  const nearest = campuses
    .map(campus => ({campus, meters: distanceMeters(point, campus)}))
    .sort((a, b) => a.meters - b.meters)[0]
  return {
    state: nearest.meters <= nearest.campus.radius ? 'on' : 'off',
    meters: nearest.meters,
    campusId: nearest.campus.id
  }
}

/* Who may use Campus. Students need their school to have confirmed their SKEB ID; parents need a linked child; a merchant runs a stall.
   Anyone else is on their own and gets the locked screen. */
export function campusAccess({role, idActive, hasFamily, demoStudent}) {
  if (role === 'merchant') return 'stall'
  if (role === 'parent') return hasFamily ? 'bills' : 'locked'
  return idActive || demoStudent ? 'student' : 'locked'
}
