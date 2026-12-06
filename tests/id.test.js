import test from 'node:test'
import assert from 'node:assert/strict'
import { tokenFor, payloadFor, checkToken, statusOf, issue, doorCheck, checkIn, sessionWindow, examEligibility, register, contactFile, visibleToParent, secondsLeft } from '../src/modules/id/service.js'
import { doors, timetable, checkInWindow } from '../src/modules/id/data.js'

const at = (h, m = 0) => new Date(2026, 11, 7, h, m, 0).getTime()   // 7 Dec 2026, local time
const active = () => ({...issue(at(7), 'Adam', ''), placedAt: at(7)})

test('token: changes every 30 seconds and is stable inside a window', () => {
  const t0 = Math.floor(at(9) / 30000) * 30000
  assert.equal(tokenFor('seed', t0), tokenFor('seed', t0 + 29999))
  assert.notEqual(tokenFor('seed', t0), tokenFor('seed', t0 + 30000))
  assert.notEqual(tokenFor('seed', t0), tokenFor('other', t0))
  assert.ok(secondsLeft(t0) === 30 && secondsLeft(t0 + 29999) === 1)
})

test('token: accepts the current and previous window only, rejects other IDs and a lost ID', () => {
  const c = active(), now = at(9)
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

test('doors: opening hours, pending, lost and residents-only rules', () => {
  const c = active(), gate = doors[0], hostel = doors[2]
  assert.equal(doorCheck(gate, c, at(9)).ok, true)
  assert.match(doorCheck(gate, c, at(23)).reason, /open from 06:00 to 22:00/)
  assert.match(doorCheck(gate, issue(at(9), 'A', ''), at(9, 0) + 1000).reason, /still being confirmed/)
  assert.equal(doorCheck(gate, {...c, status: 'Lost'}, at(9)).reason, 'This ID was reported lost.')
  assert.equal(doorCheck(gate, null, at(9)).reason, 'You do not have a SKEB ID yet.')
  assert.equal(doorCheck(hostel, c, at(23, 30), {resident: false}).ok, false)
  assert.equal(doorCheck(hostel, c, at(23, 30), {resident: true}).ok, true)
})

test('class check-in: inside the window only, once a day', () => {
  const c = active(), session = timetable[0]   // 08:00, window 15 minutes either side
  assert.equal(sessionWindow(session, at(7, 44), checkInWindow).open, false)
  assert.equal(sessionWindow(session, at(7, 45), checkInWindow).open, true)
  assert.equal(sessionWindow(session, at(8, 15), checkInWindow).open, true)
  assert.match(sessionWindow(session, at(8, 16), checkInWindow).reason, /closed at 08:15/)
  assert.equal(checkIn(session, c, [], at(8), checkInWindow).ok, true)
  assert.match(checkIn(session, c, [{sessionId: 'c1', date: '2026-12-07'}], at(8), checkInWindow).reason, /already/)
  assert.equal(checkIn(session, {...c, status: 'Lost'}, [], at(8), checkInWindow).ok, false)
})

test('exam pass: unpaid tuition or exam fee blocks it, a hostel fee does not', () => {
  assert.equal(examEligibility([{title: 'Semester 2 tuition', paid: false}]).eligible, false)
  assert.equal(examEligibility([{title: 'Hostel fee', paid: false}, {title: 'Exam fee', paid: true}]).eligible, true)
  assert.equal(examEligibility(undefined).eligible, true)
})

test('events: past events and double registration are refused', () => {
  const event = {id: 'e1', date: '2026-12-12'}
  assert.equal(register(event, [], '2026-12-07').ok, true)
  assert.equal(register(event, [{eventId: 'e1'}], '2026-12-07').ok, false)
  assert.equal(register(event, [], '2026-12-13').ok, false)
})

test('business card: shares only the chosen fields and strips line breaks', () => {
  const card = {share: {name: true, role: false, email: true, phone: false, link: false}, role: 'Student', email: 'a@b.my\r\nBEGIN:EVIL', phone: '012', link: 'x'}
  const text = contactFile(card, 'Adam Zafran')
  assert.ok(text.includes('FN:Adam Zafran') && text.includes('EMAIL:a@b.my  BEGIN:EVIL'))
  assert.ok(!text.includes('TITLE') && !text.includes('TEL') && !text.includes('URL'))
  assert.equal(text.split('\r\n').filter(line => line.startsWith('BEGIN')).length, 1)
})

test('parent view: nothing before consent, history kept after switch-off, hidden on request', () => {
  const store = {shareWithParent: false, attendance: [{id: 'a1', name: 'Programming 2', at: 100}, {id: 'a2', name: 'Islamic Studies', at: 300}], accessLog: [{id: 'l1', door: 'gate', ok: true, at: 200}, {id: 'l2', door: 'library', ok: true, at: 250}, {id: 'l3', door: 'gate', ok: false, at: 260}]}
  assert.deepEqual(visibleToParent(store), [])
  const on = {...store, shareWithParent: true}
  assert.deepEqual(visibleToParent(on).map(e => e.id), ['a2', 'l1', 'a1'])   // library and refused entries are never shared
  const off = {...store, shareWithParent: false, sharedUntil: 210}
  assert.deepEqual(visibleToParent(off).map(e => e.id), ['l1', 'a1'])
  assert.deepEqual(visibleToParent({...off, hiddenBefore: 150}).map(e => e.id), ['l1'])
})
