import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isOpen,
  closedText,
  menuOf,
  lineTotal,
  cartLines,
  soldOutInCart,
  pickupSlots,
  stageOf,
  canCancel,
  canCollect,
  refundDue,
  settleStage,
  salesFor,
  activityRecord,
  activityText,
  queueNumber
} from '../src/modules/campus/service.js'
import {stalls, campusSite, campuses} from '../src/modules/campus/data.js'
import {
  distanceMeters,
  whereIs,
  whereAmI,
  campusAccess,
  distanceText,
  closesText,
  isBusy
} from '../src/modules/campus/service.js'
import {payFromChild, refundToChild} from '../src/modules/family/service.js'

const [canteen, drinks, satay] = stalls
const order = (extra = {}) => ({
  id: 'o1',
  ref: 'CMP-ABC123',
  stallId: 's1',
  stallName: 'Kantin Utama',
  placedAt: 1_000_000,
  date: '2026-12-07',
  total: 950,
  ...extra
})
const after = seconds => 1_000_000 + seconds * 1000

test('opening hours: open inside, closed before and after, with the reason', () => {
  assert.equal(isOpen(canteen, 7 * 60), true)
  assert.equal(isOpen(canteen, 6 * 60 + 59), false)
  assert.equal(isOpen(canteen, 18 * 60), false)
  assert.equal(closedText(canteen, 5 * 60), 'Opens at 07:00')
  assert.match(closedText(canteen, 19 * 60), /Closed for today/)
})

test('menu: merchant edits change price and sold-out; totals and lines follow', () => {
  const menu = menuOf(canteen, {s1a: {price: 500}, s1b: {sold: true}})
  assert.equal(menu.find(entry => entry.id === 's1a').price, 500)
  assert.equal(lineTotal(menu, {s1a: 2, s1d: 1}), 1200)
  assert.deepEqual(
    cartLines(menu, {s1a: 2, s1c: 0}).map(line => [line.id, line.qty]),
    [['s1a', 2]]
  )
  assert.deepEqual(soldOutInCart(menu, {s1b: 1, s1a: 1}), ['Mee goreng'])
})

test('pickup slots: 15 minutes apart, at least 15 minutes ahead, never past closing', () => {
  assert.deepEqual(pickupSlots(canteen, 12 * 60), ['12:15', '12:30', '12:45', '13:00'])
  assert.deepEqual(pickupSlots(canteen, 12 * 60 + 1), ['12:30', '12:45', '13:00', '13:15'])
  assert.deepEqual(pickupSlots(canteen, 17 * 60 + 20), ['17:45', '18:00'])
  assert.deepEqual(pickupSlots(canteen, 18 * 60), [])
})

test('order stages: follow the clock, merchant can move forward but never back', () => {
  assert.equal(stageOf(order(), after(5)), 'Sent')
  assert.equal(stageOf(order(), after(15)), 'Accepted')
  assert.equal(stageOf(order(), after(40)), 'Preparing')
  assert.equal(stageOf(order(), after(80)), 'Ready')
  assert.equal(stageOf(order({stage: 'Ready'}), after(5)), 'Ready')
  assert.equal(stageOf(order({stage: 'Accepted'}), after(60)), 'Preparing')
})

test('order stages: final stages stick, cancel only while Sent, collect only when Ready', () => {
  assert.equal(stageOf(order({final: 'Collected'}), after(500)), 'Collected')
  assert.equal(canCancel(order(), after(5)), true)
  assert.equal(canCancel(order(), after(20)), false)
  assert.equal(canCollect(order(), after(60)), false)
  assert.equal(canCollect(order(), after(90)), true)
})

test('busy stall declines after the first step unless the merchant accepted', () => {
  const mine = order({stallId: 's3'})
  assert.equal(stageOf(mine, after(5), satay), 'Sent')
  assert.equal(stageOf(mine, after(20), satay), 'Declined')
  assert.equal(stageOf({...mine, accepted: true}, after(20), satay), 'Accepted')
})

test('refund: due once for declined or cancelled orders, never for collected ones', () => {
  const declined = order({stallId: 's3'})
  assert.equal(refundDue(declined, after(20), satay), true)
  const settled = settleStage(declined, after(20), satay)
  assert.equal(settled.final, 'Declined')
  assert.equal(refundDue({...settled, refunded: true}, after(20), satay), false)
  assert.equal(refundDue(order({final: 'Cancelled'}), after(20)), true)
  assert.equal(refundDue(order({final: 'Collected'}), after(200)), false)
  assert.deepEqual(settleStage(order(), after(5)), order())
})

test('sales: declined and cancelled orders do not count, payout is collected orders only', () => {
  const list = [
    order({id: '1', total: 500, final: 'Collected'}),
    order({id: '2', total: 700}),
    order({id: '3', total: 900, final: 'Cancelled'}),
    order({id: '4', total: 300, final: 'Collected', date: '2026-12-06'})
  ]
  const result = salesFor(list, 's1', '2026-12-07', after(200), canteen)
  assert.deepEqual(result, {orders: 2, sales: 1200, payout: 500, waiting: 700})
})

test('activity record: merges classes, tickets and orders, newest first, skips failed orders', () => {
  const records = activityRecord({
    attendance: [{id: 'a', name: 'Programming 2', at: 100}],
    registrations: [{id: 'r', eventId: 'e1', at: 300}],
    events: [{id: 'e1', name: 'Career talk'}],
    orders: [order({id: 'x', placedAt: 200}), order({id: 'y', placedAt: 250, final: 'Declined'})]
  })
  assert.deepEqual(
    records.map(entry => entry.kind),
    ['Event', 'Order', 'Class']
  )
  assert.match(activityText('Adam', records), /Ticket for Career talk/)
  assert.match(activityText('Adam', []), /No activity yet/)
})

test('queue number is stable for an order and has two digits', () => {
  assert.equal(queueNumber(order()), queueNumber(order()))
  assert.match(queueNumber(order()), /^A\d\d$/)
})

test('child wallet: the parent rules apply to campus payments and refunds put the money back', () => {
  const child = {
    status: 'active',
    balance: 5000,
    allowOnce: [],
    records: [],
    policy: {perPayment: 2000, perDay: 3000, perWeek: null, blocked: ['Books and stationery']}
  }
  const ok = payFromChild(
    child,
    {id: 'p1', name: 'Kantin Utama', category: 'Food and drink', amount: 950},
    '2026-12-07'
  )
  assert.equal(ok.check.ok, true)
  assert.equal(ok.child.balance, 4050)
  assert.equal(ok.child.records[0].status, 'Successful')
  const blocked = payFromChild(
    child,
    {id: 'p2', name: 'Campus Bookshop', category: 'Books and stationery', amount: 590},
    '2026-12-07'
  )
  assert.equal(blocked.check.code, 'blocked')
  assert.equal(blocked.child.balance, 5000)
  assert.equal(blocked.child.records[0].status, 'Declined')
  assert.equal(
    payFromChild(child, {id: 'p3', name: 'x', category: 'Food and drink', amount: 0}, '2026-12-07').child,
    child
  )
  assert.equal(
    refundToChild(ok.child, {id: 'p4', name: 'Kantin Utama', category: 'Food and drink', amount: 950}, '2026-12-07')
      .balance,
    5000
  )
})

test('location: inside the radius is on campus, outside is away, with the distance', () => {
  assert.equal(distanceMeters(campusSite, campusSite), 0)
  const near = {lat: campusSite.lat + 0.002, lng: campusSite.lng}
  assert.equal(whereIs(near, campusSite).state, 'on')
  const far = {lat: campusSite.lat + 0.02, lng: campusSite.lng}
  const result = whereIs(far, campusSite)
  assert.equal(result.state, 'off')
  assert.ok(result.meters > 2000 && result.meters < 2400)
  assert.equal(distanceText(240), '240 m')
  assert.equal(distanceText(2300), '2.3 km')
})

test('shop details: closing time text and how busy the stall is', () => {
  assert.equal(closesText(canteen, 17 * 60 + 35), 'Closes in 25 min')
  assert.equal(closesText(canteen, 12 * 60), 'Closes at 18:00')
  assert.equal(isBusy(canteen, 0), false)
  assert.equal(isBusy(canteen, 2), false)
  assert.equal(isBusy(canteen, 3), true)
  assert.equal(isBusy(satay, 0), true)
})

test('campus access: students need a confirmed ID, parents a linked child, anyone else is locked out', () => {
  assert.equal(campusAccess({role: 'student', idActive: true, hasFamily: false}), 'student')
  assert.equal(campusAccess({role: 'student', idActive: false, hasFamily: true}), 'locked')
  assert.equal(campusAccess({role: 'student', idActive: false, demoStudent: true}), 'student')
  assert.equal(campusAccess({role: 'parent', hasFamily: true}), 'bills')
  assert.equal(campusAccess({role: 'parent', hasFamily: false}), 'locked')
  assert.equal(campusAccess({role: 'merchant'}), 'stall')
})

test('location: the nearest campus decides which shops show, and it must be inside the circle', () => {
  const [home, other] = campuses
  assert.deepEqual(whereAmI({lat: other.lat + 0.001, lng: other.lng}, campuses).campusId, 'pts')
  assert.equal(whereAmI({lat: other.lat + 0.001, lng: other.lng}, campuses).state, 'on')
  assert.equal(whereAmI({lat: home.lat + 0.001, lng: home.lng}, campuses).campusId, 'uos')
  assert.equal(whereAmI({lat: 3.5, lng: 102.5}, campuses).state, 'off')
})
