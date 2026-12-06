import { useEffect, useRef, useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { Steps } from '../../Applications'
import { readDemo } from '../../demoStorage'
import { demoContactKey } from '../../demoAuth'
import { addDemoAlert } from '../../profileDemo'
import { usePaymentCode } from '../../paymentCodes'
import { saveFile } from '../../saveFile'
import { money } from '../../demo'
import { bus } from '../../events'
import { shrinkPhoto } from '../market/photo'
import { familyKey, familyStart } from '../family/data'
import { checkInWindow, doors, events, idKey, idStart, notSharedWithParent, school, shareFields, sharedWithParent, timetable } from './data'
import { checkIn, checkToken, contactFile, doorCheck, examEligibility, examPapers, fmt, isoDay, issue, newTicket, payloadFor, register, secondsLeft, sessionWindow, statusOf, ticketCode, verifySecondsLeft, clockText } from './service'
import { fundKey, fundStart } from '../education-fund/data'
import '../market/Market.css'
import './Id.css'

/* SKEB ID: one digital student identity. Get it, show it, open doors, check in to class, show an exam pass,
   register for events and share a business card. The school, the readers and the token check are simulated on this device.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const alertMe = (title, text) => { if (alertsOn()) addDemoAlert('Updates', title, text) }
const loadStore = () => ({...idStart, ...readDemo(idKey, idStart)})
const stages = ['Your details', 'Photo', 'Review']
const stateText = {pending: 'Being confirmed', active: 'Active', lost: 'Reported lost', expired: 'Expired'}
const stateTone = {pending: 'open', active: 'ok', lost: 'warn', expired: 'warn'}

function Qr({payload, label}) {
  const code = usePaymentCode(payload)
  if (code?.image) return <img className="id-qr" src={code.image} width="200" height="200" alt={label}/>
  return <div className="id-qr id-qr-wait" role="img" aria-label={code?.error ? 'The code could not be drawn' : 'Drawing the code'}>{code?.error ? 'Code unavailable' : 'Drawing code…'}</div>
}

function Face({credential, state}) {
  return <section className="id-card" data-state={state} aria-label="SKEB ID">
    <div className="id-card-top"><strong>SKEB ID</strong><span className="mk-chip" data-tone={stateTone[state]}>{stateText[state]}</span></div>
    <div className="id-card-body">
      {credential.photo ? <img className="id-photo" src={credential.photo} width="84" height="104" alt={'Photo of ' + credential.name}/> : <span className="id-photo id-photo-empty" aria-hidden="true"><Icon name="user" size={28}/></span>}
      <div className="id-details"><strong>{credential.name}</strong><small>{school.matric}</small><small>{school.programme}</small><small>{school.name}</small></div>
    </div>
    <div className="id-card-foot"><span>{credential.number}</span><span>Valid to {fmt(credential.validUntil)}</span></div>
  </section>
}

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
  const [result, setResult] = useState(null)
  const [resident, setResident] = useState(true)
  const [confirmLost, setConfirmLost] = useState(false)
  const storeRef = useRef(store)
  const name = readDemo(demoContactKey, {})?.name || 'Adam Zafran'
  const credential = store.credential
  const state = statusOf(credential, now)
  const family = readDemo(familyKey, familyStart)
  const linked = family.children.some(child => child.status === 'active')
  const fund = readDemo(fundKey, fundStart)
  const save = next => { localStorage.setItem(idKey, JSON.stringify(next)); setStore(next) }
  const edit = (setter, value) => { setter(value); setError('') }
  const home = () => { setError(''); setResult(null); setPage('home') }
  const go2 = target => { setError(''); setResult(null); setPage(target) }

  useEffect(() => { storeRef.current = store })
  useEffect(() => {
    const timer = setInterval(() => {
      const time = new Date().getTime()
      setNow(time)
      const current = storeRef.current
      if (current.credential && !current.credential.notified && statusOf(current.credential, time) === 'active') {
        const next = {...current, credential: {...current.credential, notified: true}}
        localStorage.setItem(idKey, JSON.stringify(next)); setStore(next)
        alertMe('SKEB ID ready', 'The school confirmed your record. ' + current.credential.number)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  /* ---------- get the ID ---------- */
  async function pickPhoto(event) {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Choose a picture file (JPG or PNG).'); return }
    try { edit(setPhoto, await shrinkPhoto(file)) } catch { setError('That picture could not be read. Try another one.') }
  }
  function next() {
    if (step === 0 && !confirmed) { setError('Tick the box to confirm these are your details.'); return }
    if (step === 1 && !photo) { setError('Add a clear photo of your face.'); return }
    setError(''); setStep(step + 1)
  }
  function submit() {
    const entry = issue(new Date().getTime(), name, photo)
    save({...store, credential: entry})
    alertMe('SKEB ID requested', 'The school is confirming your record. ' + entry.number)
    setStep(0); setConfirmed(false); setPhoto(''); setPage('home')
  }
  if (page === 'get') return <FlowStep title={credential && state === 'lost' ? 'Replace your SKEB ID' : 'Get your SKEB ID'} back={step === 0 ? home : () => { setError(''); setStep(step - 1) }} backLabel={step === 0 ? 'Cancel' : 'Back'}>
    <Steps index={step} labels={stages}/>
    {step === 0 && <><FlowDetails rows={[['Name', name], ['Matric number', school.matric], ['Programme', school.programme], ['Institution', school.name], ['Intake', school.intake]]}/>
      <label className="check"><input type="checkbox" checked={confirmed} onChange={event => edit(setConfirmed, event.target.checked)}/> These details are correct</label></>}
    {step === 1 && <div className="module-panel registration-form-card"><p>Use a clear photo of your face, looking straight ahead, with no hat or sunglasses.</p>
      {photo && <img className="id-photo id-photo-large" src={photo} width="120" height="150" alt="Your photo"/>}
      <label>{photo ? 'Choose a different photo' : 'Photo of your face'}<input type="file" accept="image/*" onChange={pickPhoto}/></label></div>}
    {step === 2 && <><FlowDetails rows={[['Name', name], ['Matric number', school.matric], ['Programme', school.programme], ['Photo', 'Added']]}/><p className="rw-note">The school checks your record against its own list. This usually takes a minute in this prototype.</p></>}
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    {step < 2 ? <Button onClick={next}>Continue</Button> : <Button onClick={submit}><Icon name="check" size={18}/> Send to the school</Button>}
  </FlowStep>

  /* ---------- doors ---------- */
  function tap(door) {
    const ok = doorCheck(door, credential, now, {resident})
    const payload = credential ? payloadFor(credential, now) : ''
    const tokenOk = credential ? checkToken(credential, payload, now) : {ok: false}
    const allowed = ok.ok && tokenOk.ok
    const entry = {id: crypto.randomUUID(), door: door.id, name: door.name, ok: allowed, reason: allowed ? '' : ok.reason || tokenOk.reason, at: now}
    save({...store, accessLog: [entry, ...store.accessLog].slice(0, 40)})
    if (!allowed) alertMe('Access denied', door.name + ' · ' + entry.reason)
    bus.emit('id.access', {door: door.id, ok: allowed})
    setResult({door: door.name, ok: allowed, reason: entry.reason})
  }
  if (page === 'doors') return <FlowStep title="Doors" back={home}>
    <p>Hold your phone to a reader. In this prototype, tap a door to try it. It is checked against your ID, the time and the door rule.</p>
    <label className="check"><input type="checkbox" checked={resident} onChange={event => setResident(event.target.checked)}/> I live in the hostel</label>
    <div className="rw-list">{doors.map(door => <button type="button" className="rw-item rw-item-button" key={door.id} onClick={() => tap(door)}><span><strong>{door.name}</strong><small>{door.from} to {door.to} · {door.note}</small></span><Icon name="arrow" size={18}/></button>)}</div>
    {result && <div className="module-panel id-result" data-ok={result.ok} role="status"><strong>{result.ok ? 'Access granted' : 'Access denied'}</strong><span>{result.door}{result.reason ? ' · ' + result.reason : ''}</span></div>}
    <h3>Recent</h3>
    {store.accessLog.length === 0 ? <p className="rw-note">No door activity yet.</p> : <div className="rw-list">{store.accessLog.slice(0, 8).map(entry => <div className="rw-item" key={entry.id}><span><strong>{entry.name}</strong><small>{clockText(entry.at)} · {fmt(isoDay(entry.at))}{entry.reason ? ' · ' + entry.reason : ''}</small></span><span className="mk-chip" data-tone={entry.ok ? 'ok' : 'warn'}>{entry.ok ? 'Granted' : 'Denied'}</span></div>)}</div>}
  </FlowStep>

  /* ---------- classes ---------- */
  const live = {id: 'live', name: 'Live demo class', room: 'Any room', start: clockText(new Date(now).getTime() - 60000), end: ''}
  const sessions = [...timetable, live]
  function doCheckIn(session) {
    const window = session.id === 'live' ? {before: 60, after: 60} : checkInWindow
    const check = checkIn(session, credential, store.attendance, now, window)
    if (!check.ok) { setError(check.reason); return }
    save({...store, attendance: [{id: crypto.randomUUID(), sessionId: session.id, name: session.name, date: today, at: now}, ...store.attendance].slice(0, 40)})
    alertMe('Checked in', session.name + ' · ' + clockText(now))
    setError(''); setResult({session: session.name})
  }
  if (page === 'classes') return <FlowStep title="Class check-in" back={home}>
    <p>Check in inside the window, 15 minutes before to 15 minutes after the class starts. The live demo class is always open, so you can try it at any time.</p>
    <div className="rw-list">{sessions.map(session => {
      const window = session.id === 'live' ? {open: true} : sessionWindow(session, now, checkInWindow)
      const done = store.attendance.some(entry => entry.sessionId === session.id && entry.date === today)
      return <div className="rw-item" key={session.id}><span><strong>{session.name}</strong><small>{session.id === 'live' ? 'Open now' : session.start + ' to ' + session.end + ' · ' + session.room}{!window.open && !done ? ' · ' + window.reason : ''}</small></span>
        {done ? <span className="mk-chip" data-tone="ok">Checked in</span> : <Button kind="secondary" onClick={() => doCheckIn(session)} disabled={!window.open}>Check in</Button>}</div>
    })}</div>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    {result?.session && <div className="module-panel id-result" data-ok="true" role="status"><strong>Checked in</strong><span>{result.session}</span></div>}
  </FlowStep>

  /* ---------- exam pass ---------- */
  const exam = examEligibility(fund.invoices)
  if (page === 'exam') return <FlowStep title="Exam pass" back={home}>
    <div className="module-panel id-result" data-ok={exam.eligible} role="status"><strong>{exam.eligible ? 'Eligible to sit exams' : 'Not eligible yet'}</strong>
      <span>{exam.eligible ? 'Your tuition and exam fees are cleared.' : 'Pay ' + exam.owing.map(entry => entry.title).join(' and ') + ' to unlock your exam pass.'}</span></div>
    {!exam.eligible && <Button kind="secondary" onClick={() => go('/modules/education-fund')}>Go to fees</Button>}
    {exam.eligible && state === 'active' && <div className="rw-list">{examPapers.map(paper => <div className="rw-item" key={paper.id}><span><strong>{paper.paper}</strong><small>{fmt(paper.date)} · {paper.time} · {paper.hall} · seat {paper.seat}</small></span></div>)}</div>}
    {exam.eligible && state !== 'active' && <p className="rw-note">You need an active SKEB ID to show your exam pass.</p>}
  </FlowStep>

  /* ---------- events ---------- */
  const event = events.find(entry => entry.id === eventId)
  const registration = event && store.registrations.find(entry => entry.eventId === event.id)
  function signUp() {
    const check = register(event, store.registrations, today)
    if (!check.ok) { setError(check.reason); return }
    if (state !== 'active') { setError('You need an active SKEB ID to register.'); return }
    const ticket = newTicket()
    if (event.price > 0) {
      const pay = canPay({amount: event.price, balance})
      if (!pay.ok) { setError(pay.reason); return }
      onSpend({id: crypto.randomUUID(), name: event.name, category: 'Events', amount: event.price, ticketRef: ticket})
    }
    save({...store, registrations: [{id: crypto.randomUUID(), eventId: event.id, ticket, paid: event.price, at: now}, ...store.registrations]})
    alertMe('Ticket confirmed', event.name + ' · ' + fmt(event.date))
    setError('')
  }
  if (page === 'events') return <FlowStep title="Events" back={home}>
    <div className="rw-list">{events.map(entry => { const mine = store.registrations.some(item => item.eventId === entry.id); return <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => { setEventId(entry.id); go2('event') }}><span><strong>{entry.name}</strong><small>{fmt(entry.date)} · {entry.time} · {entry.place} · {entry.price ? money(entry.price) : 'Free'}</small></span>{mine ? <span className="mk-chip" data-tone="ok">Registered</span> : <Icon name="arrow" size={18}/>}</button> })}</div>
  </FlowStep>
  if (page === 'event' && event) return <FlowStep title={event.name} back={() => go2('events')}>
    <FlowDetails rows={[['Date', fmt(event.date)], ['Time', event.time], ['Place', event.place], ['Price', event.price ? money(event.price) : 'Free'], ['Places', String(event.seats)]]}/>
    {registration ? <div className="module-panel id-ticket"><strong>Your ticket</strong><Qr payload={ticketCode(registration, credential)} label={'Ticket for ' + event.name}/><small>{registration.ticket}</small></div> : <>
      {event.price > 0 && <p className="rw-note">Your current account balance is {money(balance)}.</p>}
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={signUp}>{event.price ? 'Pay ' + money(event.price) + ' and register' : 'Register'}</Button></>}
  </FlowStep>

  /* ---------- business card ---------- */
  const card = store.card
  const setCard = patch => save({...store, card: {...card, ...patch}})
  const setShare = (key, value) => setCard({share: {...card.share, [key]: value}})
  async function shareCard() {
    try { await saveFile(contactFile(card, name), 'skeb-business-card.vcf', 'text/vcard', {text: name + ' · contact card'}); setError(''); setResult({saved: true}) } catch { setError('The card could not be saved. Try again.') }
  }
  if (page === 'card') return <FlowStep title="My business card" back={home}>
    <div className="module-panel registration-form-card">
      <label>Role<input autoComplete="off" maxLength={40} value={card.role} onChange={event => setCard({role: event.target.value})}/></label>
      <label>Email<input type="email" autoComplete="off" maxLength={80} value={card.email} onChange={event => setCard({email: event.target.value})}/></label>
      <label>Mobile number<input inputMode="tel" autoComplete="off" maxLength={16} value={card.phone} onChange={event => setCard({phone: event.target.value})}/></label>
      <label>Link<input autoComplete="off" maxLength={80} value={card.link} onChange={event => setCard({link: event.target.value})}/></label>
    </div>
    <div className="module-panel"><h3 id="share-heading">Who can get what</h3><p className="rw-note">Only the ticked details go into the card you share.</p>
      <div className="id-checks" role="group" aria-labelledby="share-heading">{shareFields.map(([key, label]) => <label className="check" key={key}><input type="checkbox" checked={Boolean(card.share[key])} onChange={event => setShare(key, event.target.checked)}/> {label}</label>)}</div></div>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    {result?.saved && <p className="notice" role="status">Contact card ready to share.</p>}
    <Button onClick={shareCard}>Share my card</Button>
  </FlowStep>

  /* ---------- lost ID ---------- */
  function reportLost() {
    save({...store, credential: {...credential, status: 'Lost', lostAt: now}})
    alertMe('SKEB ID reported lost', 'Your ID and its code are switched off. Ask for a replacement when you are ready.')
    bus.emit('id.lost', {number: credential.number})
    setConfirmLost(false); setPage('home')
  }
  if (page === 'lost') return <FlowStep title="Report lost ID" back={home}>
    {state === 'lost' ? <div className="module-panel"><p>Your ID {credential.number} is switched off. Doors and check-in will refuse it.</p></div> : <div className="module-panel"><p>This switches off your ID and its code at once, so nobody can use it. You can ask for a replacement straight away.</p></div>}
    {state === 'lost' ? <Button onClick={() => { setStep(0); setConfirmed(false); setPhoto(''); setPage('get') }}>Ask for a replacement</Button> : <Button onClick={() => setConfirmLost(true)}>Report as lost</Button>}
    {confirmLost && <div className="module-panel id-confirm" role="alertdialog" aria-label="Report your ID as lost"><strong>Report this ID as lost?</strong><p>It stops working at once.</p><div className="fm-actions"><Button onClick={reportLost}>Yes, switch it off</Button><Button kind="secondary" onClick={() => setConfirmLost(false)}>Keep it</Button></div></div>}
  </FlowStep>

  /* ---------- sharing with a parent ---------- */
  function setSharing(on) {
    const next = on ? {...store, shareWithParent: true, sharedUntil: undefined} : {...store, shareWithParent: false, sharedUntil: now}
    save(next)
    alertMe(on ? 'Sharing with your parent is on' : 'Sharing with your parent is off', on ? 'Your parent can see class check-ins and main gate entries.' : 'Your parent no longer sees new check-ins.')
  }
  if (page === 'privacy') return <FlowStep title="Share with my parent" back={home}>
    {!linked ? <div className="module-panel"><p>No parent has linked you in SKEB Family yet. When a parent invites you and you accept, you can choose here to share your check-ins.</p></div> : <>
      <label className="mk-switch"><input type="checkbox" checked={store.shareWithParent} onChange={event => setSharing(event.target.checked)}/><span><strong>Let my parent see my check-ins</strong><small>It is off until you turn it on. You can turn it off at any time.</small></span></label>
      <div className="module-panel"><h3>Your parent can see</h3><ul className="fm-list">{sharedWithParent.map(text => <li key={text}>{text}</li>)}</ul></div>
      <div className="module-panel"><h3>Your parent cannot see</h3><ul className="fm-list">{notSharedWithParent.map(text => <li key={text}>{text}</li>)}</ul></div>
      <Button kind="secondary" onClick={() => { save({...store, hiddenBefore: now}); setResult({hidden: true}) }}>Hide my past check-ins</Button>
      {result?.hidden && <p className="notice" role="status">Your earlier check-ins are hidden from your parent.</p>}</>}
  </FlowStep>

  /* ---------- home ---------- */
  const unpaidFees = exam.owing.length
  return <div className="module-flow rw id">
    {!credential || state === 'none' ? <section className="rw-hero" aria-label="SKEB ID"><small>Digital student identity</small><strong className="rw-hero-value">SKEB ID</strong>
      <span className="rw-hero-sub">Show who you are, open doors, check in to class and enter exams.</span>
      <div className="saving-actions"><Button onClick={() => { setStep(0); setPage('get') }}>Get my SKEB ID</Button></div></section> : <>
      <Face credential={credential} state={state}/>
      {state === 'active' && <section className="module-panel id-code" aria-label="Your code"><Qr payload={payloadFor(credential, now)} label="Your SKEB ID code. It changes every 30 seconds."/>
        <div className="id-count" role="timer" aria-label={secondsLeft(now) + ' seconds until the code changes'}><div className="rw-bar"><i style={{width: (secondsLeft(now) / 30 * 100) + '%'}}/></div><small>New code in {secondsLeft(now)} seconds. A screenshot stops working.</small></div></section>}
      {state === 'pending' && <section className="module-panel" role="status"><strong>The school is confirming your record</strong><p>About {verifySecondsLeft(credential, now)} seconds left. You will get an alert when it is ready.</p></section>}
      {state === 'lost' && <section className="module-panel"><strong>This ID is switched off</strong><p>Ask for a replacement to get a new one.</p><Button onClick={() => { setStep(0); setConfirmed(false); setPhoto(''); setPage('get') }}>Replace my ID</Button></section>}
      {state === 'expired' && <section className="module-panel"><strong>This ID has expired</strong><p>Ask for a new ID to continue.</p><Button onClick={() => { setStep(0); setConfirmed(false); setPhoto(''); setPage('get') }}>Get a new ID</Button></section>}
      <div className="mk-quick">
        <button type="button" onClick={() => go2('doors')}><strong>Doors</strong><small>{store.accessLog.length ? store.accessLog.length + ' recent' : 'Tap to enter'}</small></button>
        <button type="button" onClick={() => go2('classes')}><strong>Classes</strong><small>{store.attendance.filter(entry => entry.date === today).length} checked in today</small></button>
        <button type="button" onClick={() => go2('exam')}><strong>Exam pass</strong><small>{exam.eligible ? 'Eligible' : unpaidFees + ' fee' + (unpaidFees === 1 ? '' : 's') + ' to pay'}</small></button>
      </div>
      <div className="rw-list">
        <button type="button" className="rw-item rw-item-button" onClick={() => go2('events')}><span><strong>Events and tickets</strong><small>{store.registrations.length ? store.registrations.length + ' registered' : 'Register for campus events'}</small></span><Icon name="arrow" size={18}/></button>
        <button type="button" className="rw-item rw-item-button" onClick={() => go2('card')}><span><strong>My business card</strong><small>Choose what you share</small></span><Icon name="arrow" size={18}/></button>
        <button type="button" className="rw-item rw-item-button" onClick={() => go2('privacy')}><span><strong>Share with my parent</strong><small>{store.shareWithParent ? 'On' : 'Off'}</small></span><Icon name="arrow" size={18}/></button>
        <button type="button" className="rw-item rw-item-button" onClick={() => go2('lost')}><span><strong>Report lost ID</strong><small>Switch it off at once</small></span><Icon name="arrow" size={18}/></button>
      </div></>}
    <p className="rw-note">Sample school and readers. A real ID is checked by the school and its door readers.</p>
  </div>
}
