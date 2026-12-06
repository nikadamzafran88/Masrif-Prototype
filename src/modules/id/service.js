/* SKEB ID rules: the rotating token, door access, class check-in, exam eligibility, tickets and the contact file.
   Pure functions that take the time as a number of milliseconds, so they can be tested without the screens.
   A real launch checks tokens on a server and the readers decide; here the check runs on the same device. */

export const tokenSeconds = 30
export const verifyMinutes = 1

export const isoDay = (date = new Date()) => {
  const d = new Date(date)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).replace('Sept', 'Sep')
export const minutesOf = clock => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5))
export const clockNow = now => { const d = new Date(now); return d.getHours() * 60 + d.getMinutes() }
export const clockText = now => { const d = new Date(now); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }

/* ----- credential and token ----- */

export const newSeed = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)
export const newIdNumber = () => 'SID-' + crypto.randomUUID().slice(0, 8).toUpperCase()

const hash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0).toString(16).padStart(8, '0') }
export const windowOf = now => Math.floor(now / (tokenSeconds * 1000))
export const tokenFor = (seed, now) => hash(seed + ':' + windowOf(now))
export const secondsLeft = now => tokenSeconds - Math.floor((now % (tokenSeconds * 1000)) / 1000)
export const payloadFor = (credential, now) => 'SKEB-ID:' + credential.number + ':' + tokenFor(credential.seed, now)

/* Active after a short wait while the school confirms the record. Lost IDs stay lost. */
export function statusOf(credential, now) {
  if (!credential) return 'none'
  if (credential.status === 'Lost') return 'lost'
  if (now - credential.placedAt < verifyMinutes * 60000) return 'pending'
  if (credential.validUntil < isoDay(now)) return 'expired'
  return 'active'
}
export const verifySecondsLeft = (credential, now) => Math.max(0, Math.ceil((credential.placedAt + verifyMinutes * 60000 - now) / 1000))

/* A reader accepts the current token and the one before it, because the clocks never match exactly. */
export function checkToken(credential, payload, now) {
  const match = /^SKEB-ID:([A-Z0-9-]+):([0-9a-f]{8})$/.exec(payload || '')
  if (!match || !credential || match[1] !== credential.number) return {ok: false, reason: 'This code is not recognised.'}
  if (statusOf(credential, now) === 'lost') return {ok: false, reason: 'This ID was reported lost.'}
  if (match[2] === tokenFor(credential.seed, now) || match[2] === tokenFor(credential.seed, now - tokenSeconds * 1000)) return {ok: true, reason: ''}
  return {ok: false, reason: 'The code has expired. Open the ID again for a fresh one.'}
}

export function issue(placedAt, name, photo, validYears = 1) {
  const until = new Date(placedAt); until.setFullYear(until.getFullYear() + validYears)
  return {number: newIdNumber(), seed: newSeed(), name, photo, placedAt, status: 'Issued', issued: isoDay(placedAt), validUntil: isoDay(until)}
}

/* ----- doors ----- */

export function doorCheck(door, credential, now, {resident = true} = {}) {
  const state = statusOf(credential, now)
  if (state === 'none') return {ok: false, reason: 'You do not have a SKEB ID yet.'}
  if (state === 'lost') return {ok: false, reason: 'This ID was reported lost.'}
  if (state === 'pending') return {ok: false, reason: 'Your ID is still being confirmed by the school.'}
  if (state === 'expired') return {ok: false, reason: 'This ID has expired.'}
  if (door.residents && !resident) return {ok: false, reason: 'This door is for hostel residents only.'}
  const minute = clockNow(now)
  if (minute < minutesOf(door.from) || minute > minutesOf(door.to)) return {ok: false, reason: door.name + ' is open from ' + door.from + ' to ' + door.to + '.'}
  return {ok: true, reason: ''}
}

/* ----- class check-in ----- */

export function sessionWindow(session, now, window) {
  const start = minutesOf(session.start) - window.before, end = minutesOf(session.start) + window.after, minute = clockNow(now)
  if (minute < start) return {open: false, reason: 'Check-in opens at ' + clockOf(start) + '.'}
  if (minute > end) return {open: false, reason: 'Check-in closed at ' + clockOf(end) + '.'}
  return {open: true, reason: ''}
}
const clockOf = minutes => String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')

export function checkIn(session, credential, attendance, now, window) {
  const state = statusOf(credential, now)
  if (state !== 'active') return {ok: false, reason: state === 'pending' ? 'Your ID is still being confirmed by the school.' : state === 'lost' ? 'This ID was reported lost.' : 'You need an active SKEB ID to check in.'}
  const today = isoDay(now)
  if (attendance.some(entry => entry.sessionId === session.id && entry.date === today)) return {ok: false, reason: 'You already checked in to this class today.'}
  const open = sessionWindow(session, now, window)
  if (!open.open) return {ok: false, reason: open.reason}
  return {ok: true, reason: ''}
}

/* ----- exam pass ----- */

/* Eligible when no tuition or exam invoice is left unpaid. */
export function examEligibility(invoices) {
  const owing = (invoices || []).filter(entry => !entry.paid && /tuition|exam/i.test(entry.title))
  return {eligible: owing.length === 0, owing}
}
export const examPapers = [
  {id: 'x1', paper: 'Programming 2', date: '2026-12-22', time: '09:00', hall: 'Hall A', seat: 'A-37'},
  {id: 'x2', paper: 'Database Systems', date: '2026-12-24', time: '14:00', hall: 'Hall B', seat: 'B-12'},
]

/* ----- events ----- */

export const ticketCode = (registration, credential) => 'SKEB-TICKET:' + registration.ticket + ':' + (credential ? credential.number : '')
export function register(event, registrations, today) {
  if (event.date < today) return {ok: false, reason: 'This event has already happened.'}
  if (registrations.some(entry => entry.eventId === event.id)) return {ok: false, reason: 'You are already registered.'}
  return {ok: true, reason: ''}
}
export const newTicket = () => 'T-' + crypto.randomUUID().slice(0, 6).toUpperCase()

/* ----- business card ----- */

const clean = text => String(text || '').replace(/[\r\n;,\\]/g, ' ').trim()
/* The contact file holds only the fields the student chose to share. */
export function contactFile(card, name) {
  const share = card.share || {}
  const lines = ['BEGIN:VCARD', 'VERSION:3.0']
  if (share.name) lines.push('FN:' + clean(name))
  if (share.role && card.role) lines.push('TITLE:' + clean(card.role))
  if (share.email && card.email) lines.push('EMAIL:' + clean(card.email))
  if (share.phone && card.phone) lines.push('TEL:' + clean(card.phone))
  if (share.link && card.link) lines.push('URL:' + clean(card.link))
  lines.push('END:VCARD')
  return lines.join('\r\n')
}

/* ----- what a linked parent may see ----- */

export const checkInEvents = store => [
  ...store.attendance.map(entry => ({id: entry.id, kind: 'class', text: 'Checked in to ' + entry.name, at: entry.at})),
  ...store.accessLog.filter(entry => entry.door === 'gate' && entry.ok).map(entry => ({id: entry.id, kind: 'gate', text: 'Entered the main gate', at: entry.at})),
].sort((a, b) => b.at - a.at)

/* Sharing is the student's choice. While it is on the parent sees everything new. After it is switched off the parent keeps
   what was shared until that moment, unless the student also hides the past entries. Nothing was ever shared when it was never on. */
export function visibleToParent(store) {
  const since = store.hiddenBefore || 0
  const upTo = store.shareWithParent ? Infinity : (store.sharedUntil || -1)
  return checkInEvents(store).filter(entry => entry.at >= since && entry.at <= upTo)
}
