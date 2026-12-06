import { useState } from 'react'
import { Button, Icon } from '../../ui'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money, parseAmount } from '../../demo'
import { causesFor, featuredCampaign, giftTypes, givingSummary, islamicKey, islamicStart, nextRun, presets, raisedOf } from './data'
import { Eligibility } from './Eligibility'
import { downloadGivingStatement } from './statement'
import './Islamic.css'

/* SKEB Islamic: every kind of giving in one place. Zakat keeps its own screens; this module links to them.
   List, progress and card styles (rw-*) come from Rewards.css, which loads with the app. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const percent = (raised, goal) => Math.min(100, Math.round(raised / goal * 100))

function Progress({cause, store}) {
  if (!cause.goal) return null
  const raised = raisedOf(cause, store)
  return <div className="isl-progress">
    <div className="rw-bar" role="progressbar" aria-valuenow={percent(raised, cause.goal)} aria-valuemin="0" aria-valuemax="100" aria-label={cause.name + ' progress'}><i style={{width: percent(raised, cause.goal) + '%'}}/></div>
    <small>{money(raised)} of {money(cause.goal)}{cause.ends ? ' · ends ' + cause.ends : ''}</small>
  </div>
}

export function Islamic({go, records = [], balance = 0, onGive}) {
  const [page, setPage] = useState('home')
  const [type, setType] = useState(null)
  const [cause, setCause] = useState(null)
  const [text, setText] = useState('')
  const [recurring, setRecurring] = useState(false)
  const [cadence, setCadence] = useState('Monthly')
  const [error, setError] = useState('')
  const [gift, setGift] = useState(null)
  const [store, setStore] = useState(() => ({...islamicStart, ...readDemo(islamicKey, islamicStart)}))
  const [year] = useState(() => new Date().getFullYear())
  const summary = givingSummary(records, year)
  const save = next => { localStorage.setItem(islamicKey, JSON.stringify(next)); setStore(next) }
  const amount = cause?.price ?? parseAmount(text.trim())
  const home = () => { setPage('home'); setType(null); setCause(null); setText(''); setRecurring(false); setError('') }

  function openType(next) {
    setType(next); setCause(null); setText(''); setRecurring(false); setCadence('Monthly'); setError(''); setPage('pick')
  }
  function pickCause(next) {
    setCause(next); setError('')
    setPage(type.fixed ? 'review' : 'amount')
  }
  function review(event) {
    event?.preventDefault()
    if (amount <= 0) { setError('Enter an amount to continue.'); return }
    setError(''); setPage('review')
  }
  function confirm() {
    if (amount <= 0 || amount > balance) { setError('That is more than your current account balance of ' + money(balance) + '.'); return }
    const id = crypto.randomUUID()
    const entry = {id, name: cause.org, category: 'Giving', giftType: type.label, cause: cause.name, amount}
    onGive(entry)
    const plan = recurring && type.recurring
      ? [{id: 'p' + crypto.randomUUID().slice(0, 8), type: type.label, cause: cause.name, org: cause.org, amount, cadence, next: nextRun(cadence), status: 'Active'}]
      : []
    save({...store, raised: {...store.raised, [cause.id]: (store.raised[cause.id] || 0) + amount}, recurring: [...plan, ...store.recurring]})
    if (alertsOn()) addDemoAlert('Updates', type.label + ' received', money(amount) + ' · ' + cause.name)
    setGift({...entry, recurring: plan.length > 0, cadence})
    setPage('done')
  }
  const togglePlan = id => save({...store, recurring: store.recurring.map(plan => plan.id === id ? {...plan, status: plan.status === 'Active' ? 'Paused' : 'Active'} : plan)})
  const removePlan = id => save({...store, recurring: store.recurring.filter(plan => plan.id !== id)})
  const saveReferral = entry => {
    save({...store, referrals: [entry, ...store.referrals]})
    if (alertsOn()) addDemoAlert('Updates', 'Zakat referral sent', entry.reference + ' · ' + entry.state)
  }

  if (page === 'eligibility') return <Eligibility back={home} store={store} saveReferral={saveReferral}/>

  if (page === 'statement') return <FlowStep title={'Giving statement ' + year} back={home} backLabel="Back to SKEB Islamic">
    <div className="module-panel isl-total"><small>Total given</small><strong>{money(summary.total)}</strong><span>{summary.count} {summary.count === 1 ? 'gift' : 'gifts'}</span></div>
    {Object.keys(summary.byType).length > 0 && <FlowDetails rows={Object.entries(summary.byType).map(([label, value]) => [label, money(value)])}/>}
    {summary.items.length === 0
      ? <p className="rw-note">No gifts recorded yet this year. Your zakat and gifts will appear here.</p>
      : <div className="rw-list">{summary.items.map(item => <button className="rw-item rw-item-button" key={item.id} onClick={() => go('/receipts/' + item.id)}>
          <span><strong>{item.to}</strong><small>{item.date} · {item.type}{item.detail ? ' · ' + item.detail : ''}</small></span>
          <b>{money(item.amount)}</b>
        </button>)}</div>}
    <Button onClick={() => downloadGivingStatement(summary, year).catch(() => setError('The statement could not be saved. Try again.'))}>Save as PDF</Button>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
  </FlowStep>

  if (page === 'pick') return <FlowStep title={type.label} back={home} backLabel="Back">
    <p className="rw-note">{type.blurb} The organisations shown are samples for this prototype.</p>
    <div className="isl-causes">{causesFor(type.id).map(item => <button type="button" className="isl-cause" key={item.id} onClick={() => pickCause(item)}>
      <span><strong>{item.name}</strong><small>{item.org}</small><small>{item.note}</small></span>
      {item.price ? <b>{money(item.price)}</b> : <Icon name="arrow" size={18}/>}
      <Progress cause={item} store={store}/>
    </button>)}</div>
  </FlowStep>

  if (page === 'amount') return <FlowStep title="How much would you like to give?" back={() => setPage('pick')} backLabel="Back">
    <div className="module-panel rw-delivery-item"><span className="tile-icon"><Icon name={type.icon} size={20}/></span><span><strong>{cause.name}</strong><small>{cause.org}</small></span></div>
    <div className="isl-presets" role="group" aria-label="Quick amounts">{presets.map(value => <button type="button" key={value} aria-pressed={amount === value} onClick={() => { setText((value / 100).toFixed(2)); setError('') }}>{money(value).replace('.00', '')}</button>)}</div>
    <form id="isl-amount" className="module-panel registration-form-card" onSubmit={review} noValidate>
      <label>Amount (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={11} value={text} onChange={event => { setText(event.target.value); setError('') }}/></label>
      {type.recurring && <>
        <label className="check"><input type="checkbox" checked={recurring} onChange={event => setRecurring(event.target.checked)}/> Repeat this gift</label>
        {recurring && <div className="isl-presets" role="group" aria-label="How often">{['Weekly', 'Monthly'].map(value => <button type="button" key={value} aria-pressed={cadence === value} onClick={() => setCadence(value)}>{value}</button>)}</div>}
      </>}
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="isl-amount">Review</Button>
  </FlowStep>

  if (page === 'review') return <FlowStep title="Check your gift" back={() => setPage(type.fixed ? 'pick' : 'amount')} backLabel="Back">
    <FlowDetails rows={[['Type', type.label], [type.fixed ? 'Option' : 'Cause', cause.name], ['Recipient', cause.org], ['Amount', money(amount)], ['Fee', 'No fee'], ...(recurring && type.recurring ? [['Repeats', cadence]] : []), ['From', 'Current account']]}/>
    <p className="rw-note">Your current account balance is {money(balance)}. You will get a receipt straight away.</p>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button onClick={confirm}>Confirm and give</Button>
  </FlowStep>

  if (page === 'done') return <FlowStep title="Thank you">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{money(gift.amount)} given</h3><p>{gift.giftType} to {gift.name}. May it be accepted.</p></div>
    {gift.recurring && <p className="rw-note">We saved this as a {gift.cadence.toLowerCase()} gift. You can pause it any time on the SKEB Islamic page.</p>}
    <Button onClick={() => go('/receipts/' + gift.id)}>View receipt</Button>
    <Button kind="secondary" onClick={home}>Back to SKEB Islamic</Button>
  </FlowStep>

  return <div className="module-flow rw isl">
    <section className="rw-hero" aria-label="Giving summary">
      <small>Given in {year}</small>
      <strong className="rw-hero-value">{money(summary.total)}</strong>
      <span className="rw-hero-sub">{summary.count} {summary.count === 1 ? 'gift' : 'gifts'} · Zakat {money(summary.zakat)} · Other giving {money(summary.total - summary.zakat)}</span>
      <div className="saving-actions">
        <Button onClick={() => go('/modules/zakat')}>Pay or calculate zakat</Button>
        <Button kind="secondary" onClick={() => setPage('statement')}>Giving statement</Button>
      </div>
    </section>

    <section className="rw-section"><h2>Ways to give</h2>
      <div className="isl-tiles">{giftTypes.map(item => <button type="button" className="isl-tile" key={item.id} onClick={() => openType(item)}>
        <span className="tile-icon"><Icon name={item.icon} size={20}/></span><strong>{item.label}</strong><small>{item.blurb}</small>
      </button>)}</div>
    </section>

    <section className="rw-card isl-featured" aria-label="Featured Ramadan campaign">
      <small className="isl-eyebrow">Ramadan campaign</small>
      <strong>{featuredCampaign.name}</strong>
      <Progress cause={featuredCampaign} store={store}/>
      <Button onClick={() => { setType(giftTypes.find(item => item.id === 'ramadan')); setCause(featuredCampaign); setText(''); setRecurring(false); setError(''); setPage('amount') }}>Give to this campaign</Button>
    </section>

    <section className="rw-section"><h2>Recurring gifts</h2>
      {store.recurring.length === 0
        ? <p className="rw-note">No recurring gifts yet. Choose Repeat this gift when you give sadaqah, infaq, waqf or to a mosque.</p>
        : <div className="rw-list">{store.recurring.map(plan => <div className="rw-item" key={plan.id}>
            <span><strong>{money(plan.amount)} {plan.cadence.toLowerCase()}</strong><small>{plan.type} · {plan.cause}{plan.status === 'Active' ? ' · next ' + plan.next : ' · paused'}</small></span>
            <span className="isl-plan-actions">
              <button type="button" className="text-button" onClick={() => togglePlan(plan.id)}>{plan.status === 'Active' ? 'Pause' : 'Resume'}</button>
              <button type="button" className="text-button" onClick={() => removePlan(plan.id)} aria-label={'Remove ' + plan.cause}>Remove</button>
            </span>
          </div>)}</div>}
      {store.recurring.length > 0 && <p className="rw-note">In this prototype a saved plan does not charge your account on its own.</p>}
    </section>

    <section className="rw-card isl-help">
      <strong>Need help with zakat?</strong>
      <small>Check if you may be eligible for zakat assistance, and ask the authority to contact you.</small>
      <Button kind="secondary" onClick={() => setPage('eligibility')}>Check eligibility</Button>
    </section>
  </div>
}
