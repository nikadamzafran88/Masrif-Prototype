import { useEffect, useRef, useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money, parseAmount } from '../../demo'
import { islamicKey, islamicStart } from '../islamic/data'
import { Eligibility } from '../islamic/Eligibility'
import { Apply } from './Apply'
import { fundKey, fundStart, levels, pools, programmes, sponsorPresets, sponsors, types } from './data'
import { awarded, daysLeft, dueItems, fmt, isoDay, matchProgramme, received, scheduleFor, stageLabel, stageOf } from './service'
import '../market/Market.css'
import './EducationFund.css'

/* SKEB Education Fund: find scholarships and bursaries, check eligibility, apply, track the decision, accept an offer,
   receive the money, ask for zakat education assistance, sponsor a student and pay school fees.
   Sponsors and approvers work in a separate web portal; here an application is decided automatically after a short wait.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const notifyKey = 'masrif-demo-fund-notified'
const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const alertMe = (title, text) => { if (alertsOn()) addDemoAlert('Updates', title, text) }
const loadStore = () => ({...fundStart, ...readDemo(fundKey, fundStart)})
const programmeOf = id => programmes.find(entry => entry.id === id)
const amountPurposes = ['Tuition', 'Books and devices', 'Living costs', 'Other']
const tone = status => status === 'Offer made' || status === 'Accepted' ? 'ok' : status === 'Not successful' || status === 'Offer declined' ? 'warn' : 'open'

function Fit({programme, profile, today}) {
  const fit = matchProgramme(programme, profile, today)
  if (programme.deadline < today) return <span className="mk-chip" data-tone="warn">Closed</span>
  if (!fit.known) return <span className="mk-chip" data-tone="open">Check eligibility</span>
  return fit.ok ? <span className="mk-chip" data-tone="ok">You may qualify</span> : <span className="mk-chip" data-tone="warn">Not eligible</span>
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
  const save = next => { localStorage.setItem(fundKey, JSON.stringify(next)); setStore(next) }
  const programme = programmeOf(programmeId)
  const app = store.applications.find(entry => entry.id === appId)
  const invoice = store.invoices.find(entry => entry.id === invoiceId)
  const edit = (setter, value) => { setter(value); setError('') }
  const home = () => { setError(''); setPage('home') }
  const open = id => { setProgrammeId(id); setError(''); setPage('detail') }

  useEffect(() => { storeRef.current = store })
  useEffect(() => {
    const timer = setInterval(() => {
      const time = new Date().getTime()
      setNow(time)
      const seen = JSON.parse(localStorage.getItem(notifyKey) || '{}')
      let changed = false
      for (const entry of storeRef.current.applications) {
        if (!entry.placedAt || seen[entry.id] || stageOf(entry, time) < 2) continue
        seen[entry.id] = true; changed = true
        alertMe(entry.decision === 'Offer' ? 'Scholarship offer' : 'Application decided', entry.ref + ' · ' + programmeOf(entry.programmeId).name)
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
    const next = {...current, applications: current.applications.map(entry => ({...entry, schedule: (entry.schedule || []).map(item => ids.has(item.id) ? {...item, status: 'Paid', paidOn: today} : item)}))}
    save(next)
    return next
  }
  useEffect(() => { if (!ran.current) { ran.current = true; processDue(store) } })

  function accept() {
    const owner = programmeOf(app.programmeId)
    const next = {...store, applications: store.applications.map(entry => entry.id === app.id ? {...entry, status: 'Accepted', acceptedOn: today, schedule: scheduleFor(owner, today, () => crypto.randomUUID())} : entry)}
    save(next)
    alertMe('Offer accepted', app.ref + ' · ' + owner.name)
    processDue(next)
  }
  function declineOffer() {
    save({...store, applications: store.applications.map(entry => entry.id === app.id ? {...entry, status: 'Offer declined'} : entry)})
  }

  function saveProfile(event) {
    event.preventDefault()
    if (!profile.level) { setError('Choose your level of study.'); return }
    if (!/^[0-4](\.\d{1,2})?$/.test(profile.cgpa) || Number(profile.cgpa) > 4) { setError('Enter your result as a number from 0 to 4, for example 3.45.'); return }
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(profile.income.trim())) { setError('Enter your household monthly income in ringgit.'); return }
    save({...store, profile: {level: profile.level, cgpa: profile.cgpa, income: parseAmount(profile.income.trim()), citizen: profile.citizen}})
    setError(''); setPage(programmeId ? 'detail' : 'list')
  }
  const openProfile = () => { const p = store.profile; setProfile(p ? {level: p.level, cgpa: p.cgpa, income: (p.income / 100).toFixed(2), citizen: p.citizen} : {level: '', cgpa: '', income: '', citizen: true}); setError(''); setPage('profile') }

  function sponsor(event) {
    event.preventDefault()
    const value = parseAmount(gift.trim())
    if (!pool) { setError('Choose where your gift goes.'); return }
    if (value < 1000 || value > 5000000) { setError('Enter an amount from RM 10 to RM 50,000.'); return }
    { const check = canPay({amount: value, balance}); if (!check.ok) { setError(check.reason); return } }
    const id = crypto.randomUUID()
    onGive({id, name: 'Education Fund · ' + pool, giftType: 'Sponsorship', cause: pool, amount: value})
    save({...store, sponsorships: [{id, pool, amount: value, date: today}, ...store.sponsorships]})
    alertMe('Thank you for sponsoring', money(value) + ' · ' + pool)
    setDone({title: money(value) + ' given', text: 'Thank you. Your gift goes to ' + pool + '.', receipt: id}); setGift(''); setError(''); setPage('done')
  }
  function requestSponsor(event) {
    event.preventDefault()
    const value = parseAmount(need.amount.trim())
    if (value < 10000 || value > 2000000) { setError('Enter the amount you need, from RM 100 to RM 20,000.'); return }
    if (!need.purpose) { setError('Choose what the money is for.'); return }
    if (need.story.trim().length < 20) { setError('Tell sponsors a little about you (at least 20 characters).'); return }
    if (!need.consent) { setError('Tick the box to let sponsors see your request.'); return }
    const entry = {ref: 'SPN-' + crypto.randomUUID().slice(0, 6).toUpperCase(), amount: value, purpose: need.purpose, date: today, placedAt: new Date().getTime()}
    save({...store, requests: [entry, ...store.requests]})
    alertMe('Sponsor request listed', entry.ref + ' · ' + money(value))
    setDone({title: 'Request listed', text: 'Sponsors can now see your request. We tell you when one is interested.', receipt: ''}); setNeed({amount: '', purpose: '', story: '', consent: false}); setError(''); setPage('done')
  }
  function payInvoice() {
    { const check = canPay({amount: invoice.amount, balance}); if (!check.ok) { setError(check.reason); return } }
    const id = crypto.randomUUID()
    onSpend({id, name: invoice.school + ' · ' + invoice.title, category: 'Fees', amount: invoice.amount, invoiceRef: invoice.id})
    save({...store, invoices: store.invoices.map(entry => entry.id === invoice.id ? {...entry, paid: true, paidOn: today, recordId: id} : entry)})
    alertMe('Fee paid', invoice.title + ' · ' + money(invoice.amount))
    setDone({title: money(invoice.amount) + ' paid', text: invoice.school + ' has been told. Keep the receipt for your records.', receipt: id}); setError(''); setPage('done')
  }
  function saveReferral(entry) {
    const zakat = readDemo(islamicKey, islamicStart)
    localStorage.setItem(islamicKey, JSON.stringify({...zakat, referrals: [entry, ...(zakat.referrals || [])]}))
    alertMe('Zakat referral sent', entry.reference + ' · ' + entry.state)
  }

  if (page === 'zakat') return <Eligibility back={home} store={readDemo(islamicKey, islamicStart)} saveReferral={saveReferral}/>

  if (page === 'done' && done) return <FlowStep title={done.title}>
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{done.title}</h3><p>{done.text}</p></div>
    {done.receipt && <Button kind="secondary" onClick={() => go('/receipts/' + done.receipt)}>View receipt</Button>}
    <Button onClick={home}>Back to Education Fund</Button>
  </FlowStep>

  if (page === 'apply' && programme) return <Apply programme={programme} store={store} save={save} today={today} back={() => setPage('detail')} onSubmitted={entry => { setAppId(entry.id); alertMe('Application sent', entry.ref + ' · ' + programme.name); setPage('submitted') }}/>

  if (page === 'submitted' && app) return <FlowStep title="Application sent">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{programmeOf(app.programmeId).name}</h3><p>Your application is with the reviewers. You will get an alert when there is a decision.</p><strong className="rw-code">{app.ref}</strong></div>
    <Button onClick={() => setPage('app')}>Track this application</Button>
    <Button kind="secondary" onClick={home}>Back to Education Fund</Button>
  </FlowStep>

  if (page === 'profile') return <FlowStep title="Check eligibility" back={() => setPage(programmeId ? 'detail' : 'list')} backLabel="Cancel">
    <p className="rw-note">Tell us once about your studies. We use it to show which programmes you may qualify for and to fill in your applications.</p>
    <form id="ef-profile" className="module-panel registration-form-card" onSubmit={saveProfile} noValidate>
      <Dropdown label="Level of study" value={profile.level} options={levels} onChange={value => edit(setProfile, {...profile, level: value})}/>
      <label>Latest result (CGPA or equivalent, 0 to 4)<input inputMode="decimal" autoComplete="off" maxLength={4} value={profile.cgpa} onChange={event => edit(setProfile, {...profile, cgpa: event.target.value})}/></label>
      <label>Household monthly income (RM)<input inputMode="decimal" autoComplete="off" maxLength={11} value={profile.income} onChange={event => edit(setProfile, {...profile, income: event.target.value})}/></label>
      <label className="check"><input type="checkbox" checked={profile.citizen} onChange={event => edit(setProfile, {...profile, citizen: event.target.checked})}/> I am a Malaysian citizen</label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="ef-profile">Save and check</Button>
  </FlowStep>

  if (page === 'detail' && programme) {
    const fit = matchProgramme(programme, store.profile, today)
    const drafted = Boolean(store.drafts[programme.id])
    const left = daysLeft(programme, today)
    return <FlowStep title={programme.name} back={() => setPage('list')} backLabel="Back to scholarships">
      <div className="module-panel ef-award"><span className="mk-kind">{programme.type}</span><strong>{money(programme.amount)}</strong><small>{programme.instalments === 1 ? 'Paid once' : 'Paid in ' + programme.instalments + ' instalments'} · {programme.sponsor}</small></div>
      <p>{programme.about}</p>
      <FlowDetails rows={[['Open to', programme.levels.join(', ')], ['Based on', programme.need], ['Minimum result', programme.minCgpa.toFixed(2)], ['Household income', programme.maxIncome ? money(programme.maxIncome) + ' a month or less' : 'No limit'], ['Covers', programme.covers.join(', ')], ['Deadline', fmt(programme.deadline) + (left >= 0 ? ' · ' + left + (left === 1 ? ' day left' : ' days left') : '')]]}/>
      {fit.known ? <div className={'module-panel mk-escrow' + (fit.ok ? '' : ' mk-escrow-off')} role="status"><strong>{fit.ok ? 'You may qualify' : 'You may not qualify'}</strong>{fit.ok ? <small>Your profile matches the rules. The reviewers make the final decision.</small> : fit.reasons.map(text => <small key={text}>{text}</small>)}</div>
        : <Button kind="secondary" onClick={openProfile}>Check my eligibility</Button>}
      {programme.deadline >= today && <Button disabled={fit.known && !fit.ok} onClick={() => { setError(''); setPage('apply') }}>{drafted ? 'Continue my draft' : 'Apply'}</Button>}
      {fit.known && <button type="button" className="text-button" onClick={openProfile}>Update my details</button>}
    </FlowStep>
  }

  if (page === 'list') {
    const text = query.trim().toLowerCase()
    const shown = programmes.filter(entry => (type === 'All' || entry.type === type) && (level === 'All' || entry.levels.includes(level)) && (!text || (entry.name + ' ' + entry.sponsor).toLowerCase().includes(text)))
      .sort((a, b) => (a.deadline < today ? 1 : 0) - (b.deadline < today ? 1 : 0) || a.deadline.localeCompare(b.deadline))
    return <FlowStep title="Scholarships" back={home} backLabel="Back to Education Fund">
      <label className="rw-search"><Icon name="search" size={18}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search scholarships" aria-label="Search scholarships"/></label>
      <div className="rw-chips" role="group" aria-label="Type">{['All', ...types].map(name => <button type="button" key={name} aria-pressed={type === name} onClick={() => setType(name)}>{name}</button>)}</div>
      <div className="rw-chips" role="group" aria-label="Level">{['All', ...levels].map(name => <button type="button" key={name} aria-pressed={level === name} onClick={() => setLevel(name)}>{name}</button>)}</div>
      {!store.profile && <button type="button" className="text-button" onClick={openProfile}>Tell us about your studies to see what you may qualify for</button>}
      {shown.length === 0 ? <p className="rw-note">No programmes match. Try another filter.</p>
        : <div className="rw-list">{shown.map(entry => <button type="button" className="rw-item rw-item-button mk-shop-row" key={entry.id} onClick={() => open(entry.id)}>
            <span><strong>{entry.name}</strong><small>{entry.sponsor} · {entry.type} · closes {fmt(entry.deadline)}</small><span className="mk-row-chips"><b className="ef-amount">{money(entry.amount)}</b><Fit programme={entry} profile={store.profile} today={today}/></span></span>
            <Icon name="arrow" size={18}/>
          </button>)}</div>}
    </FlowStep>
  }

  if (page === 'app' && app) {
    const owner = programmeOf(app.programmeId)
    const at = stageOf(app, now)
    const label = stageLabel(app, now)
    const names = ['Submitted', 'In review', at === 2 && app.decision === 'Declined' ? 'Not successful' : 'Decision', 'Accepted']
    return <FlowStep title={owner.name} back={() => setPage('apps')} backLabel="Back to my applications">
      <div className="module-panel tk-claim-head mk-head"><div><strong>{app.ref}</strong><small>Sent {fmt(app.date)} · {money(owner.amount)}</small></div><span className="mk-chip" data-tone={tone(label)}>{label}</span></div>
      <ol className="mk-timeline" aria-label="Application progress">{names.map((name, index) => <li key={name} data-state={index < at ? 'done' : index === at ? 'now' : 'next'}><span className="mk-dot">{index < at ? '✓' : ''}</span><b>{name}</b><small>{index === 0 ? fmt(app.date) : index === 3 && app.acceptedOn ? fmt(app.acceptedOn) : ''}</small></li>)}</ol>
      {at === 2 && app.decision === 'Offer' && app.status === 'Active' && <div className="module-panel mk-escrow"><strong>You have an offer of {money(owner.amount)}</strong>
        <small>{owner.instalments === 1 ? 'Paid once, straight into your current account.' : 'Paid in ' + owner.instalments + ' instalments three months apart. The first is paid when you accept.'}</small>
        <Button onClick={accept}>Accept the offer</Button><Button kind="secondary" onClick={declineOffer}>Decline</Button></div>}
      {at === 2 && app.decision === 'Declined' && <div className="module-panel mk-escrow mk-escrow-off"><strong>Not successful this time</strong><small>{app.reason}</small><Button kind="secondary" onClick={() => setPage('list')}>See other scholarships</Button></div>}
      {app.status === 'Offer declined' && <p className="rw-note">You declined this offer.</p>}
      {app.status === 'Accepted' && <section className="rw-section"><h2>Payments</h2><div className="rw-list">{app.schedule.map(item => <div className="rw-item" key={item.id}><span><strong>{money(item.amount)}</strong><small>{item.status === 'Paid' ? 'Paid ' + fmt(item.paidOn) : 'Due ' + fmt(item.date)}</small></span><span className="mk-chip" data-tone={item.status === 'Paid' ? 'ok' : 'open'}>{item.status === 'Paid' ? 'Paid' : 'Scheduled'}</span></div>)}</div></section>}
      <FlowDetails rows={[['Institution', app.institution], ['Course', app.course], ['Result', Number(app.cgpa).toFixed(2)], ['Household income', money(app.income) + ' a month'], ['Documents', Object.keys(app.documents).length + ' attached']]}/>
    </FlowStep>
  }

  if (page === 'apps') return <FlowStep title="My applications" back={home} backLabel="Back to Education Fund">
    {store.applications.length === 0 ? <p className="rw-note">No applications yet. Find a scholarship to apply.</p>
      : <div className="rw-list">{store.applications.map(entry => { const label = stageLabel(entry, now); return <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => { setAppId(entry.id); setPage('app') }}>
          <span><strong>{programmeOf(entry.programmeId).name}</strong><small>{entry.ref} · {fmt(entry.date)}</small></span><span className="mk-chip" data-tone={tone(label)}>{label}</span>
        </button> })}</div>}
    {Object.keys(store.drafts).length > 0 && <section className="rw-section"><h2>Drafts</h2><div className="rw-list">{Object.keys(store.drafts).map(id => <button type="button" className="rw-item rw-item-button" key={id} onClick={() => open(id)}><span><strong>{programmeOf(id).name}</strong><small>Saved draft · tap to continue</small></span><Icon name="arrow" size={18}/></button>)}</div></section>}
  </FlowStep>

  if (page === 'balance') {
    const upcoming = store.applications.flatMap(entry => (entry.schedule || []).filter(item => item.status === 'Scheduled').map(item => ({entry, item}))).sort((a, b) => a.item.date.localeCompare(b.item.date))
    const paid = store.applications.flatMap(entry => (entry.schedule || []).filter(item => item.status === 'Paid').map(item => ({entry, item}))).sort((a, b) => b.item.paidOn.localeCompare(a.item.paidOn))
    return <FlowStep title="Bursary balance" back={home} backLabel="Back to Education Fund">
      <section className="rw-hero"><small>Received so far</small><strong className="rw-hero-value">{money(received(store.applications))}</strong><span className="rw-hero-sub">Awarded {money(awarded(store.applications))} · still to come {money(awarded(store.applications) - received(store.applications))}</span></section>
      {upcoming.length > 0 && <section className="rw-section"><h2>Coming up</h2><div className="rw-list">{upcoming.map(({entry, item}) => <div className="rw-item" key={item.id}><span><strong>{money(item.amount)}</strong><small>{programmeOf(entry.programmeId).name} · {fmt(item.date)}</small></span></div>)}</div></section>}
      {paid.length > 0 && <section className="rw-section"><h2>Received</h2><div className="rw-list">{paid.map(({entry, item}) => <div className="rw-item" key={item.id}><span><strong>{money(item.amount)}</strong><small>{programmeOf(entry.programmeId).name} · {fmt(item.paidOn)}</small></span><b className="fm-in">Paid</b></div>)}</div></section>}
      {upcoming.length + paid.length === 0 && <p className="rw-note">Nothing yet. When you accept an offer, the payments show here.</p>}
    </FlowStep>
  }

  if (page === 'sponsors') return <FlowStep title="Sponsors" back={home} backLabel="Back to Education Fund">
    <section className="rw-section"><h2>Our sponsors</h2><div className="rw-list">{sponsors.map(entry => <div className="rw-item" key={entry.id}><span><strong>{entry.name}</strong><small>{entry.about}</small></span></div>)}</div></section>
    <div className="module-panel ef-sponsor"><strong>Sponsor a student</strong><small>Give to a bursary or to the general pool. You get a receipt.</small>
      <form id="ef-sponsor" className="registration-form-card" onSubmit={sponsor} noValidate>
        <Dropdown label="Where it goes" value={pool} options={pools} onChange={value => edit(setPool, value)}/>
        <div className="rw-chips" role="group" aria-label="Amount">{sponsorPresets.map(value => <button type="button" key={value} aria-pressed={parseAmount(gift.trim()) === value} onClick={() => edit(setGift, (value / 100).toFixed(2))}>{money(value)}</button>)}</div>
        <label>Amount (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={8} value={gift} onChange={event => edit(setGift, event.target.value)}/></label>
      </form>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button type="submit" form="ef-sponsor">Give</Button></div>
    <div className="module-panel ef-sponsor"><strong>Looking for a sponsor?</strong><small>Tell sponsors what you need and why. They see your request and can reach out.</small>
      <Button kind="secondary" onClick={() => { setError(''); setPage('need') }}>Ask for a sponsor</Button></div>
    {store.requests.length > 0 && <section className="rw-section"><h2>Your sponsor requests</h2><div className="rw-list">{store.requests.map(entry => { const matched = now - entry.placedAt > 120000; return <div className="rw-item" key={entry.ref}><span><strong>{money(entry.amount)} · {entry.purpose}</strong><small>{entry.ref} · {fmt(entry.date)}{matched ? ' · Bina Ilmu Foundation is interested and will contact you' : ''}</small></span><span className="mk-chip" data-tone={matched ? 'ok' : 'open'}>{matched ? 'Interest' : 'Listed'}</span></div> })}</div></section>}
    {store.sponsorships.length > 0 && <section className="rw-section"><h2>Your sponsorships</h2><div className="rw-list">{store.sponsorships.map(entry => <div className="rw-item" key={entry.id}><span><strong>{money(entry.amount)}</strong><small>{entry.pool} · {fmt(entry.date)}</small></span></div>)}</div></section>}
  </FlowStep>

  if (page === 'need') return <FlowStep title="Ask for a sponsor" back={() => setPage('sponsors')} backLabel="Cancel">
    <form id="ef-need" className="module-panel registration-form-card" onSubmit={requestSponsor} noValidate>
      <label>Amount you need (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={8} value={need.amount} onChange={event => edit(setNeed, {...need, amount: event.target.value})}/></label>
      <Dropdown label="What it is for" value={need.purpose} options={amountPurposes} onChange={value => edit(setNeed, {...need, purpose: value})}/>
      <label>About you<input autoComplete="off" maxLength={200} value={need.story} onChange={event => edit(setNeed, {...need, story: event.target.value})}/></label>
      <label className="check"><input type="checkbox" checked={need.consent} onChange={event => edit(setNeed, {...need, consent: event.target.checked})}/> Sponsors may see my request and my first name</label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="ef-need">List my request</Button>
  </FlowStep>

  if (page === 'fee' && invoice) return <FlowStep title={invoice.title} back={() => { setError(''); setPage('fees') }} backLabel="Back to fees">
    <div className="module-panel ef-award"><span className="mk-kind">{invoice.school}</span><strong>{money(invoice.amount)}</strong><small>{invoice.id} · due {fmt(invoice.due)}</small></div>
    <p className="rw-note">Your current account balance is {money(balance)}.</p>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button onClick={payInvoice}>Pay {money(invoice.amount)}</Button>
  </FlowStep>

  if (page === 'fees') return <FlowStep title="Pay fees" back={home} backLabel="Back to Education Fund">
    <div className="rw-list">{[...store.invoices].sort((a, b) => Number(a.paid) - Number(b.paid) || a.due.localeCompare(b.due)).map(entry => <button type="button" className="rw-item rw-item-button" key={entry.id} disabled={entry.paid} onClick={() => { setInvoiceId(entry.id); setError(''); setPage('fee') }}>
      <span><strong>{entry.title}</strong><small>{entry.school} · {entry.id} · {entry.paid ? 'paid ' + fmt(entry.paidOn) : 'due ' + fmt(entry.due)}</small></span>
      {entry.paid ? <span className="mk-chip" data-tone="ok">Paid</span> : <span className="ef-due"><b>{money(entry.amount)}</b>{entry.due < today && <span className="mk-chip" data-tone="warn">Overdue</span>}</span>}
    </button>)}</div>
    {entryNote(store.invoices)}
    {store.invoices.filter(entry => entry.paid && entry.recordId).map(entry => <Button kind="secondary" key={entry.id} onClick={() => go('/receipts/' + entry.recordId)}>Receipt for {entry.title}</Button>)}
  </FlowStep>

  const offers = store.applications.filter(entry => stageOf(entry, now) === 2 && entry.decision === 'Offer' && entry.status === 'Active')
  const soon = programmes.filter(entry => entry.deadline >= today).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 3)
  const unpaid = store.invoices.filter(entry => !entry.paid)
  return <div className="module-flow rw ef">
    <section className="rw-hero" aria-label="SKEB Education Fund"><small>Scholarships and student assistance</small><strong className="rw-hero-value">{money(received(store.applications))}</strong>
      <span className="rw-hero-sub">Bursary received · {store.applications.length} {store.applications.length === 1 ? 'application' : 'applications'}</span>
      <div className="saving-actions"><Button onClick={() => { setError(''); setPage('list') }}>Find scholarships</Button><Button kind="secondary" onClick={() => setPage('apps')}>My applications</Button></div>
    </section>
    {offers.length > 0 && <section className="rw-section"><h2>Waiting for you</h2><div className="rw-list">{offers.map(entry => <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => { setAppId(entry.id); setPage('app') }}><span><strong>Offer: {programmeOf(entry.programmeId).name}</strong><small>{money(programmeOf(entry.programmeId).amount)} · accept to receive it</small></span><span className="mk-chip" data-tone="ok">Offer made</span></button>)}</div></section>}
    <div className="mk-quick">
      <button type="button" onClick={() => setPage('balance')}><strong>Bursary</strong><small>{money(awarded(store.applications) - received(store.applications))} to come</small></button>
      <button type="button" onClick={() => setPage('fees')}><strong>Fees</strong><small>{unpaid.length ? unpaid.length + ' to pay' : 'All paid'}</small></button>
      <button type="button" onClick={() => { setError(''); setPage('sponsors') }}><strong>Sponsors</strong><small>Give or ask</small></button>
    </div>
    <section className="rw-section"><div className="row"><h2>Closing soon</h2><button type="button" className="text-button" onClick={() => setPage('list')}>See all</button></div>
      <div className="rw-list">{soon.map(entry => <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => open(entry.id)}><span><strong>{entry.name}</strong><small>{money(entry.amount)} · closes {fmt(entry.deadline)}</small></span><Fit programme={entry} profile={store.profile} today={today}/></button>)}</div>
    </section>
    <section className="rw-card ef-zakat"><strong>Zakat education assistance</strong>
      <small>Find out if you may get help from the zakat authority and ask them to contact you.</small>
      <Button kind="secondary" onClick={() => setPage('zakat')}>Check zakat eligibility</Button></section>
    {!store.profile && <section className="rw-card"><strong>See what you may qualify for</strong><small>Tell us about your studies once. We use it to match you with programmes.</small><Button kind="secondary" onClick={openProfile}>Check my eligibility</Button></section>}
  </div>
}

function entryNote(invoices) {
  return invoices.some(entry => !entry.paid) ? <p className="rw-note">Invoices come from your school. Paying here tells the school straight away.</p> : <p className="rw-note">All your invoices are paid.</p>
}
