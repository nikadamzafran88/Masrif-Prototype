import { useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money, parseAmount } from '../../demo'
import { causesFor, featuredCampaign, giftTypes, givingSummary, islamicKey, islamicStart, nextRun, presets, raisedOf } from './data'
import { Eligibility } from './Eligibility'
import { downloadGivingStatement } from './statement'
import { ModuleHero, Row, Rows } from '../native'
import { ModuleBanner } from '../banner'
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
    { const check = canPay({amount, balance}); if (!check.ok) { setError(check.reason); return } }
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
      : <Rows label="Gifts">{summary.items.map(item => <Row key={item.id} icon="gift" direction="out" title={item.to} sub={item.date + ' · ' + item.type + (item.detail ? ' · ' + item.detail : '')} amount={money(item.amount)} onClick={() => go('/receipts/' + item.id)}/>)}</Rows>}
    <Button onClick={() => downloadGivingStatement(summary, year).catch(() => setError('The statement could not be saved. Try again.'))}>Save as PDF</Button>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
  </FlowStep>

  if (page === 'pick') return <FlowStep title={type.label} back={home} backLabel="Back">
    <p className="rw-note">{type.blurb} The organisations shown are samples for this prototype.</p>
    <Rows label="Choose where to give">{causesFor(type.id).map(item => <Row key={item.id} icon={type.icon} title={item.name} sub={<>{item.org}<br/>{item.note}<Progress cause={item} store={store}/></>} amount={item.price ? money(item.price) : ''} onClick={() => pickCause(item)}/>)}</Rows>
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
    <ModuleBanner slug="islamic" title="SKEB Islamic" go={go}/>
    <ModuleHero eyebrow="SKEB Islamic" label={'Given in ' + year} value={money(summary.total)} note="Giving summary" sub={summary.count + (summary.count === 1 ? ' gift' : ' gifts') + ' · Zakat ' + money(summary.zakat) + ' · Other giving ' + money(summary.total - summary.zakat)} actions={[
      {label: 'Zakat', icon: 'calculator', onClick: () => go('/modules/zakat')},
      {label: 'Statement', icon: 'statement', onClick: () => setPage('statement')},
      {label: 'Eligibility', icon: 'help', onClick: () => setPage('eligibility')}]}/>

    <section className="rw-section"><h2>Ways to give</h2>
      <Rows label="Ways to give">{giftTypes.map(item => <Row key={item.id} icon={item.icon} title={item.label} sub={item.blurb} onClick={() => openType(item)}/>)}</Rows>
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
        : <Rows label="Recurring gifts">{store.recurring.map(plan => <Row key={plan.id} icon="history" direction="out" title={money(plan.amount) + ' ' + plan.cadence.toLowerCase()} sub={plan.type + ' · ' + plan.cause + (plan.status === 'Active' ? ' · next ' + plan.next : ' · paused')} aside={<span className="isl-plan-actions">
              <button type="button" className="text-button" onClick={() => togglePlan(plan.id)}>{plan.status === 'Active' ? 'Pause' : 'Resume'}</button>
              <button type="button" className="text-button" onClick={() => removePlan(plan.id)} aria-label={'Remove ' + plan.cause}>Remove</button>
            </span>}/>)}</Rows>}
      {store.recurring.length > 0 && <p className="rw-note">In this prototype a saved plan does not charge your account on its own.</p>}
    </section>

    <section className="rw-card isl-help">
      <strong>Need help with zakat?</strong>
      <small>Check if you may be eligible for zakat assistance, and ask the authority to contact you.</small>
      <Button kind="secondary" onClick={() => setPage('eligibility')}>Check eligibility</Button>
    </section>
  </div>
}
