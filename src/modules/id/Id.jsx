import {sampleName} from '../../lib/sampleUser.js'
import {alertMe} from '../../features/profile/alerts'
import {useEffect, useRef, useState} from 'react'
import {canPay} from '../../lib/payments'
import {Button, Icon} from '../../components/ui'
import {FlowDetails} from '../../components/FeatureFlow'
import {Steps} from '../../features/apply/Applications'
import {readDemo} from '../../lib/demoStorage'
import {demoContactKey} from '../../features/auth/demoAuth'
import {usePaymentCode} from '../../lib/paymentCodes'
import {money} from '../../lib/demo'
import {bus} from '../../app/events'
import {shrinkPhoto} from '../market/photo'
import {
  checkInWindow,
  books,
  results,
  events,
  idKey,
  idStart,
  school,
  timetable,
  subjects,
  classSlots,
  weekdays
} from './data'
import {
  checkIn,
  borrow,
  renew,
  bookCode,
  readBookCode,
  pointAverage,
  loanLimit,
  examEligibility,
  examPapers,
  fmt,
  isoDay,
  issue,
  newTicket,
  payloadFor,
  register,
  sessionWindow,
  statusOf,
  clockNow,
  minutesOf,
  attendanceCode,
  checkAttendanceCode,
  ticketCode,
  verifySecondsLeft,
  clockText,
  studentAccountOf
} from './service'
import {accountKey} from '../../features/account/accounts'
import {fundKey, fundStart} from '../education-fund/data'
import '../market/Market.css'
import {Page, PaySheet, Sheet} from '../market/parts'
import {Row, Rows} from '../native'
import {ModuleBanner} from '../banner'
import './Id.css'
import libraryArt from './art/library.png'
import classArt from './art/classes.png'
import examArt from './art/exams.png'
import eventArt from './art/events.png'
import {QrScanner} from '../../components/QrScanner'
import {StudentCard} from './StudentCard'

/* SKEB ID: one digital student identity. Get it, show it, borrow library books, check in to class, show an exam pass and results,
   and register for events. The school, the readers and the token check are simulated on this device.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const loadStore = () => ({...idStart, ...readDemo(idKey, idStart)})
const stages = ['Your details', 'Photo', 'Account', 'Review']
const stateText = {pending: 'Being confirmed', active: 'Active', lost: 'Reported lost', expired: 'Expired'}

function Qr({payload, label}) {
  const code = usePaymentCode(payload)
  if (code?.image) return <img className="id-qr" src={code.image} width="200" height="200" alt={label} />
  return (
    <div
      className="id-qr id-qr-wait"
      role="img"
      aria-label={code?.error ? 'The code could not be drawn' : 'Drawing the code'}>
      {code?.error ? 'Code unavailable' : 'Drawing code…'}
    </div>
  )
}

/* The card, then its status, number and the button that shows the code. */
function CardPanel({credential, state, onShow}) {
  return (
    <section className="id-card" data-state={state} aria-label="SKEB ID">
      <div className="sc-wrap">
        <StudentCard credential={credential} />
      </div>
      <p className="id-status">
        <b data-state={state}>{stateText[state]}</b>
        <span>
          {credential.number}, valid to {fmt(credential.validUntil)}
        </span>
      </p>
      {onShow && (
        <Button onClick={onShow}>
          <Icon name="scan" size={18} /> Show my ID
        </Button>
      )}
    </section>
  )
}

const progress = ['Sent', 'School checking', 'Active']

export function Id({go, balance = 0, onSpend}) {
  const [store, setStore] = useState(loadStore)
  const [now, setNow] = useState(() => new Date().getTime())
  const [today] = useState(() => isoDay())
  const [page, setPage] = useState('home')
  const [eventId, setEventId] = useState('')
  const [step, setStep] = useState(0)
  const [confirmed, setConfirmed] = useState(false)
  const [photo, setPhoto] = useState('')
  const [error, setError] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [result, setResult] = useState(null)
  const [examTab, setExamTab] = useState('pass')
  const [confirmLost, setConfirmLost] = useState(false)
  const [paying, setPaying] = useState(false)
  const [scanId, setScanId] = useState('')
  const storeRef = useRef(store)
  const name = readDemo(demoContactKey, {})?.name || sampleName
  const credential = store.credential
  const state = statusOf(credential, now)
  const account = studentAccountOf(store, now)
  const fund = readDemo(fundKey, fundStart)
  const save = next => {
    localStorage.setItem(idKey, JSON.stringify(next))
    setStore(next)
  }
  const edit = (setter, value) => {
    setter(value)
    setError('')
  }
  const home = () => {
    setError('')
    setResult(null)
    setPage('home')
  }
  const go2 = target => {
    setError('')
    setResult(null)
    setPage(target)
  }

  useEffect(() => {
    storeRef.current = store
  })
  useEffect(() => {
    const timer = setInterval(() => {
      const time = new Date().getTime()
      setNow(time)
      const current = storeRef.current
      if (!current.credential || statusOf(current.credential, time) !== 'active') return
      const opened = !current.account && studentAccountOf(current, time)
      if (current.credential.notified && !opened) return
      const next = {
        ...current,
        credential: {...current.credential, notified: true},
        ...(opened ? {account: opened} : {})
      }
      storeRef.current = next
      localStorage.setItem(idKey, JSON.stringify(next))
      setStore(next)
      if (opened)
        alertMe(
          'Your student account is ready',
          'ATLAS Student Account-i ending ' + opened.number.slice(-4) + ' is linked to your card.'
        )
      else alertMe('SKEB ID ready', 'The school confirmed your record. ' + current.credential.number)
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  /* ---------- get the ID ---------- */
  async function pickPhoto(event) {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose a picture file (JPG or PNG).')
      return
    }
    try {
      edit(setPhoto, await shrinkPhoto(file))
    } catch {
      setError('That picture could not be read. Try another one.')
    }
  }
  function next() {
    if (step === 0 && !confirmed) {
      setError('Tick the box to confirm these are your details.')
      return
    }
    if (step === 1 && !photo) {
      setError('Add a clear photo of your face.')
      return
    }
    if (step === 2 && !account && !agreed) {
      setError('Agree to open the student account to continue.')
      return
    }
    setError('')
    setStep(step + 1)
  }
  function submit() {
    const entry = {...issue(new Date().getTime(), name, photo), accountConsent: true}
    save({...store, credential: entry})
    alertMe('SKEB ID requested', 'The school is confirming your record. ' + entry.number)
    setStep(0)
    setConfirmed(false)
    setAgreed(false)
    setPhoto('')
    setPage('home')
  }
  if (page === 'get')
    return (
      <Page
        slug="id"
        className="id"
        go={go}
        title={credential && state === 'lost' ? 'Replace your SKEB ID' : 'Get your SKEB ID'}
        back={
          step === 0
            ? home
            : () => {
                setError('')
                setStep(step - 1)
              }
        }>
        <Steps index={step} labels={stages} />
        {step === 0 && (
          <>
            <FlowDetails
              rows={[
                ['Name', name],
                ['Matric number', school.matric],
                ['Programme', school.programme],
                ['Institution', school.name],
                ['Intake', school.intake]
              ]}
            />
            <label className="check">
              <input type="checkbox" checked={confirmed} onChange={event => edit(setConfirmed, event.target.checked)} />{' '}
              These details are correct
            </label>
          </>
        )}
        {step === 1 && (
          <div className="module-panel registration-form-card">
            <p>Use a clear photo of your face, looking straight ahead, with no hat or sunglasses.</p>
            {photo && <img className="id-photo id-photo-large" src={photo} width="120" height="150" alt="Your photo" />}
            <label>
              {photo ? 'Choose a different photo' : 'Photo of your face'}
              <input type="file" accept="image/*" onChange={pickPhoto} />
            </label>
          </div>
        )}
        {step === 2 &&
          (account ? (
            <div className="module-panel">
              <strong>Your student account stays linked</strong>
              <p>ATLAS Student Account-i ending {account.number.slice(-4)}. No new account is opened.</p>
            </div>
          ) : (
            <>
              <div className="module-panel">
                <strong>A student account comes with your card</strong>
                <p>
                  ATLAS Student Account-i, a savings account with a RM 0.00 opening balance. It opens when the school
                  confirms your card.
                </p>
              </div>
              <label className="check">
                <input type="checkbox" checked={agreed} onChange={event => edit(setAgreed, event.target.checked)} /> I
                agree to open this account (demo terms)
              </label>
            </>
          ))}
        {step === 3 && (
          <>
            <FlowDetails
              rows={[
                ['Name', name],
                ['Matric number', school.matric],
                ['Programme', school.programme],
                ['Photo', 'Added'],
                ['Student account', account ? 'Already linked' : 'Opens with this card']
              ]}
            />
            <p className="rw-note">
              The school checks your record against its own list. This usually takes a minute in this prototype.
            </p>
          </>
        )}
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        {step < 3 ? (
          <Button onClick={next}>Continue</Button>
        ) : (
          <Button onClick={submit}>
            <Icon name="check" size={18} /> Send to the school
          </Button>
        )}
      </Page>
    )

  /* ---------- library ---------- */
  const loans = store.loans
    .map(loan => ({...loan, book: books.find(book => book.id === loan.bookId)}))
    .filter(loan => loan.book)
    .sort((a, b) => a.due.localeCompare(b.due))
  function take(book) {
    if (state !== 'active') {
      setError('You need an active SKEB ID to borrow.')
      return
    }
    const check = borrow(book.id, store.loans, today)
    if (!check.ok) {
      setError(check.reason)
      setPage('library')
      return
    }
    save({...store, loans: [...store.loans, check.loan]})
    alertMe('Book borrowed', book.title + ' · due ' + fmt(check.loan.due))
    setError('')
    setResult({borrowed: book.title + ' is yours until ' + fmt(check.loan.due) + '.'})
    setPage('library')
  }
  function extend(loan) {
    const check = renew({bookId: loan.bookId, due: loan.due, renewed: loan.renewed}, today)
    if (!check.ok) {
      setError(check.reason)
      return
    }
    save({...store, loans: store.loans.map(item => (item.bookId === loan.bookId ? check.loan : item))})
    setError('')
    setResult({borrowed: loan.book.title + ' is now due ' + fmt(check.loan.due) + '.'})
  }
  function onBook(payload) {
    const book = readBookCode(payload, books)
    if (!book) {
      setError('This is not a library book code.')
      return
    }
    take(book)
  }
  const shelf = books.filter(book => !store.loans.some(loan => loan.bookId === book.id))
  if (page === 'library')
    return (
      <Page slug="id" className="id" go={go} title="Library" back={home}>
        <p className="id-term">
          <strong>
            {loans.length} of {loanLimit} books out.
          </strong>{' '}
          2 weeks each, renew once.
        </p>
        {state === 'active' && (
          <div className="id-two">
            <Button onClick={() => go2('borrow')}>
              <Icon name="scan" size={18} /> Borrow a book
            </Button>
            <Button kind="secondary" onClick={() => go2('show')}>
              Show my card
            </Button>
          </div>
        )}
        {result?.borrowed && (
          <p className="notice" role="status">
            {result.borrowed}
          </p>
        )}
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        {loans.length === 0 ? (
          <p className="rw-note">You have no books out.</p>
        ) : (
          <ul className="id-books" aria-label="Books you have borrowed">
            {loans.map(loan => (
              <li key={loan.bookId} className="id-book">
                <span className="id-event-text">
                  <strong>{loan.book.title}</strong>
                  <small>{loan.book.author}</small>
                  <small data-late={loan.due < today || undefined}>
                    {loan.due < today ? 'Overdue since ' : 'Due '}
                    {fmt(loan.due)}
                  </small>
                </span>
                <span className="id-renew">
                  {loan.renewed && <small>Renewed</small>}
                  <Button kind="secondary" onClick={() => extend(loan)} disabled={loan.renewed || loan.due < today}>
                    Renew
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Page>
    )
  if (page === 'borrow')
    return (
      <Page slug="id" className="id" go={go} title="Borrow a book" back={() => go2('library')}>
        <p className="rw-note">Scan the QR code inside the book’s cover.</p>
        <QrScanner onRead={onBook} autoStart />
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        {shelf.length > 0 && (
          <>
            <h3>Demo: scan one of these</h3>
            <Rows label="Books on the shelf">
              {shelf.map(book => (
                <Row
                  key={book.id}
                  icon="book"
                  title={book.title}
                  sub={book.author}
                  onClick={() => onBook(bookCode(book))}
                />
              ))}
            </Rows>
          </>
        )}
      </Page>
    )

  /* ---------- classes ---------- */
  const live = {
    id: 'live',
    name: 'Live demo class',
    room: 'Any room',
    start: clockText(new Date(now).getTime() - 60000),
    end: ''
  }
  const weekday = new Date(now).getDay()
  const todays = timetable.filter(session => session.day === weekday)
  const sessions = [...todays, live]
  function doCheckIn(session) {
    const window = session.id === 'live' ? {before: 60, after: 60} : checkInWindow
    const check = checkIn(session, credential, store.attendance, now, window)
    if (!check.ok) {
      setError(check.reason)
      return
    }
    save({
      ...store,
      attendance: [
        {id: crypto.randomUUID(), sessionId: session.id, name: session.name, date: today, at: now},
        ...store.attendance
      ].slice(0, 40)
    })
    alertMe('Checked in', session.name + ' · ' + clockText(now))
    setError('')
    setResult({session: session.name})
  }
  const scanning = page === 'scan' && sessions.find(session => session.id === scanId)
  function onAttendance(payload) {
    const code = checkAttendanceCode(payload, scanning, new Date().getTime())
    if (!code.ok) {
      setError(code.reason)
      return
    }
    setPage('classes')
    doCheckIn(scanning)
  }
  if (scanning)
    return (
      <Page slug="id" className="id" go={go} title="Scan attendance" back={() => go2('classes')}>
        <p className="id-term">
          <strong>{scanning.name}</strong>{' '}
          {scanning.id === 'live' ? 'Open now' : scanning.start + ' to ' + scanning.end + ', ' + scanning.room}
        </p>
        <p className="rw-note">Point your camera at the QR code your lecturer shows in class.</p>
        <QrScanner onRead={onAttendance} autoStart />
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button kind="secondary" onClick={() => onAttendance(attendanceCode(scanning, new Date().getTime()))}>
          Demo: scan the lecturer’s code
        </Button>
      </Page>
    )
  if (page === 'classes')
    return (
      <Page slug="id" className="id" go={go} title="Class check-in" back={home}>
        <p className="id-term">
          <strong>{school.semester}</strong> {school.session} session
        </p>
        <section className="id-box" aria-labelledby="week-title">
          <header>
            <h3 id="week-title">Weekly schedule</h3>
            <small>Every class is 2 hours</small>
          </header>
          <table className="id-week">
            <caption className="sr-only">This week, Monday to Friday</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Time</span>
                </th>
                {weekdays.map((day, index) => (
                  <th scope="col" key={day} data-today={weekday === index + 1 || undefined}>
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {classSlots.map(([start, end]) => (
                <tr key={start}>
                  <th scope="row">
                    {start}
                    <span>{end}</span>
                  </th>
                  {weekdays.map((day, index) => {
                    const lesson = timetable.find(entry => entry.day === index + 1 && entry.start === start)
                    return (
                      <td key={day} data-today={weekday === index + 1 || undefined}>
                        {lesson ? (
                          <div className="id-lesson" data-code={lesson.code}>
                            <abbr title={lesson.name}>{lesson.code}</abbr>
                            <small>{lesson.room}</small>
                          </div>
                        ) : (
                          <span className="sr-only">Free</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="id-box" aria-labelledby="subjects-title">
          <header>
            <h3 id="subjects-title">Subjects</h3>
            <small>{Object.keys(subjects).length} this semester</small>
          </header>
          <table className="id-subjects">
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Subject</th>
                <th scope="col">Per week</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(subjects).map(([code, name]) => (
                <tr key={code}>
                  <th scope="row">{code}</th>
                  <td>{name}</td>
                  <td>{timetable.filter(entry => entry.code === code).length * 2} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <h3>Today</h3>
        {todays.length === 0 && <p className="rw-note">No classes today.</p>}
        <Rows label="Classes today">
          {sessions.map(session => {
            const window = session.id === 'live' ? {open: true} : sessionWindow(session, now, checkInWindow)
            const done = store.attendance.some(entry => entry.sessionId === session.id && entry.date === today)
            return (
              <Row
                key={session.id}
                icon="book"
                title={session.name}
                sub={
                  (session.id === 'live' ? 'Open now' : session.start + ' to ' + session.end + ' · ' + session.room) +
                  (!window.open && !done ? ' · ' + window.reason : '')
                }
                {...(done
                  ? {chip: 'Checked in', tone: 'ok'}
                  : {
                      aside: (
                        <Button
                          kind="secondary"
                          onClick={() => {
                            setScanId(session.id)
                            go2('scan')
                          }}
                          disabled={!window.open}>
                          <Icon name="scan" size={16} /> Check in
                        </Button>
                      )
                    })}
              />
            )
          })}
        </Rows>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        {result?.session && (
          <div className="module-panel id-result" data-ok="true" role="status">
            <strong>Checked in</strong>
            <span>{result.session}</span>
          </div>
        )}
      </Page>
    )

  /* ---------- exam pass ---------- */
  const exam = examEligibility(fund.invoices)
  const cgpa = pointAverage(results.flatMap(term => term.subjects))
  if (page === 'exam')
    return (
      <Page slug="id" className="id" go={go} title="Exams" back={home}>
        <div className="id-tabs" role="group" aria-label="Show">
          {[
            ['pass', 'Exam pass'],
            ['results', 'Results']
          ].map(([value, label]) => (
            <button type="button" key={value} aria-pressed={examTab === value} onClick={() => setExamTab(value)}>
              {label}
            </button>
          ))}
        </div>
        {examTab === 'results' ? (
          <>
            <div className="id-two id-gpa">
              <div>
                <small>Last semester GPA</small>
                <strong>{pointAverage(results[0].subjects)}</strong>
              </div>
              <div>
                <small>CGPA</small>
                <strong>{cgpa}</strong>
              </div>
            </div>
            {results.map(term => (
              <section className="id-box" key={term.term} aria-label={term.term}>
                <header>
                  <h3>{term.term}</h3>
                  <small>GPA {pointAverage(term.subjects)}</small>
                </header>
                <table className="id-subjects id-grades">
                  <thead>
                    <tr>
                      <th scope="col">Code</th>
                      <th scope="col">Subject</th>
                      <th scope="col">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {term.subjects.map(([code, name, grade]) => (
                      <tr key={code}>
                        <th scope="row">{code}</th>
                        <td>{name}</td>
                        <td>
                          <b>{grade}</b>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ))}
            <p className="rw-note">Sample results. Official results come from your university.</p>
          </>
        ) : (
          <>
            <div className="module-panel id-result" data-ok={exam.eligible} role="status">
              <strong>{exam.eligible ? 'Eligible to sit exams' : 'Not eligible yet'}</strong>
              <span>
                {exam.eligible
                  ? 'Your tuition and exam fees are cleared.'
                  : 'Pay ' + exam.owing.map(entry => entry.title).join(' and ') + ' to unlock your exam pass.'}
              </span>
            </div>
            {!exam.eligible && (
              <Button kind="secondary" onClick={() => go('/modules/education-fund')}>
                Go to fees
              </Button>
            )}
            {exam.eligible && state === 'active' && (
              <Rows label="Exam papers">
                {examPapers.map(paper => (
                  <Row
                    key={paper.id}
                    icon="statement"
                    title={paper.paper}
                    sub={fmt(paper.date) + ' · ' + paper.time + ' · ' + paper.hall + ' · seat ' + paper.seat}
                  />
                ))}
              </Rows>
            )}
            {exam.eligible && state !== 'active' && (
              <p className="rw-note">You need an active SKEB ID to show your exam pass.</p>
            )}
          </>
        )}
      </Page>
    )

  /* ---------- events ---------- */
  const event = events.find(entry => entry.id === eventId)
  const registration = event && store.registrations.find(entry => entry.eventId === event.id)
  const blocked = () => {
    const check = register(event, store.registrations, today)
    return !check.ok
      ? check.reason
      : state !== 'active'
        ? 'You need an active SKEB ID to register.'
        : event.price > 0
          ? canPay({amount: event.price, balance}).reason || ''
          : ''
  }
  function signUp() {
    const reason = blocked()
    if (reason) {
      setError(reason)
      return
    }
    if (event.price > 0) {
      setError('')
      setPaying(true)
    } else complete()
  }
  function complete() {
    setPaying(false)
    const reason = blocked()
    if (reason) {
      setError(reason)
      return
    }
    const ticket = newTicket()
    if (event.price > 0)
      onSpend({id: crypto.randomUUID(), name: event.name, category: 'Events', amount: event.price, ticketRef: ticket})
    save({
      ...store,
      registrations: [
        {id: crypto.randomUUID(), eventId: event.id, ticket, paid: event.price, at: now},
        ...store.registrations
      ]
    })
    alertMe('Ticket confirmed', event.name + ' · ' + fmt(event.date))
    setError('')
    if (event.price > 0) setPage('paid')
  }
  if (page === 'events')
    return (
      <Page slug="id" className="id" go={go} title="Events" back={home}>
        <ul className="id-events" aria-label="Events">
          {events.map(entry => {
            const mine = store.registrations.some(item => item.eventId === entry.id)
            const [day, month] = fmt(entry.date).split(' ')
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  className="id-event"
                  onClick={() => {
                    setEventId(entry.id)
                    go2('event')
                  }}>
                  <span className="id-date" aria-hidden="true">
                    <b>{day}</b>
                    {month}
                  </span>
                  <span className="id-event-text">
                    <strong>{entry.name}</strong>
                    <small>
                      {fmt(entry.date)} · {entry.time}
                    </small>
                    <small>{entry.place}</small>
                  </span>
                  <span className="id-event-foot">
                    <b>{entry.price ? money(entry.price) : 'Free'}</b>
                    {mine ? (
                      <span className="mk-chip" data-tone="ok">
                        Registered
                      </span>
                    ) : (
                      <span className="id-event-go">View details</span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </Page>
    )
  if (page === 'event' && event)
    return (
      <Page slug="id" className="id" go={go} title={event.name} back={() => go2('events')}>
        <FlowDetails
          rows={[
            ['Date', fmt(event.date)],
            ['Time', event.time],
            ['Place', event.place],
            ['Price', event.price ? money(event.price) : 'Free'],
            ['Places', String(event.seats)]
          ]}
        />
        {registration ? (
          <div className="module-panel id-ticket">
            <strong>Your ticket</strong>
            <Qr payload={ticketCode(registration, credential)} label={'Ticket for ' + event.name} />
            <small>{registration.ticket}</small>
          </div>
        ) : (
          <>
            {event.price > 0 && <p className="rw-note">Your current account balance is {money(balance)}.</p>}
            {error && (
              <p className="notice passcode-error" role="alert">
                {error}
              </p>
            )}
            <Button onClick={signUp}>{event.price ? 'Pay ' + money(event.price) + ' and register' : 'Register'}</Button>
          </>
        )}
        {paying && (
          <PaySheet
            shop={event.name}
            total={event.price}
            rows={[
              ['Event', fmt(event.date) + ' · ' + event.time],
              ['From', 'Your account, ' + money(balance)]
            ]}
            close={() => setPaying(false)}
            paid={complete}
          />
        )}
      </Page>
    )
  if (page === 'paid' && event && registration)
    return (
      <Page slug="id" className="id" go={go} title="Payment confirmed" back={() => go2('events')}>
        <section className="result-card payment-result-card" role="status">
          <span className="id-ok">
            <Icon name="check" size={28} />
          </span>
          <h2>Payment successful</h2>
          <p>
            {money(registration.paid)} · {event.name}
          </p>
        </section>
        <FlowDetails
          rows={[
            ['Ticket', registration.ticket],
            ['Date', fmt(event.date) + ' · ' + event.time],
            ['Place', event.place],
            ['Paid from', 'Your account']
          ]}
        />
        <Button onClick={() => go2('event')}>Show my ticket</Button>
        <Button kind="secondary" onClick={home}>
          Back to SKEB ID
        </Button>
      </Page>
    )

  /* ---------- lost ID ---------- */
  function reportLost() {
    save({...store, credential: {...credential, status: 'Lost', lostAt: now}})
    alertMe('SKEB ID reported lost', 'Your ID and its code are switched off. Ask for a replacement when you are ready.')
    bus.emit('id.lost', {number: credential.number})
    setConfirmLost(false)
    setPage('home')
  }
  if (page === 'lost')
    return (
      <Page slug="id" className="id" go={go} title="Report lost ID" back={home}>
        {state === 'lost' ? (
          <div className="module-panel">
            <p>Your ID {credential.number} is switched off. Doors and check-in will refuse it.</p>
          </div>
        ) : (
          <div className="module-panel">
            <p>
              This switches off your ID and its code at once, so nobody can use it. You can ask for a replacement
              straight away.
            </p>
          </div>
        )}
        {state === 'lost' ? (
          <Button
            onClick={() => {
              setStep(0)
              setConfirmed(false)
              setPhoto('')
              setPage('get')
            }}>
            Ask for a replacement
          </Button>
        ) : (
          <Button onClick={() => setConfirmLost(true)}>Report as lost</Button>
        )}
        {confirmLost && (
          <Sheet title="Report this ID as lost?" close={() => setConfirmLost(false)} className="mk">
            <p>Your ID and its code stop working at once.</p>
            <div className="id-confirm">
              <Button onClick={reportLost}>Yes, switch it off</Button>
              <Button kind="secondary" onClick={() => setConfirmLost(false)}>
                Keep it
              </Button>
            </div>
          </Sheet>
        )}
      </Page>
    )

  /* ---------- show the ID ---------- */
  const restart = () => {
    setStep(0)
    setConfirmed(false)
    setPhoto('')
    go2('get')
  }
  if (page === 'show' && state === 'active')
    return (
      <Page slug="id" className="id" go={go} title="Show my ID" back={home}>
        <section className="id-present" aria-label="Your ID for scanning">
          {credential.photo && (
            <img
              className="id-photo"
              src={credential.photo}
              width="84"
              height="104"
              alt={'Photo of ' + credential.name}
            />
          )}
          <strong>{credential.name}</strong>
          <span>
            {school.matric} · {school.name}
          </span>
          <Qr payload={payloadFor(credential, now)} label="Your SKEB ID code. It changes every 30 seconds." />
        </section>
        <p className="rw-note">
          Turn your screen brightness up if a reader cannot scan it. The code changes every 30 seconds, so a screenshot
          stops working.
        </p>
      </Page>
    )

  /* ---------- home ---------- */
  const unpaidFees = exam.owing.length
  const mine = store.registrations.length
  const minuteNow = clockNow(now)
  const firstLoan = loans[0]
  const nextClass = timetable.find(
    session => session.day === new Date(now).getDay() && minutesOf(session.start) + checkInWindow.after >= minuteNow
  )
  return (
    <div className="module-flow rw mk mk-flat id">
      <ModuleBanner slug="id" title="SKEB ID" go={go} compact />
      {!credential || state === 'none' ? (
        <>
          <section className="id-card id-card-blank" aria-label="No student card yet">
            <span className="id-photo id-photo-empty" aria-hidden="true">
              <Icon name="user" size={28} />
            </span>
            <h2>Your student card lives here</h2>
            <p>
              Use it to borrow library books, check in to class, sit exams and join campus events. It takes about a
              minute.
            </p>
            <Button onClick={restart}>
              <Icon name="card" size={18} /> Get my SKEB ID
            </Button>
          </section>
        </>
      ) : (
        <>
          <CardPanel credential={credential} state={state} onShow={state === 'active' ? () => go2('show') : null} />
          {state === 'pending' && (
            <section className="module-panel" role="status">
              <strong>The school is confirming your record</strong>
              <ol className="id-track">
                {progress.map((label, index) => (
                  <li
                    key={label}
                    data-s={index < 1 ? 'done' : index === 1 ? 'now' : 'next'}
                    aria-current={index === 1 ? 'step' : undefined}>
                    <i />
                    <span>{label}</span>
                  </li>
                ))}
              </ol>
              <p>About {verifySecondsLeft(credential, now)} seconds left. You will get an alert when it is ready.</p>
            </section>
          )}
          {account ? (
            <section className="module-panel id-account">
              <strong>Linked account</strong>
              <p>ATLAS Student Account-i ending {account.number.slice(-4)}</p>
              <Button
                kind="secondary"
                onClick={() => {
                  sessionStorage.setItem(accountKey, 'student')
                  go('/account')
                }}>
                View account
              </Button>
            </section>
          ) : state === 'pending' && credential.accountConsent ? (
            <p className="notice">Your student account opens when the school confirms your card.</p>
          ) : (
            state === 'active' && (
              <section className="module-panel id-account">
                <strong>Open your student account</strong>
                <p>A savings account linked to this card.</p>
                <label className="check">
                  <input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} /> I agree
                  to open this account (demo terms)
                </label>
                <Button
                  disabled={!agreed}
                  onClick={() => save({...store, credential: {...credential, accountConsent: true}})}>
                  Open account
                </Button>
              </section>
            )
          )}
          {state === 'lost' && (
            <section className="module-panel">
              <strong>This ID is switched off</strong>
              <p>{account ? 'Your student account stays open. ' : ''}Ask for a replacement to get a new one.</p>
              <Button onClick={restart}>Replace my ID</Button>
            </section>
          )}
          {state === 'expired' && (
            <section className="module-panel">
              <strong>This ID has expired</strong>
              <p>Ask for a new ID to continue.</p>
              <Button onClick={restart}>Get a new ID</Button>
            </section>
          )}
          <ul className="id-menu" aria-label="Use your ID">
            {[
              [
                'library',
                libraryArt,
                'Library',
                'Borrow books with your card and renew them here.',
                firstLoan
                  ? firstLoan.due < today
                    ? 'A book is overdue'
                    : loans.length + (loans.length === 1 ? ' book, due ' : ' books, due ') + fmt(firstLoan.due)
                  : 'Borrow a book',
                firstLoan && firstLoan.due < today,
                () => go2('library')
              ],
              [
                'classes',
                classArt,
                'Classes',
                'Your weekly timetable and attendance scan.',
                nextClass ? 'Next: ' + nextClass.code + ' at ' + nextClass.start : 'No more classes today',
                false,
                () => go2('classes')
              ],
              [
                'exams',
                examArt,
                'Exams',
                'Show your exam pass and check your results.',
                exam.eligible
                  ? 'CGPA ' + cgpa
                  : 'Pass locked, ' + unpaidFees + (unpaidFees === 1 ? ' fee due' : ' fees due'),
                !exam.eligible,
                () => go2('exam')
              ],
              [
                'events',
                eventArt,
                'Events',
                'Talks, fairs and competitions on campus.',
                mine ? mine + (mine === 1 ? ' ticket' : ' tickets') : events.length + ' coming up',
                false,
                () => go2('events')
              ]
            ].map(([key, art, title, about, status, warn, open]) => (
              <li key={key}>
                <button type="button" className="id-feature" data-feature={key} onClick={open}>
                  <span className="id-feature-text">
                    <strong>{title}</strong>
                    <small>{about}</small>
                    <b data-warn={warn || undefined}>{status}</b>
                  </span>
                  <img src={art} alt="" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="id-lost" onClick={() => go2('lost')}>
            Report lost ID
          </button>
        </>
      )}
      <p className="rw-note">Sample data. A real ID is checked by your university.</p>
    </div>
  )
}
