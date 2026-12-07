import { useRef, useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails } from '../../FeatureFlow'
import { Steps, Choices } from '../../Applications'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money } from '../../demo'
import { usePaymentCode } from '../../paymentCodes'
import { addDays, addYear, benefitIcons, claimStages, stageIndex, daysUntil, fmt, ineligible, isoDay, monthlyOf, operator, planById, plans, policyStatus, quote, relationships, takafulKey, takafulStart, tripPrices } from './data'
import { ClaimDetail, ClaimList, NewClaim, StatusChip } from './Claims'
import { downloadCertificate } from './certificate'
import { Row, Rows } from '../native'
import { ModuleBanner } from '../banner'
import { Lead, Meter, PlanCard, Screen } from './parts'
import './Takaful.css'

/* SKEB Takaful: plans, buying, certificates and claims.
   Everything about price, wording and decisions would come from a licensed operator; here it is sample content. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const buyLabels = ['Your details', 'Your quote', 'Nominee', 'Review and pay']
const blankForm = {forWhom: 'myself', childName: '', age: '', student: false, tripIndex: 0, tripStart: '', destination: '', frequency: 'Yearly', nominee: '', relationship: '', agree: false, truth: false}
const renewSoon = 60

function Certificate({policy}) {
  const plan = planById(policy.planId)
  const qr = usePaymentCode('SKEB-TAKAFUL:' + policy.id)
  const status = policyStatus(policy)
  return <>
    <div className="balance-card tk-policy-card" role="group" aria-label={'Takaful certificate ' + policy.id}>
      <div className="tk-policy-top"><strong>{plan.name}</strong><StatusChip status={status === 'Active' ? 'Paid' : status === 'Cancelled' ? 'Declined' : 'More information needed'} label={status}/></div>
      <p className="account-number">{policy.id}</p>
      <small>Cover</small>
      <span className="balance-number">{money(plan.cover)}</span>
      <p>{policy.insured || policy.holder} · valid {fmt(policy.validFrom)} to {fmt(policy.validUntil)}</p>
    </div>
    <Rows label="Certificate details">
      <Row icon="card" title="Certificate number" sub={policy.id}/>
      <Row icon="face" title="Covered person" sub={policy.insured || policy.holder}/>
      <Row icon="history" title="Valid" sub={fmt(policy.validFrom) + ' to ' + fmt(policy.validUntil)}/>
      <Row icon="face" title="Nominee" sub={policy.nominee.name + ' (' + policy.nominee.relationship + ')'}/>
      <Row icon="shield" title="Provided by" sub={operator.name}/>
    </Rows>
    {qr?.image && <div className="module-panel tk-qr-panel"><img className="tk-qr" src={qr.image} width="140" height="140" alt={'QR code for certificate ' + policy.id}/><small>Show this code to confirm your cover</small></div>}
  </>
}

export function Takaful({go, balance = 0, onSpend}) {
  const [page, setPage] = useState('home')
  const rail = useRef(null)
  const [slide, setSlide] = useState(0)
  const [plan, setPlan] = useState(null)
  const [form, setForm] = useState(blankForm)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [policyId, setPolicyId] = useState('')
  const [claimId, setClaimId] = useState('')
  const [bought, setBought] = useState(null)
  const [store, setStore] = useState(() => ({...takafulStart, ...readDemo(takafulKey, takafulStart)}))
  const save = next => { localStorage.setItem(takafulKey, JSON.stringify(next)); setStore(next) }
  const edit = (field, value) => { setForm(previous => ({...previous, [field]: value})); setError('') }
  const policy = store.policies.find(item => item.id === policyId)
  const forChild = form.forWhom === 'child'
  const age = Number(form.age)
  const annual = plan ? quote(plan, age, form.tripIndex) : 0
  const monthly = monthlyOf(annual)
  const payNow = plan && !plan.trip && form.frequency === 'Monthly' ? monthly : annual
  const active = store.policies.filter(item => policyStatus(item) === 'Active')
  const home = () => { setPage('home'); setPlan(null); setStep(0); setError('') }

  function startBuy(next) { setPlan(next); setForm(blankForm); setStep(0); setError(''); setPage('details') }

  function check() {
    if (step === 0) {
      const reason = ineligible(plan, {age, student: form.student, forChild})
      if (forChild && form.childName.trim().length < 2) return 'Enter the child’s name.'
      if (reason) return reason
      if (plan.trip) {
        if (!form.tripStart) return 'Choose the day the trip starts.'
        if (form.tripStart < isoDay()) return 'The trip cannot start in the past.'
        if (form.destination.trim().length < 2) return 'Enter where you are travelling.'
      }
    }
    if (step === 2) {
      if (form.nominee.trim().length < 2) return 'Enter the nominee’s name.'
      if (!form.relationship) return 'Choose the nominee’s relationship to you.'
    }
    if (step === 3) {
      if (!(form.agree && form.truth)) return 'Tick both boxes to continue.'
      { const check = canPay({amount: payNow, balance}); if (!check.ok) return check.reason }
    }
    return ''
  }

  function next(event) {
    event?.preventDefault()
    const problem = check()
    if (problem) { setError(problem); return }
    if (step < buyLabels.length - 1) { setStep(step + 1); return }
    const id = 'TKF-' + new Date().getFullYear() + '-' + crypto.randomUUID().slice(0, 4).toUpperCase()
    const today = isoDay()
    const validFrom = plan.trip ? form.tripStart : today
    const validUntil = plan.trip ? addDays(form.tripStart, tripPrices[form.tripIndex][2] - 1) : addYear(today)
    const entry = {id, planId: plan.id, holder: 'Adam Zafran', insured: forChild ? form.childName.trim() + ' (child)' : '', forWhom: forChild ? 'My child' : 'Myself', age,
      validFrom, validUntil, frequency: plan.trip ? 'Single trip' : form.frequency, contribution: payNow, annualContribution: annual,
      nominee: {name: form.nominee.trim(), relationship: form.relationship}, destination: plan.trip ? form.destination.trim() : '', cancelled: false, bought: today}
    onSpend({id: crypto.randomUUID(), name: operator.name, category: 'Takaful', amount: payNow, plan: plan.name, certificate: id})
    save({...store, policies: [entry, ...store.policies]})
    if (alertsOn()) addDemoAlert('Updates', 'Takaful cover confirmed', plan.name + ' · ' + id)
    setBought(entry)
    setPage('done')
  }
  const goBack = step === 0 ? () => setPage('plan') : () => { setError(''); setStep(step - 1) }

  function renew() {
    const current = policy
    const from = daysUntil(current.validUntil) < 0 ? isoDay() : addDays(current.validUntil, 1)
    const amount = current.annualContribution || current.contribution
    { const check = canPay({amount, balance}); if (!check.ok) { setError(check.reason); return } }
    onSpend({id: crypto.randomUUID(), name: operator.name, category: 'Takaful', amount, plan: planById(current.planId).name, certificate: current.id})
    save({...store, policies: store.policies.map(item => item.id === current.id ? {...item, validFrom: daysUntil(item.validUntil) < 0 ? from : item.validFrom, validUntil: addYear(from), contribution: amount} : item)})
    if (alertsOn()) addDemoAlert('Updates', 'Takaful cover renewed', current.id)
    setError('')
    setPage('policy')
  }
  function cancel() {
    save({...store, policies: store.policies.map(item => item.id === policy.id ? {...item, cancelled: true, cancelledOn: isoDay()} : item)})
    if (alertsOn()) addDemoAlert('Updates', 'Takaful cover cancelled', policy.id)
    setPage('policy')
  }
  const submitClaim = claim => {
    save({...store, claims: [claim, ...store.claims]})
    if (alertsOn()) addDemoAlert('Updates', 'Takaful claim submitted', claim.id)
  }
  const updateClaim = (id, patch) => save({...store, claims: store.claims.map(claim => claim.id === id ? {...claim, ...patch} : claim)})

  const planPrice = item => item.trip ? 'From ' + money(tripPrices[0][1]) + ' a trip' : 'From ' + money(item.annual) + ' a year'
  const help = {label: 'Contact the operator', icon: 'phone', onClick: () => setPage('contact')}
  const callHref = 'tel:' + operator.phone.replace(/[^\d+]/g, '')
  const startClaim = () => { setPolicyId(''); setPage('claim-new') }

  if (page === 'claim-new') return <NewClaim go={go} policies={store.policies} policyId={policyId} submit={submitClaim} back={() => setPage(policyId ? 'policy' : 'home')} done={id => { setClaimId(id); setPage('claim') }}/>
  if (page === 'claims') return <ClaimList go={go} claims={store.claims} policies={store.policies} open={id => { setClaimId(id); setPage('claim') }} back={home} canClaim={active.length > 0} newClaim={startClaim}/>
  if (page === 'claim') {
    const claim = store.claims.find(item => item.id === claimId)
    return claim ? <ClaimDetail go={go} claim={claim} policies={store.policies} update={updateClaim} back={() => setPage('claims')}/> : home()
  }

  if (page === 'contact') return <Screen title="Contact" back={home} go={go}>
    <Lead center label={operator.name} title="Talk to the operator" sub={operator.hours}>
      <div className="tk-call">
        <a className="button primary" href={'tel:' + operator.phone.replace(/[^\d+]/g, '')}>Call</a>
        <a className="button secondary" href={'mailto:' + operator.email}>Email</a>
      </div>
    </Lead>
    <FlowDetails rows={[['Phone', operator.phone], ['Email', operator.email], ['Hours', operator.hours]]}/>
    {active[0] && <p className="rw-note">Have your certificate number ready: {active[0].id}</p>}
    <p className="rw-note">Sample contact details for the prototype.</p>
  </Screen>

  if (page === 'plan') return <Screen title={plan.name} back={home} go={go}>
    <Lead center label="Cover up to" title={money(plan.cover)} sub={planPrice(plan) + ' · ages ' + plan.minAge + ' to ' + plan.maxAge}/>
    <p className="tk-blurb">{plan.blurb}</p>
    <section className="rw-section"><h2>What you get</h2>
      <Rows label="What the plan covers">{plan.covers.map((item, index) => <Row key={item} icon={benefitIcons[index % benefitIcons.length]} title={item}/>)}</Rows>
    </section>
    <FlowDetails rows={[['Provided by', operator.name]]}/>
    <p className="rw-note">Sample plan and price for the prototype. The final price depends on the age you enter.</p>
    <Button onClick={() => startBuy(plan)}>Get a quote</Button>
  </Screen>

  if (page === 'details' || (page === 'buy')) {
    const usesForm = step === 0 || step === 2
    const monthlyChosen = !plan.trip && form.frequency === 'Monthly'
    return <Screen title={buyLabels[step]} back={goBack} go={go}>
      {step === 1
        ? <Lead center label="Your contribution" title={money(payNow)} sub={plan.trip ? 'for the trip · ' + money(plan.cover) + ' cover' : (monthlyChosen ? 'a month · first payment now' : 'a year') + ' · ' + money(plan.cover) + ' cover'}>
            {!plan.trip && <div className="tk-toggle" role="radiogroup" aria-label="How you pay">{[['Yearly', 'Yearly'], ['Monthly', 'Monthly ' + money(monthly)]].map(([value, text]) => <button type="button" role="radio" aria-checked={form.frequency === value} key={value} onClick={() => edit('frequency', value)}>{text}</button>)}</div>}
          </Lead>
        : <Lead title={['Tell us about the cover', '', 'Who should receive the benefit?', 'Check and pay'][step]}><Steps index={step} labels={buyLabels}/></Lead>}
      {step === 1 && <Steps index={step} labels={buyLabels}/>}
      {step === 0 && <form id="tk-buy-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
        <p className="rw-note">{plan.name}</p>
        <Choices label="Who is it for" options={[['myself', 'Myself', 'You are the covered person.'], ['child', 'My child', 'You are the policyholder. The child is covered.']]} value={form.forWhom} onChange={value => edit('forWhom', value)}/>
        {forChild && <label>Child’s name<input autoComplete="off" maxLength={60} value={form.childName} onChange={event => edit('childName', event.target.value)}/></label>}
        <label>{forChild ? 'Child’s age' : 'Your age'} (years)<input inputMode="numeric" autoComplete="off" maxLength={3} value={form.age} onChange={event => edit('age', event.target.value.replace(/\D/g, ''))}/></label>
        {plan.studentOnly && <label className="check"><input type="checkbox" checked={form.student} onChange={event => edit('student', event.target.checked)}/> {forChild ? 'The child is' : 'I am'} currently a student</label>}
        {plan.trip && <>
          <Dropdown label="Trip length" value={tripPrices[form.tripIndex][0]} options={tripPrices.map(item => item[0])} onChange={value => edit('tripIndex', Math.max(0, tripPrices.findIndex(item => item[0] === value)))}/>
          <label>Trip starts<input type="date" min={isoDay()} value={form.tripStart} onChange={event => edit('tripStart', event.target.value)}/></label>
          <label>Destination<input autoComplete="off" maxLength={60} value={form.destination} onChange={event => edit('destination', event.target.value)}/></label>
        </>}
      </form>}
      {step === 1 && <>
        <section className="rw-section"><h2>Included</h2>
          <Rows label="Included in this quote">
            <Row icon="shield" title={plan.name} sub={'For ' + (forChild ? form.childName.trim() + ' (child)' : 'Adam Zafran')}/>
            <Row icon="check" title={money(plan.cover) + ' cover'} sub={plan.trip ? tripPrices[form.tripIndex][0] + ' from ' + fmt(form.tripStart) : '1 year from today'}/>
            {plan.covers.slice(1, 3).map((item, index) => <Row key={item} icon={benefitIcons[(index + 1) % benefitIcons.length]} title={item}/>)}
          </Rows>
        </section>
        {monthlyChosen && <p className="rw-note">In this prototype the later monthly contributions are not charged by themselves.</p>}
      </>}
      {step === 2 && <form id="tk-buy-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
        <label>Nominee’s full name<input autoComplete="off" maxLength={60} value={form.nominee} onChange={event => edit('nominee', event.target.value)}/></label>
        <Dropdown label="Relationship to you" value={form.relationship} options={relationships} onChange={value => edit('relationship', value)}/>
        <small>The nominee receives the benefit if it is ever paid.</small>
      </form>}
      {step === 3 && <>
        <FlowDetails rows={[['Plan', plan.name], ['Covered person', forChild ? form.childName.trim() + ' (child)' : 'Adam Zafran'], ['Cover', money(plan.cover)], ['Nominee', form.nominee.trim() + ' (' + form.relationship + ')'], ['Pay now', money(payNow)], ['From', 'Current account'], ['Provided by', operator.name]]}/>
        <p className="rw-note">Your current account balance is {money(balance)}.</p>
        <label className="check"><input type="checkbox" checked={form.agree} onChange={event => edit('agree', event.target.checked)}/> I accept the takaful terms and the contribution</label>
        <label className="check"><input type="checkbox" checked={form.truth} onChange={event => edit('truth', event.target.checked)}/> The details I gave are true</label>
      </>}
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button type={usesForm ? 'submit' : 'button'} form={usesForm ? 'tk-buy-form' : undefined} onClick={usesForm ? undefined : next}>{step === 3 ? 'Pay ' + money(payNow) : step === 1 ? 'Accept this quote' : 'Continue'}</Button>
    </Screen>
  }

  if (page === 'done') return <Screen title="You are covered" back={home} go={go}>
    <Lead center tone="ok" label="Cover confirmed" title={planById(bought.planId).name} sub={'Cover runs ' + fmt(bought.validFrom) + ' to ' + fmt(bought.validUntil)}>
      <span className="tk-done-mark"><Icon name="check" size={26}/></span>
      <strong className="rw-code">{bought.id}</strong>
    </Lead>
    <p className="rw-note">Your certificate is ready.</p>
    <Button onClick={() => { setPolicyId(bought.id); setPage('policy') }}>View certificate</Button>
    <Button kind="secondary" onClick={home}>Back to SKEB Takaful</Button>
  </Screen>

  if (page === 'policy' && policy) {
    const status = policyStatus(policy)
    const left = daysUntil(policy.validUntil)
    const trip = planById(policy.planId).trip
    const canRenew = !trip && !policy.cancelled && left <= renewSoon
    const headline = status === 'Active' ? left + (left === 1 ? ' day left' : ' days left') : status === 'Starts soon' ? 'Starts ' + fmt(policy.validFrom) : status === 'Cancelled' ? 'Cover cancelled' : 'Cover ended'
    return <Screen title="Your certificate" back={home} go={go} action={help}>
      <Lead label={planById(policy.planId).name} title={headline} sub={'Valid until ' + fmt(policy.validUntil)} tone={status === 'Active' ? 'ok' : 'off'}>
        <StatusChip status={status === 'Active' ? 'Paid' : status === 'Cancelled' ? 'Declined' : 'More information needed'} label={status}/>
        {status === 'Active' && !trip && <Meter value={left / 365 * 100} label="Time left on this cover"/>}
        {status === 'Active' && !trip && left <= renewSoon && <small>Renews in {left} {left === 1 ? 'day' : 'days'}.</small>}
        {status === 'Expired' && <small>This cover has ended. Renew to be covered again.</small>}
        {status === 'Cancelled' && <small>Cancelled on {fmt(policy.cancelledOn)}. Cover ended that day.</small>}
      </Lead>
      {canRenew && <div className="tk-renew"><Icon name="history" size={18}/><strong>{status === 'Expired' ? 'This cover has ended' : 'Renews in ' + left + (left === 1 ? ' day' : ' days')}</strong><button type="button" onClick={() => { setError(''); setPage('renew') }}>Renew</button></div>}
      <Certificate policy={policy}/>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <section className="rw-section tk-manage" data-danger-last={status === 'Active' ? '' : undefined}><h2>Manage this cover</h2>
        <Rows label="Manage this cover">
          {status === 'Active' && <Row icon="shield" title="Make a claim" sub="On this policy" aside={<Icon name="chevron" size={18}/>} onClick={() => setPage('claim-new')}/>}
          <Row icon="receipt" title="Save certificate as PDF" aside={<Icon name="chevron" size={18}/>} onClick={() => downloadCertificate(policy).catch(() => setError('The certificate could not be saved. Try again.'))}/>
          {status === 'Active' && <Row icon="trash" title="Cancel this cover" aside={<Icon name="chevron" size={18}/>} onClick={() => setPage('cancel')}/>}
        </Rows>
      </section>
    </Screen>
  }

  if (page === 'renew' && policy) {
    const amount = policy.annualContribution || policy.contribution
    const from = daysUntil(policy.validUntil) < 0 ? isoDay() : addDays(policy.validUntil, 1)
    return <Screen title="Renew cover" back={() => setPage('policy')} go={go}>
      <Lead center label={planById(policy.planId).name} title={money(amount)} sub={'New period ' + fmt(from) + ' to ' + fmt(addYear(from))}/>
      <FlowDetails rows={[['Plan', planById(policy.planId).name], ['Contribution', money(amount)], ['From', 'Current account']]}/>
      <p className="rw-note">Your current account balance is {money(balance)}.</p>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={renew}>Renew for {money(amount)}</Button>
    </Screen>
  }

  if (page === 'cancel' && policy) return <Screen title="Cancel cover" back={() => setPage('policy')} go={go}>
    <Lead tone="warn" label={planById(policy.planId).name} title="Cancel this cover?" sub="Cover ends today. Any refund follows the operator’s terms, which the prototype does not calculate."/>
    <Button onClick={cancel}>Cancel cover</Button>
    <Button kind="secondary" onClick={() => setPage('policy')}>Keep my cover</Button>
  </Screen>

  const totalCover = active.reduce((sum, item) => sum + planById(item.planId).cover, 0)
  const ordered = [...store.policies].sort((a, b) => (policyStatus(b) === 'Active') - (policyStatus(a) === 'Active') || (a.validUntil < b.validUntil ? -1 : 1))
  const onRail = () => { const box = rail.current, card = box?.firstElementChild; if (card) setSlide(Math.max(0, Math.min(ordered.length - 1, Math.round(box.scrollLeft / (card.offsetWidth + 10))))) }
  const cardLine = (item, status, left, trip) => status === 'Active' ? left + (left === 1 ? ' day left' : ' days left') + ' · ' + (trip ? 'trip ends ' : 'renews ') + fmt(item.validUntil) : status === 'Starts soon' ? 'Starts ' + fmt(item.validFrom) : status === 'Cancelled' ? 'Cancelled ' + fmt(item.cancelledOn) : 'Ended ' + fmt(item.validUntil)
  const asked = store.claims.find(claim => claim.status === 'More information needed')
  const latest = [...store.claims].sort((a, b) => a.submitted < b.submitted ? 1 : -1)[0]
  return <div className="module-flow rw tk">
    <ModuleBanner slug="takaful" title="SKEB Takaful" go={go} action={help}/>
    {ordered.length === 0
      ? <Lead label="Your protection" title="Not covered yet" sub="Choose a plan below to get a quote."/>
      : <section className="tk-rail-wrap" aria-label="My policies">
          <div className="tk-rail" ref={rail} onScroll={onRail}>{ordered.map(item => {
            const plan = planById(item.planId), status = policyStatus(item), left = daysUntil(item.validUntil), trip = plan.trip
            return <button type="button" key={item.id} className="balance-card tk-pcard" data-status={status} onClick={() => { setPolicyId(item.id); setError(''); setPage('policy') }}>
              <span className="tk-policy-top"><strong>{plan.name}</strong><StatusChip status={status === 'Active' ? 'Paid' : status === 'Cancelled' ? 'Declined' : 'More information needed'} label={status}/></span>
              <span className="tk-pcard-id">{item.id}</span>
              <small>Cover</small>
              <span className="balance-number">{money(plan.cover)}</span>
              <span className="tk-pcard-who">{item.insured || item.holder}</span>
              {status === 'Active' && !trip && <Meter value={left / 365 * 100} label={'Time left on ' + plan.name}/>}
              <small>{cardLine(item, status, left, trip)}</small>
            </button>
          })}</div>
          {ordered.length > 1 && <div className="tk-dots" role="img" aria-label={'Policy ' + (slide + 1) + ' of ' + ordered.length}>{ordered.map((item, index) => <i key={item.id} data-on={index === slide ? '' : undefined}/>)}</div>}
          {active.length > 1 && <small className="tk-total">Total cover {money(totalCover)} across {active.length} plans</small>}
        </section>}

    {asked && <button type="button" className="tk-alert" onClick={() => { setClaimId(asked.id); setPage('claim') }}>
      <Icon name="history" size={20}/><span><strong>1 claim needs a document</strong><small>{asked.kind} · {asked.request}</small></span><Icon name="chevron" size={18}/>
    </button>}

    {active.length > 0 && <button type="button" className="tk-claimrow" onClick={startClaim}>
      <span className="tile-icon"><Icon name="shield" size={20}/></span><span><strong>Make a claim</strong><small>Had an accident or a hospital stay?</small></span><Icon name="chevron" size={18}/>
    </button>}

    {latest && <section className="rw-section"><div className="tk-sechead"><h2>Claims</h2><button type="button" className="text-button" onClick={() => setPage('claims')}>See all</button></div>
      <button type="button" className="tk-claimcard" onClick={() => { setClaimId(latest.id); setPage('claim') }}>
        <span className="tk-claimcard-top"><span><strong>{latest.kind}</strong><small>{money(latest.claimed)} · submitted {fmt(latest.submitted)}</small></span><StatusChip status={latest.status} label={latest.status === 'More information needed' ? 'Needs document' : latest.status}/></span>
        <span className="tk-mini" role="img" aria-label={'Progress: ' + claimStages[Math.min(stageIndex(latest.status), 3)] + ', step ' + (stageIndex(latest.status) + 1) + ' of 4'}>{claimStages.map((stage, index) => <span key={stage} data-state={index < stageIndex(latest.status) ? 'done' : index === stageIndex(latest.status) ? 'now' : 'next'}><i/><em>{stage}</em></span>)}</span>
      </button>
    </section>}

    <section className="rw-section"><h2>Find the right cover</h2>
      <div className="tk-plans">{plans.map(item => <PlanCard key={item.id} plan={item} price={planPrice(item)} onClick={() => { setPlan(item); setPage('plan') }}/>)}</div>
    </section>

    <section className="rw-section"><h2>Need help?</h2>
      <div className="tk-call"><a className="button secondary" href={callHref}>Call</a><a className="button secondary" href={'mailto:' + operator.email}>Email</a></div>
    </section>

  </div>
}
