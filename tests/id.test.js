import test from 'node:test'
import assert from 'node:assert/strict'
import {
  tokenFor,
  payloadFor,
  checkToken,
  statusOf,
  issue,
  checkIn,
  sessionWindow,
  examEligibility,
  register,
  secondsLeft,
  attendanceCode,
  checkAttendanceCode,
  borrow,
  renew,
  readBookCode,
  bookCode,
  pointAverage
} from '../src/modules/id/service.js'
import {books, timetable, checkInWindow} from '../src/modules/id/data.js'

const at = (h, m = 0) => new Date(2026, 11, 7, h, m, 0).getTime() // 7 Dec 2026, local time
const active = () => ({...issue(at(7), 'Adam', ''), placedAt: at(7)})

test('token: changes every 30 seconds and is stable inside a window', () => {
  const t0 = Math.floor(at(9) / 30000) * 30000
  assert.equal(tokenFor('seed', t0), tokenFor('seed', t0 + 29999))
  assert.notEqual(tokenFor('seed', t0), tokenFor('seed', t0 + 30000))
  assert.notEqual(tokenFor('seed', t0), tokenFor('other', t0))
  assert.ok(secondsLeft(t0) === 30 && secondsLeft(t0 + 29999) === 1)
})

test('token: accepts the current and previous window only, rejects other IDs and a lost ID', () => {
  const c = active(),
    now = at(9)
  assert.equal(checkToken(c, payloadFor(c, now), now).ok, true)
  assert.equal(checkToken(c, payloadFor(c, now - 30000), now).ok, true)
  assert.equal(checkToken(c, payloadFor(c, now - 90000), now).ok, false)
  assert.equal(checkToken(c, 'SKEB-ID:SID-OTHER:12345678', now).ok, false)
  assert.equal(checkToken(c, 'garbage', now).ok, false)
  assert.equal(checkToken({...c, status: 'Lost'}, payloadFor(c, now), now).reason, 'This ID was reported lost.')
})

test('status: pending for one minute, then active, lost stays lost, expires after validity', () => {
  const c = issue(at(7), 'Adam', '')
  assert.equal(statusOf(null, at(8)), 'none')
  assert.equal(statusOf(c, at(7) + 59000), 'pending')
  assert.equal(statusOf(c, at(7) + 60000), 'active')
  assert.equal(statusOf({...c, status: 'Lost'}, at(8)), 'lost')
  assert.equal(statusOf(c, new Date(2028, 0, 1).getTime()), 'expired')
})

test('class check-in: inside the window only, once a day', () => {
  const c = active(),
    session = timetable[0] // 08:00, window 15 minutes either side
  assert.equal(sessionWindow(session, at(7, 44), checkInWindow).open, false)
  assert.equal(sessionWindow(session, at(7, 45), checkInWindow).open, true)
  assert.equal(sessionWindow(session, at(8, 15), checkInWindow).open, true)
  assert.match(sessionWindow(session, at(8, 16), checkInWindow).reason, /closed at 08:15/)
  assert.equal(checkIn(session, c, [], at(8), checkInWindow).ok, true)
  assert.match(
    checkIn(session, c, [{sessionId: session.id, date: '2026-12-07'}], at(8), checkInWindow).reason,
    /already/
  )
  assert.equal(checkIn(session, {...c, status: 'Lost'}, [], at(8), checkInWindow).ok, false)
})

test('exam pass: unpaid tuition or exam fee blocks it, a hostel fee does not', () => {
  assert.equal(examEligibility([{title: 'Semester 2 tuition', paid: false}]).eligible, false)
  assert.equal(
    examEligibility([
      {title: 'Hostel fee', paid: false},
      {title: 'Exam fee', paid: true}
    ]).eligible,
    true
  )
  assert.equal(examEligibility(undefined).eligible, true)
})

test('events: past events and double registration are refused', () => {
  const event = {id: 'e1', date: '2026-12-12'}
  assert.equal(register(event, [], '2026-12-07').ok, true)
  assert.equal(register(event, [{eventId: 'e1'}], '2026-12-07').ok, false)
  assert.equal(register(event, [], '2026-12-13').ok, false)
})

test('attendance code: only today’s code for the same class counts', () => {
  const session = timetable[0]
  assert.equal(checkAttendanceCode(attendanceCode(session, at(8)), session, at(8)).ok, true)
  assert.match(checkAttendanceCode(attendanceCode(timetable[1], at(8)), session, at(8)).reason, /different class/)
  assert.match(checkAttendanceCode('SKEB-ATT:' + session.id + ':2020-01-01', session, at(8)).reason, /another day/)
  assert.match(checkAttendanceCode('hello', session, at(8)).reason, /not an attendance code/)
})

test('library: two-week loans, one renewal, nothing new while a book is overdue', () => {
  const first = borrow('b2', [], '2026-12-10')
  assert.equal(first.loan.due, '2026-12-24')
  assert.match(borrow('b2', [first.loan], '2026-12-10').reason, /already/)
  assert.match(borrow('b4', [first.loan], '2026-12-25').reason, /overdue/)
  const again = renew(first.loan, '2026-12-20')
  assert.equal(again.loan.due, '2027-01-07')
  assert.match(renew(again.loan, '2026-12-20').reason, /already renewed/)
  assert.equal(renew(first.loan, '2026-12-25').ok, false)
  assert.equal(readBookCode(bookCode(books[0]), books).id, 'b1')
  assert.equal(readBookCode('hello', books), null)
})

test('results: grade points are weighted by credit hours', () => {
  assert.equal(
    pointAverage([
      ['a', 'A', 'A', 3],
      ['b', 'B', 'B', 1]
    ]),
    '3.75'
  )
  assert.equal(pointAverage([]), '0.00')
})

test('a student account opens once the card is confirmed, only with consent, and survives replacement', async () => {
  const {studentAccountOf, issue} = await import('../src/modules/id/service.js')
  const placed = new Date('2026-12-01T09:00:00').getTime(),
    later = placed + 120000
  const card = {...issue(placed, 'Adam', ''), accountConsent: true}
  assert.equal(studentAccountOf({credential: card}, placed), null)
  assert.match(studentAccountOf({credential: card}, later).number, /^0000 0000 \d{4}$/)
  assert.equal(studentAccountOf({credential: {...card, accountConsent: false}}, later), null)
  const account = studentAccountOf({credential: card}, later)
  assert.deepEqual(studentAccountOf({account, credential: {...card, status: 'Lost'}}, later), account)
})

test('Each account keeps its own balance and moving money is not income or spending', async () => {
  const {balanceOf, moveMoney, opening, ownTransfer, settle} = await import('../src/lib/demo.js')
  const moved = moveMoney([], {id: 'a', amount: 5000, from: 'savings', to: 'student', date: '11 Dec 2026'})
  assert.equal(balanceOf(moved), opening - 5000)
  assert.equal(balanceOf(moved, 'student'), 5000)
  assert.ok(moved.every(row => row.category === ownTransfer))
  assert.equal(moveMoney(moved, {id: 'b', amount: 5001, from: 'student', to: 'savings', date: '11 Dec 2026'}), moved)
  const tooBig = settle(moved, {id: 'c', amount: -6000, status: 'Successful', wallet: 'student'})
  assert.equal(tooBig[0].status, 'Failed')
  assert.equal(balanceOf(tooBig, 'student'), 5000)
})
