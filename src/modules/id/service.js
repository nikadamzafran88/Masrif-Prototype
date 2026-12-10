/* SKEB ID rules: the rotating token, library loans, results, class check-in, exam eligibility and tickets.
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

/* ----- library ----- */

/* A student card comes with a student account. It opens once, when the school confirms the card, and stays
   even if that card is later lost or replaced. Cards issued without consent open nothing. */
export const studentNumber = credential => '0000 0000 ' + (5000 + (parseInt(credential.number.slice(4), 16) || 0) % 4000)
export function studentAccountOf(store, now) {
  if (store.account) return store.account
  const credential = store.credential
  if (!credential?.accountConsent || statusOf(credential, now) !== 'active') return null
  return {number: studentNumber(credential), openedAt: isoDay(credential.placedAt)}
}

export const loanDays = 14
export const loanLimit = 5
const daysAfter = (iso, days) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + days); return isoDay(d) }

export function borrow(bookId, loans, today) {
  if (loans.some(loan => loan.due < today)) return {ok: false, reason: 'Return your overdue book first.'}
  if (loans.some(loan => loan.bookId === bookId)) return {ok: false, reason: 'You already have this book.'}
  if (loans.length >= loanLimit) return {ok: false, reason: 'You can borrow up to ' + loanLimit + ' books at a time.'}
  return {ok: true, loan: {bookId, due: daysAfter(today, loanDays), renewed: false}}
}
/* One renewal, adding two weeks to the due date, and only before the book is overdue. */
export function renew(loan, today) {
  if (loan.due < today) return {ok: false, reason: 'This book is overdue. Return it at the counter.'}
  if (loan.renewed) return {ok: false, reason: 'You have already renewed this book once.'}
  return {ok: true, loan: {...loan, due: daysAfter(loan.due, loanDays), renewed: true}}
}
export const bookCode = book => 'SKEB-BOOK:' + book.id
export const readBookCode = (payload, books) => books.find(book => bookCode(book) === payload) || null

/* ----- results ----- */

export const gradePoints = {'A': 4, 'A-': 3.67, 'B+': 3.33, 'B': 3, 'B-': 2.67, 'C+': 2.33, 'C': 2, 'D': 1, 'F': 0}
/* Grade points weighted by credit hours. Rows are [code, name, grade, credits]. */
export function pointAverage(rows) {
  const credits = rows.reduce((sum, row) => sum + row[3], 0)
  return credits ? (rows.reduce((sum, row) => sum + gradePoints[row[2]] * row[3], 0) / credits).toFixed(2) : '0.00'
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


/* ----- attendance code ----- */

/* The code a lecturer shows: it names the class and the day, so an old photo of it will not check anyone in.
   A real launch would also change it every few seconds and check it on a server. */
export const attendanceCode = (session, now) => 'SKEB-ATT:' + session.id + ':' + isoDay(now)
export function checkAttendanceCode(payload, session, now) {
  const match = /^SKEB-ATT:([a-z0-9]+):(\d{4}-\d{2}-\d{2})$/.exec(payload || '')
  if (!match) return {ok: false, reason: 'This is not an attendance code. Scan the one your lecturer shows.'}
  if (match[1] !== session.id) return {ok: false, reason: 'This code is for a different class.'}
  if (match[2] !== isoDay(now)) return {ok: false, reason: 'This code is from another day.'}
  return {ok: true, reason: ''}
}
