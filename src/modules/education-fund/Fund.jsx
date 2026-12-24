import {alertMe} from '../../features/profile/alerts'
import {processPayment} from '../../lib/processPayment'
import {useEffect, useRef, useState} from 'react'
import {canPay} from '../../lib/payments'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {FlowDetails} from '../../components/FeatureFlow'
import {Page} from '../market/parts'
import {readDemo} from '../../lib/demoStorage'
import {money, parseAmount} from '../../lib/demo'
import {islamicKey, islamicStart} from '../islamic/data'
import {Eligibility} from '../islamic/Eligibility'
import {Apply} from './Apply'
import {fundKey, fundStart, levels, pools, programmes, sponsorPresets, sponsors, types} from './data'
import {
  awarded,
  daysLeft,
  dueItems,
  fmt,
  isoDay,
  matchProgramme,
  received,
  scheduleFor,
  stageLabel,
  stageOf
} from './service'
import '../market/Market.css'
import {ModuleHero, Row, Rows} from '../native'
import './EducationFund.css'

/* SKEB Education Fund: find scholarships and bursaries, check eligibility, apply, track the decision, accept an offer,
   receive the money, ask for zakat education assistance, sponsor a student and pay school fees.
   Sponsors and approvers work in a separate web portal; here an application is decided automatically after a short wait.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const notifyKey = 'masrif-demo-fund-notified'
const loadStore = () => ({...fundStart, ...readDemo(fundKey, fundStart)})
const programmeOf = id => programmes.find(entry => entry.id === id)
const amountPurposes = ['Tuition', 'Books and devices', 'Living costs', 'Other']
const tone = status =>
  status === 'Offer made' || status === 'Accepted'
    ? 'ok'
    : status === 'Not successful' || status === 'Offer declined'
      ? 'warn'
      : 'open'

function Fit({programme, profile, today}) {
  const fit = matchProgramme(programme, profile, today)
  if (programme.deadline < today)
    return (
      <span className="mk-chip" data-tone="warn">
        Closed
      </span>
    )
  if (!fit.known) return null
  return fit.ok ? (
    <span className="mk-chip" data-tone="ok">
      You may qualify
    </span>
  ) : (
    <span className="mk-chip" data-tone="warn">
      Not eligible
    </span>
  )
}

export function Fund({go, balance = 0, onSpend, onCredit, onGive}) {
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const [now, setNow] = useState(() => new Date().getTime())
  const [page, setPage] = useState('home')
  const [programmeId, setProgrammeId] = useState('')
  const [appId, setAppId] = useState('')
  const [invoiceId, setInvoiceId] = useState('')
  const [type, setType] = useState('All')
  const [level, setLevel] = useState('All')
  const [query, setQuery] = useState('')
  const [profile, setProfile] = useState({level: '', cgpa: '', income: '', citizen: true})
  const [pool, setPool] = useState('')
  const [gift, setGift] = useState('')
  const [need, setNeed] = useState({amount: '', purpose: '', story: '', consent: false})
  const [done, setDone] = useState(null)
  const [error, setError] = useState('')
  const storeRef = useRef(store)
  const ran = useRef(false)
  const save = next => {
    localStorage.setItem(fundKey, JSON.stringify(next))
    setStore(next)
  }
  const programme = programmeOf(programmeId)
  const app = store.applications.find(entry => entry.id === appId)
  const invoice = store.invoices.find(entry => entry.id === invoiceId)
  const edit = (setter, value) => {
    setter(value)
    setError('')
  }
  const [from, setFrom] = useState('home')
  const home = () => {
    setError('')
    setPage('home')
  }
  const back = () => {
    setError('')
    setPage(from)
  }
  const open = id => {
    setFrom(page)
    setProgrammeId(id)
    setError('')
    setPage('detail')
  }
  const openApp = id => {
    setFrom(page)
    setAppId(id)
    setPage('app')
  }
  const openFee = id => {
    setFrom(page)
    setInvoiceId(id)
    setError('')
    setPage('fee')
  }

  useEffect(() => {
    storeRef.current = store
  })
  useEffect(() => {
    const timer = setInterval(() => {
      const time = new Date().getTime()
      setNow(time)
      const seen = JSON.parse(localStorage.getItem(notifyKey) || '{}')
      let changed = false
      for (const entry of storeRef.current.applications) {
        if (!entry.placedAt || seen[entry.id] || stageOf(entry, time) < 2) continue
        seen[entry.id] = true
        changed = true
        alertMe(
          entry.decision === 'Offer' ? 'Scholarship offer' : 'Application decided',
          entry.ref + ' · ' + programmeOf(entry.programmeId).name
        )
      }
      if (changed) localStorage.setItem(notifyKey, JSON.stringify(seen))
    }, 10000)
    return () => clearInterval(timer)
  }, [])

  /* Pays out every instalment that has come due: once when the module opens, and right after an offer is accepted. */
  function processDue(current) {
    const items = dueItems(current.applications, today)
    if (items.length === 0) return current
    items.forEach(({app: owner, item}) => {
      onCredit(item.amount, 'Bursary · ' + programmeOf(owner.programmeId).name, 'Bursary')
      alertMe('Bursary received', money(item.amount) + ' · ' + programmeOf(owner.programmeId).name)
    })
    const ids = new Set(items.map(({item}) => item.id))
    const next = {
      ...current,
      applications: current.applications.map(entry => ({
        ...entry,
        schedule: (entry.schedule || []).map(item =>
          ids.has(item.id) ? {...item, status: 'Paid', paidOn: today} : item
        )
      }))
    }
    save(next)
    return next
  }
  useEffect(() => {
    if (!ran.current) {
      ran.current = true
      processDue(store)
    }
  })

  function accept() {
    const owner = programmeOf(app.programmeId)
    const next = {
      ...store,
      applications: store.applications.map(entry =>
        entry.id === app.id
          ? {
              ...entry,
              status: 'Accepted',
              acceptedOn: today,
              schedule: scheduleFor(owner, today, () => crypto.randomUUID())
            }
          : entry
      )
    }
    save(next)
    alertMe('Offer accepted', app.ref + ' · ' + owner.name)
    processDue(next)
  }
  function declineOffer() {
    save({
      ...store,
      applications: store.applications.map(entry =>
        entry.id === app.id ? {...entry, status: 'Offer declined'} : entry
      )
    })
  }

  function saveProfile(event) {
    event.preventDefault()
    if (!profile.level) {
      setError('Choose your level of study.')
      return
    }
    if (!/^[0-4](\.\d{1,2})?$/.test(profile.cgpa) || Number(profile.cgpa) > 4) {
      setError('Enter your result as a number from 0 to 4, for example 3.45.')
      return
    }
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(profile.income.trim())) {
      setError('Enter your household monthly income in ringgit.')
      return
    }
    save({
      ...store,
      profile: {
        level: profile.level,
        cgpa: profile.cgpa,
        income: parseAmount(profile.income.trim()),
        citizen: profile.citizen
      }
    })
    setError('')
    setPage(programmeId ? 'detail' : 'list')
  }
  const openProfile = () => {
    const p = store.profile
    setProfile(
      p
        ? {level: p.level, cgpa: p.cgpa, income: (p.income / 100).toFixed(2), citizen: p.citizen}
        : {level: '', cgpa: '', income: '', citizen: true}
    )
    setError('')
    setPage('profile')
  }

  function sponsor(event) {
    event.preventDefault()
    const value = parseAmount(gift.trim())
    if (!pool) {
      setError('Choose where your gift goes.')
      return
    }
    if (value < 1000 || value > 5000000) {
      setError('Enter an amount from RM 10 to RM 50,000.')
      return
    }
    {
      const check = canPay({amount: value, balance})
      if (!check.ok) {
        setError(check.reason)
        return
      }
    }
    const id = crypto.randomUUID()
    processPayment({amount: value, name: pool}, () => {
      onGive({id, name: 'Education Fund · ' + pool, giftType: 'Sponsorship', cause: pool, amount: value})
      save({...store, sponsorships: [{id, pool, amount: value, date: today}, ...store.sponsorships]})
      alertMe('Thank you for sponsoring', money(value) + ' · ' + pool)
      setDone({title: money(value) + ' given', text: 'Thank you. Your gift goes to ' + pool + '.', receipt: id})
      setGift('')
      setError('')
      setPage('done')
    })
  }
  function requestSponsor(event) {
    event.preventDefault()
    const value = parseAmount(need.amount.trim())
    if (value < 10000 || value > 2000000) {
      setError('Enter the amount you need, from RM 100 to RM 20,000.')
      return
    }
    if (!need.purpose) {
      setError('Choose what the money is for.')
      return
    }
    if (need.story.trim().length < 20) {
      setError('Tell sponsors a little about you (at least 20 characters).')
      return
    }
    if (!need.consent) {
      setError('Tick the box to let sponsors see your request.')
      return
    }
    const entry = {
      ref: 'SPN-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
      amount: value,
      purpose: need.purpose,
      date: today,
      placedAt: new Date().getTime()
    }
    save({...store, requests: [entry, ...store.requests]})
    alertMe('Sponsor request listed', entry.ref + ' · ' + money(value))
    setDone({
      title: 'Request listed',
      text: 'Sponsors can now see your request. We tell you when one is interested.',
      receipt: ''
    })
    setNeed({amount: '', purpose: '', story: '', consent: false})
    setError('')
    setPage('done')
  }
  function payInvoice() {
    {
      const check = canPay({amount: invoice.amount, balance})
      if (!check.ok) {
        setError(check.reason)
        return
      }
    }
    const id = crypto.randomUUID()
    processPayment({amount: invoice.amount, name: invoice.school}, () => {
      onSpend({
        id,
        name: invoice.school + ' · ' + invoice.title,
        category: 'Fees',
        amount: invoice.amount,
        invoiceRef: invoice.id
      })
      save({
        ...store,
        invoices: store.invoices.map(entry =>
          entry.id === invoice.id ? {...entry, paid: true, paidOn: today, recordId: id} : entry
        )
      })
      alertMe('Fee paid', invoice.title + ' · ' + money(invoice.amount))
      setDone({
        title: money(invoice.amount) + ' paid',
        text: invoice.school + ' has been told. Keep the receipt for your records.',
        receipt: id
      })
      setError('')
      setPage('done')
    })
  }
  function saveReferral(entry) {
    const zakat = readDemo(islamicKey, islamicStart)
    localStorage.setItem(islamicKey, JSON.stringify({...zakat, referrals: [entry, ...(zakat.referrals || [])]}))
    alertMe('Zakat referral sent', entry.reference + ' · ' + entry.state)
  }

  if (page === 'zakat')
    return (
      <Eligibility
        go={go}
        slug="education-fund"
        className="ef"
        back={home}
        backTo="Education Fund"
        store={readDemo(islamicKey, islamicStart)}
        saveReferral={saveReferral}
      />
    )

  if (page === 'done' && done)
    return (
      <Page slug="education-fund" className="ef" go={go} title={done.title} back={home}>
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>{done.title}</h3>
          <p>{done.text}</p>
        </div>
        {done.receipt && (
          <Button kind="secondary" onClick={() => go('/receipts/' + done.receipt)}>
            View receipt
          </Button>
        )}
        <Button onClick={home}>Back to Education Fund</Button>
      </Page>
    )

  if (page === 'apply' && programme)
    return (
      <Apply
        programme={programme}
        store={store}
        save={save}
        today={today}
        back={() => setPage('detail')}
        onSubmitted={entry => {
          setAppId(entry.id)
          alertMe('Application sent', entry.ref + ' · ' + programme.name)
          setPage('submitted')
        }}
      />
    )

  if (page === 'submitted' && app)
    return (
      <Page slug="education-fund" className="ef" go={go} title="Application sent" back={home}>
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>{programmeOf(app.programmeId).name}</h3>
          <p>Your application is with the reviewers. You will get an alert when there is a decision.</p>
          <strong className="rw-code">{app.ref}</strong>
        </div>
        <Button onClick={() => setPage('app')}>Track this application</Button>
        <Button kind="secondary" onClick={home}>
          Back to Education Fund
        </Button>
      </Page>
    )

  if (page === 'profile')
    return (
      <Page
        slug="education-fund"
        className="ef"
        go={go}
        title="Check eligibility"
        back={() => setPage(programmeId ? 'detail' : 'list')}>
        <p className="rw-note">
          Tell us once about your studies. We use it to show which programmes you may qualify for and to fill in your
          applications.
        </p>
        <form id="ef-profile" className="module-panel registration-form-card" onSubmit={saveProfile} noValidate>
          <Dropdown
            label="Level of study"
            value={profile.level}
            options={levels}
            onChange={value => edit(setProfile, {...profile, level: value})}
          />
          <label>
            Latest result (CGPA or equivalent, 0 to 4)
            <input
              inputMode="decimal"
              autoComplete="off"
              maxLength={4}
              value={profile.cgpa}
              onChange={event => edit(setProfile, {...profile, cgpa: event.target.value})}
            />
          </label>
          <label>
            Household monthly income (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              maxLength={11}
              value={profile.income}
              onChange={event => edit(setProfile, {...profile, income: event.target.value})}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={profile.citizen}
              onChange={event => edit(setProfile, {...profile, citizen: event.target.checked})}
            />{' '}
            I am a Malaysian citizen
          </label>
        </form>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" form="ef-profile">
          Save and check
        </Button>
      </Page>
    )

  if (page === 'detail' && programme) {
    const fit = matchProgramme(programme, store.profile, today)
    const drafted = Boolean(store.drafts[programme.id])
    const left = daysLeft(programme, today)
    return (
      <Page slug="education-fund" className="ef" go={go} title="Details" back={back}>
        <h2 className="ef-title">{programme.name}</h2>
        <div className="module-panel ef-award">
          <span className="mk-kind">{programme.type}</span>
          <strong>{money(programme.amount)}</strong>
          <small>
            {programme.instalments === 1 ? 'Paid once' : 'Paid in ' + programme.instalments + ' instalments'} ·{' '}
            {programme.sponsor}
          </small>
        </div>
        <p>{programme.about}</p>
        {programme.deadline >= today && (
          <Button
            disabled={fit.known && !fit.ok}
            onClick={() => {
              setError('')
              setPage('apply')
            }}>
            {drafted ? 'Continue my draft' : 'Apply'}
          </Button>
        )}
        <FlowDetails
          rows={[
            ['Open to', programme.levels.join(', ')],
            ['Based on', programme.need],
            ['Minimum result', programme.minCgpa.toFixed(2)],
            ['Household income', programme.maxIncome ? money(programme.maxIncome) + ' a month or less' : 'No limit'],
            ['Covers', programme.covers.join(', ')],
            [
              'Deadline',
              fmt(programme.deadline) + (left >= 0 ? ' · ' + left + (left === 1 ? ' day left' : ' days left') : '')
            ]
          ]}
        />
        {fit.known ? (
          <div className={'module-panel mk-escrow' + (fit.ok ? '' : ' mk-escrow-off')} role="status">
            <strong>{fit.ok ? 'You may qualify' : 'You may not qualify'}</strong>
            {fit.ok ? (
              <small>Your profile matches the rules. The reviewers make the final decision.</small>
            ) : (
              fit.reasons.map(text => <small key={text}>{text}</small>)
            )}
          </div>
        ) : (
          <Button kind="secondary" onClick={openProfile}>
            Check my eligibility
          </Button>
        )}
        {fit.known && (
          <button type="button" className="text-button" onClick={openProfile}>
            Update my details
          </button>
        )}
      </Page>
    )
  }

  if (page === 'list') {
    const text = query.trim().toLowerCase()
    const shown = programmes
      .filter(
        entry =>
          (type === 'All' || entry.type === type) &&
          (level === 'All' || entry.levels.includes(level)) &&
          (!text || (entry.name + ' ' + entry.sponsor).toLowerCase().includes(text))
      )
      .sort(
        (a, b) => (a.deadline < today ? 1 : 0) - (b.deadline < today ? 1 : 0) || a.deadline.localeCompare(b.deadline)
      )
    return (
      <Page slug="education-fund" className="ef" go={go} title="Scholarships" back={home}>
        <label className="rw-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search scholarships"
            aria-label="Search scholarships"
          />
        </label>
        <div className="rw-chips" role="group" aria-label="Type">
          {['All', ...types].map(name => (
            <button type="button" key={name} aria-pressed={type === name} onClick={() => setType(name)}>
              {name}
            </button>
          ))}
        </div>
        <div className="rw-chips" role="group" aria-label="Level">
          {['All', ...levels].map(name => (
            <button type="button" key={name} aria-pressed={level === name} onClick={() => setLevel(name)}>
              {name}
            </button>
          ))}
        </div>
        {!store.profile && (
          <button type="button" className="text-button" onClick={openProfile}>
            Tell us about your studies to see what you may qualify for
          </button>
        )}
        {shown.length === 0 ? (
          <p className="rw-note">No programmes match. Try another filter.</p>
        ) : (
          <Rows label="Scholarships">
            {shown.map(entry => (
              <Row
                key={entry.id}
                icon="cap"
                title={entry.name}
                sub={entry.sponsor + ' · ' + entry.type + ' · closes ' + fmt(entry.deadline)}
                amount={money(entry.amount)}
                aside={<Fit programme={entry} profile={store.profile} today={today} />}
                onClick={() => open(entry.id)}
              />
            ))}
          </Rows>
        )}
      </Page>
    )
  }

  if (page === 'app' && app) {
    const owner = programmeOf(app.programmeId)
    const at = stageOf(app, now)
    const label = stageLabel(app, now)
    const names = [
      'Submitted',
      'In review',
      at === 2 && app.decision === 'Declined'
        ? 'Not successful'
        : at === 2 && app.status === 'Active'
          ? 'Your decision'
          : 'Decision',
      'Accepted'
    ]
    return (
      <Page slug="education-fund" className="ef" go={go} title="Application" back={back}>
        <h2 className="ef-title">{owner.name}</h2>
        <div className="ef-ref">
          <strong>{app.ref}</strong>
          <small>
            Sent {fmt(app.date)}, {money(owner.amount)}
          </small>
          <span className="mk-chip" data-tone={tone(label)}>
            {label}
          </span>
        </div>
        <ol className="mk-timeline" aria-label="Application progress">
          {names.map((name, index) => (
            <li key={name} data-state={index < at ? 'done' : index === at ? 'now' : 'next'}>
              <span className="mk-dot">{index < at ? '✓' : ''}</span>
              <b>{name}</b>
              <small>{index === 0 ? fmt(app.date) : index === 3 && app.acceptedOn ? fmt(app.acceptedOn) : ''}</small>
            </li>
          ))}
        </ol>
        {at === 2 && app.decision === 'Offer' && app.status === 'Active' && (
          <div className="module-panel mk-escrow">
            <strong>You have an offer of {money(owner.amount)}</strong>
            <small>
              {owner.instalments === 1
                ? 'Paid once, straight into your current account.'
                : 'Paid in ' +
                  owner.instalments +
                  ' instalments three months apart. The first is paid when you accept.'}
            </small>
            <Button onClick={accept}>Accept the offer</Button>
            <Button kind="secondary" onClick={declineOffer}>
              Decline
            </Button>
          </div>
        )}
        {at === 2 && app.decision === 'Declined' && (
          <div className="module-panel mk-escrow mk-escrow-off">
            <strong>Not successful this time</strong>
            <small>{app.reason}</small>
            <Button kind="secondary" onClick={() => setPage('list')}>
              See other scholarships
            </Button>
          </div>
        )}
        {app.status === 'Offer declined' && <p className="rw-note">You declined this offer.</p>}
        {app.status === 'Accepted' && (
          <section className="rw-section">
            <h2>Payments</h2>
            <Rows label="Payments">
              {app.schedule.map(item => (
                <Row
                  key={item.id}
                  icon={item.status === 'Paid' ? 'cashback' : 'history'}
                  title={money(item.amount)}
                  sub={item.status === 'Paid' ? 'Paid ' + fmt(item.paidOn) : 'Due ' + fmt(item.date)}
                  chip={item.status === 'Paid' ? 'Paid' : 'Scheduled'}
                  tone={item.status === 'Paid' ? 'ok' : 'open'}
                />
              ))}
            </Rows>
          </section>
        )}
        <FlowDetails
          rows={[
            ['Institution', app.institution],
            ['Course', app.course],
            ['Result', Number(app.cgpa).toFixed(2)],
            ['Household income', money(app.income) + ' a month'],
            ['Documents', Object.keys(app.documents).length + ' attached']
          ]}
        />
      </Page>
    )
  }

  if (page === 'apps')
    return (
      <Page slug="education-fund" className="ef" go={go} title="My applications" back={home}>
        {store.applications.length === 0 ? (
          <p className="rw-note">No applications yet. Find a scholarship to apply.</p>
        ) : (
          <Rows label="Applications">
            {store.applications.map(entry => {
              const label = stageLabel(entry, now)
              return (
                <Row
                  key={entry.id}
                  icon="statement"
                  title={programmeOf(entry.programmeId).name}
                  sub={entry.ref + ' · ' + fmt(entry.date)}
                  chip={label}
                  tone={tone(label)}
                  onClick={() => openApp(entry.id)}
                />
              )
            })}
          </Rows>
        )}
        {Object.keys(store.drafts).length > 0 && (
          <section className="rw-section">
            <h2>Drafts</h2>
            <Rows label="Drafts">
              {Object.keys(store.drafts).map(id => (
                <Row
                  key={id}
                  icon="pencil"
                  title={programmeOf(id).name}
                  sub="Saved draft · tap to continue"
                  onClick={() => open(id)}
                />
              ))}
            </Rows>
          </section>
        )}
      </Page>
    )

  if (page === 'balance') {
    const upcoming = store.applications
      .flatMap(entry => (entry.schedule || []).filter(item => item.status === 'Scheduled').map(item => ({entry, item})))
      .sort((a, b) => a.item.date.localeCompare(b.item.date))
    const paid = store.applications
      .flatMap(entry => (entry.schedule || []).filter(item => item.status === 'Paid').map(item => ({entry, item})))
      .sort((a, b) => b.item.paidOn.localeCompare(a.item.paidOn))
    return (
      <Page slug="education-fund" className="ef" go={go} title="Bursary balance" back={home}>
        <ModuleHero
          label="Received so far"
          value={money(received(store.applications))}
          sub={
            'Awarded ' +
            money(awarded(store.applications)) +
            ' · still to come ' +
            money(awarded(store.applications) - received(store.applications))
          }
        />
        {upcoming.length > 0 && (
          <section className="rw-section">
            <h2>Coming up</h2>
            <Rows label="Coming up">
              {upcoming.map(({entry, item}) => (
                <Row
                  key={item.id}
                  icon="calendar"
                  title={programmeOf(entry.programmeId).name}
                  sub={'Due ' + fmt(item.date)}
                  amount={money(item.amount)}
                  chip="Scheduled"
                />
              ))}
            </Rows>
          </section>
        )}
        {paid.length > 0 && (
          <section className="rw-section">
            <h2>Received</h2>
            <Rows label="Received">
              {paid.map(({entry, item}) => (
                <Row
                  key={item.id}
                  icon="in"
                  direction="in"
                  title={programmeOf(entry.programmeId).name}
                  sub={'Paid ' + fmt(item.paidOn)}
                  amount={'+' + money(item.amount)}
                />
              ))}
            </Rows>
          </section>
        )}
        {upcoming.length + paid.length === 0 && (
          <p className="rw-note">Nothing yet. When you accept an offer, the payments show here.</p>
        )}
      </Page>
    )
  }

  if (page === 'sponsors')
    return (
      <Page slug="education-fund" className="ef" go={go} title="Sponsors" back={home}>
        <section className="rw-section">
          <h2>Our sponsors</h2>
          <Rows label="Sponsors">
            {sponsors.map(entry => (
              <Row key={entry.id} icon="gift" title={entry.name} sub={entry.about} />
            ))}
          </Rows>
        </section>
        <div className="module-panel ef-sponsor">
          <strong>Sponsor a student</strong>
          <small>Give to a bursary or to the general pool. You get a receipt.</small>
          <form id="ef-sponsor" className="registration-form-card" onSubmit={sponsor} noValidate>
            <Dropdown label="Where it goes" value={pool} options={pools} onChange={value => edit(setPool, value)} />
            <div className="rw-chips" role="group" aria-label="Amount">
              {sponsorPresets.map(value => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={parseAmount(gift.trim()) === value}
                  onClick={() => edit(setGift, (value / 100).toFixed(2))}>
                  {money(value)}
                </button>
              ))}
            </div>
            <label>
              Amount (RM)
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                maxLength={8}
                value={gift}
                onChange={event => edit(setGift, event.target.value)}
              />
            </label>
          </form>
          {error && (
            <p className="notice passcode-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" form="ef-sponsor">
            Give
          </Button>
        </div>
        <div className="module-panel ef-sponsor">
          <strong>Looking for a sponsor?</strong>
          <small>Tell sponsors what you need and why. They see your request and can reach out.</small>
          <Button
            kind="secondary"
            onClick={() => {
              setError('')
              setPage('need')
            }}>
            Ask for a sponsor
          </Button>
        </div>
        {store.requests.length > 0 && (
          <section className="rw-section">
            <h2>Your sponsor requests</h2>
            <Rows label="Sponsor requests">
              {store.requests.map(entry => {
                const matched = now - entry.placedAt > 120000
                return (
                  <Row
                    key={entry.ref}
                    icon="search"
                    title={money(entry.amount) + ' · ' + entry.purpose}
                    sub={
                      entry.ref +
                      ' · ' +
                      fmt(entry.date) +
                      (matched ? ' · Bina Ilmu Foundation is interested and will contact you' : '')
                    }
                    chip={matched ? 'Interest' : 'Listed'}
                    tone={matched ? 'ok' : 'open'}
                  />
                )
              })}
            </Rows>
          </section>
        )}
        {store.sponsorships.length > 0 && (
          <section className="rw-section">
            <h2>Your sponsorships</h2>
            <Rows label="Sponsorships">
              {store.sponsorships.map(entry => (
                <Row
                  key={entry.id}
                  icon="gift"
                  direction="out"
                  title={entry.pool}
                  sub={fmt(entry.date)}
                  amount={'-' + money(entry.amount)}
                />
              ))}
            </Rows>
          </section>
        )}
      </Page>
    )

  if (page === 'need')
    return (
      <Page slug="education-fund" className="ef" go={go} title="Ask for a sponsor" back={() => setPage('sponsors')}>
        <form id="ef-need" className="module-panel registration-form-card" onSubmit={requestSponsor} noValidate>
          <label>
            Amount you need (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={8}
              value={need.amount}
              onChange={event => edit(setNeed, {...need, amount: event.target.value})}
            />
          </label>
          <Dropdown
            label="What it is for"
            value={need.purpose}
            options={amountPurposes}
            onChange={value => edit(setNeed, {...need, purpose: value})}
          />
          <label>
            About you
            <input
              autoComplete="off"
              maxLength={200}
              value={need.story}
              onChange={event => edit(setNeed, {...need, story: event.target.value})}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={need.consent}
              onChange={event => edit(setNeed, {...need, consent: event.target.checked})}
            />{' '}
            Sponsors may see my request and my first name
          </label>
        </form>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" form="ef-need">
          List my request
        </Button>
      </Page>
    )

  if (page === 'fee' && invoice)
    return (
      <Page slug="education-fund" className="ef" go={go} title={invoice.title} back={back}>
        <div className="module-panel ef-award">
          <span className="mk-kind">{invoice.school}</span>
          <strong>{money(invoice.amount)}</strong>
          <small>
            {invoice.id} · due {fmt(invoice.due)}
          </small>
        </div>
        <p className="rw-note">Your current account balance is {money(balance)}.</p>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button onClick={payInvoice}>Pay {money(invoice.amount)}</Button>
      </Page>
    )

  if (page === 'fees')
    return (
      <Page slug="education-fund" className="ef" go={go} title="Pay fees" back={home}>
        <Rows label="Fees">
          {[...store.invoices]
            .sort((a, b) => Number(a.paid) - Number(b.paid) || a.due.localeCompare(b.due))
            .map(entry => (
              <Row
                key={entry.id}
                icon="receipt"
                title={entry.title}
                sub={
                  entry.school +
                  ' · ' +
                  entry.id +
                  ' · ' +
                  (entry.paid ? 'paid ' + fmt(entry.paidOn) : 'due ' + fmt(entry.due))
                }
                {...(entry.paid
                  ? {chip: 'Paid', tone: 'ok'}
                  : {
                      amount: money(entry.amount),
                      direction: 'out',
                      chip: entry.due < today ? 'Overdue' : '',
                      tone: 'warn',
                      onClick: () => openFee(entry.id)
                    })}
              />
            ))}
        </Rows>
        {entryNote(store.invoices)}
        {store.invoices
          .filter(entry => entry.paid && entry.recordId)
          .map(entry => (
            <Button kind="secondary" key={entry.id} onClick={() => go('/receipts/' + entry.recordId)}>
              Receipt for {entry.title}
            </Button>
          ))}
      </Page>
    )

  const offers = store.applications.filter(
    entry => stageOf(entry, now) === 2 && entry.decision === 'Offer' && entry.status === 'Active'
  )
  const soon = programmes.filter(entry => entry.deadline >= today).sort((a, b) => a.deadline.localeCompare(b.deadline))
  const unpaid = store.invoices.filter(entry => !entry.paid)
  const due = [...unpaid].sort((a, b) => a.due.localeCompare(b.due))
  const total = awarded(store.applications)
  const sections = [
    [
      'scholarships',
      '/masrif/ef-scholarships.svg',
      'Scholarships',
      'Find bursaries and scholarships and apply.',
      soon.length + ' open now',
      () => {
        setError('')
        setPage('list')
      }
    ],
    [
      'applications',
      '/masrif/ef-applications.svg',
      'Applications',
      'Track what you sent and answer offers.',
      offers.length
        ? offers.length + (offers.length === 1 ? ' offer waiting' : ' offers waiting')
        : store.applications.length + ' sent',
      () => setPage('apps')
    ],
    [
      'fees',
      '/masrif/ef-fees.svg',
      'Fees',
      'Pay your school invoices and keep receipts.',
      unpaid.length ? unpaid.length + ' to pay' : 'All paid',
      () => setPage('fees')
    ],
    [
      'sponsors',
      '/masrif/ef-sponsors.svg',
      'Sponsors',
      'Sponsor a student, or ask for a sponsor.',
      sponsors.length + ' sponsors',
      () => {
        setError('')
        setPage('sponsors')
      }
    ]
  ]
  return (
    <Page slug="education-fund" className="ef" go={go} title="SKEB Education Fund">
      {offers.length + due.length > 0 && (
        <section className="rw-section">
          <h2>Needs you</h2>
          <ul className="ef-cards">
            {offers.map(entry => (
              <li key={entry.id} className="ef-todo">
                <span>
                  <strong>{programmeOf(entry.programmeId).name}</strong>
                  <small>{money(programmeOf(entry.programmeId).amount)} offered to you</small>
                </span>
                <button type="button" onClick={() => openApp(entry.id)}>
                  View offer
                </button>
              </li>
            ))}
            {due.map(entry => {
              const days = daysLeft({deadline: entry.due}, today)
              return (
                <li key={entry.id} className="ef-todo">
                  <span>
                    <strong>{entry.title}</strong>
                    <small data-late={days < 7 || undefined}>
                      {money(entry.amount)},{' '}
                      {days < 0
                        ? 'overdue'
                        : days === 0
                          ? 'due today'
                          : 'due in ' + days + (days === 1 ? ' day' : ' days')}
                    </small>
                  </span>
                  <button type="button" onClick={() => openFee(entry.id)}>
                    Pay
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {total > 0 && (
        <button type="button" className="ef-money" onClick={() => setPage('balance')}>
          <small>Bursary received</small>
          <strong>{money(received(store.applications))}</strong>
          <small>{money(total - received(store.applications))} still to come</small>
        </button>
      )}
      <ul className="ef-cards" aria-label="Education Fund">
        {sections.map(([key, art, title, about, status, go2]) => (
          <li key={key}>
            <button type="button" className="ef-feature" data-feature={key} onClick={go2}>
              <span className="ef-feature-text">
                <strong>{title}</strong>
                <small>{about}</small>
                <b>{status}</b>
              </span>
              <img src={art} alt="" />
            </button>
          </li>
        ))}
      </ul>
      <section className="rw-section">
        <div className="row">
          <h2>Closing soon</h2>
          <button type="button" className="text-button" onClick={() => setPage('list')}>
            See all
          </button>
        </div>
        <Rows label="Closing soon">
          {soon.slice(0, 3).map(entry => (
            <Row
              key={entry.id}
              icon="cap"
              title={entry.name}
              sub={money(entry.amount) + ' · closes ' + fmt(entry.deadline)}
              aside={<Fit programme={entry} profile={store.profile} today={today} />}
              onClick={() => open(entry.id)}
            />
          ))}
        </Rows>
      </section>
      <section className="rw-card ef-zakat">
        <strong>Zakat education assistance</strong>
        <small>Find out if you may get help from the zakat authority and ask them to contact you.</small>
        <Button kind="secondary" onClick={() => setPage('zakat')}>
          Check zakat eligibility
        </Button>
      </section>
      {!store.profile && (
        <section className="rw-card">
          <strong>See what you may qualify for</strong>
          <small>Tell us about your studies once. We use it to match you with programmes.</small>
          <Button kind="secondary" onClick={openProfile}>
            Check my eligibility
          </Button>
        </section>
      )}
    </Page>
  )
}

function entryNote(invoices) {
  return invoices.some(entry => !entry.paid) ? (
    <p className="rw-note">Invoices come from your school. Paying here tells the school straight away.</p>
  ) : (
    <p className="rw-note">All your invoices are paid.</p>
  )
}
