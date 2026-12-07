import { useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { Steps, Choices } from '../../Applications'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money } from '../../demo'
import { usePaymentCode } from '../../paymentCodes'
import { addDays, addYear, daysUntil, fmt, ineligible, isoDay, monthlyOf, operator, planById, plans, policyStatus, quote, relationships, takafulKey, takafulStart, tripPrices } from './data'
import { ClaimDetail, ClaimList, NewClaim, StatusChip } from './Claims'
import { downloadCertificate } from './certificate'
import { ModuleHero, Row, Rows } from '../native'
import { ModuleBanner } from '../banner'
import './Takaful.css'

/* SKEB Takaful: plans, buying, certificates and claims.
   Everything about price, wording and decisions would come from a licensed operator; here it is sample content. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const buyLabels = ['Your details', 'Your quote', 'Nominee', 'Review and pay']
const blankForm = {forWhom: 'myself', childName: '', age: '', student: false, tripIndex: 0, tripStart: '', destination: '', frequency: 'Yearly', nominee: '', relationship: '', agree: false, truth: false}
const renewSoon = 60

function Certificate({policy, children}) {
  const plan = planById(policy.planId)
  const qr = usePaymentCode('SKEB-TAKAFUL:' + policy.id)
  const status = policyStatus(policy)
  return <div className="module-panel tk-cert">
    <div className="tk-cert-top"><small>{operator.name}</small><StatusChip status={status === 'Active' ? 'Paid' : status === 'Cancelled' ? 'Declined' : 'More information needed'} label={status}/></div>
    <h3>{plan.name}</h3>
    <FlowDetails rows={[['Certificate', policy.id], ['Covered person', policy.insured || policy.holder], ['Cover', money(plan.cover)], ['Valid', fmt(policy.validFrom) + ' to ' + fmt(policy.validUntil)], ['Nominee', policy.nominee.name + ' (' + policy.nominee.relationship + ')']]}/>
    {qr?.image && <img className="tk-qr" src={qr.image} width="140" height="140" alt={'QR code for certificate ' + policy.id}/>}
    {children}
  </div>
}

export function Takaful({go, balance = 0, onSpend}) {
  const [page, setPage] = useState('home')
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
  const openClaims = store.claims.filter(claim => !['Paid', 'Declined'].includes(claim.status))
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

  if (page === 'claim-new') return <NewClaim policies={store.policies} policyId={policyId} submit={submitClaim} back={() => setPage(policyId ? 'policy' : 'home')} done={id => { setClaimId(id); setPage('claim') }}/>
  if (page === 'claims') return <ClaimList claims={store.claims} policies={store.policies} open={id => { setClaimId(id); setPage('claim') }} back={home}/>
  if (page === 'claim') {
    const claim = store.claims.find(item => item.id === claimId)
    return claim ? <ClaimDetail claim={claim} policies={store.policies} update={updateClaim} back={() => setPage('claims')}/> : home()
  }

  if (page === 'contact') return <FlowStep title="Contact the operator" back={home} backLabel="Back to SKEB Takaful">
    <div className="module-panel"><h3>{operator.name}</h3><p>Sample contact details for the prototype.</p></div>
    <FlowDetails rows={[['Phone', operator.phone], ['Email', operator.email], ['Hours', operator.hours]]}/>
  </FlowStep>

  if (page === 'plan') return <FlowStep title={plan.name} back={home} backLabel="Back">
    <div className="module-panel tk-plan-top"><span className="tile-icon"><Icon name="shield" size={22}/></span><span><strong>{money(plan.cover)} cover</strong><small>{plan.tag}</small></span></div>
    <p>{plan.blurb}</p>
    <section className="rw-section"><h2>What it covers</h2><ul className="tight">{plan.covers.map(item => <li key={item}>{item}</li>)}</ul></section>
    <FlowDetails rows={[['From', plan.trip ? money(tripPrices[0][1]) + ' a trip' : money(plan.annual) + ' a year'], ['Ages', plan.minAge + ' to ' + plan.maxAge], ['Provided by', operator.name]]}/>
    <p className="rw-note">Sample plan and price for the prototype. The final price depends on the age you enter.</p>
    <Button onClick={() => startBuy(plan)}>Get a quote</Button>
  </FlowStep>

  if (page === 'details' || (page === 'buy')) {
    const usesForm = step === 0 || step === 2
    return <FlowStep title={['Tell us about the cover', 'Your quote', 'Who should receive the benefit?', 'Check and pay'][step]} back={goBack} backLabel={step === 0 ? 'Back' : 'Back'}>
      <Steps index={step} labels={buyLabels}/>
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
        <FlowDetails rows={[['Plan', plan.name], ['Covered person', forChild ? form.childName.trim() + ' (child)' : 'Adam Zafran'], ['Cover', money(plan.cover)], [plan.trip ? 'Trip' : 'Period', plan.trip ? tripPrices[form.tripIndex][0] + ' from ' + fmt(form.tripStart) : '1 year from today'], [plan.trip ? 'Contribution' : 'Yearly contribution', money(annual)]]}/>
        {!plan.trip && <Choices label="How you pay" options={[['Yearly', 'Pay yearly, ' + money(annual), 'One payment for the whole year.'], ['Monthly', 'Pay monthly, ' + money(monthly), 'You pay the first month now.']]} value={form.frequency} onChange={value => edit('frequency', value)}/>}
        {!plan.trip && form.frequency === 'Monthly' && <p className="rw-note">In this prototype the later monthly contributions are not charged by themselves.</p>}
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
    </FlowStep>
  }

  if (page === 'done') return <FlowStep title="You are covered">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{planById(bought.planId).name}</h3><p>Your certificate is ready. Cover runs {fmt(bought.validFrom)} to {fmt(bought.validUntil)}.</p><strong className="rw-code">{bought.id}</strong></div>
    <Button onClick={() => { setPolicyId(bought.id); setPage('policy') }}>View certificate</Button>
    <Button kind="secondary" onClick={home}>Back to SKEB Takaful</Button>
  </FlowStep>

  if (page === 'policy' && policy) {
    const status = policyStatus(policy)
    const left = daysUntil(policy.validUntil)
    const trip = planById(policy.planId).trip
    const canRenew = !trip && !policy.cancelled && left <= renewSoon
    return <FlowStep title="Your certificate" back={() => setPage('home')} backLabel="Back to SKEB Takaful">
      <Certificate policy={policy}>
        {status === 'Active' && !trip && left <= renewSoon && <p className="rw-note">Renews in {left} {left === 1 ? 'day' : 'days'}.</p>}
        {status === 'Expired' && <p className="rw-note">This cover has ended. Renew to be covered again.</p>}
        {status === 'Cancelled' && <p className="rw-note">Cancelled on {fmt(policy.cancelledOn)}. Cover ended that day.</p>}
      </Certificate>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={() => downloadCertificate(policy).catch(() => setError('The certificate could not be saved. Try again.'))}>Save certificate as PDF</Button>
      {status === 'Active' && <Button kind="secondary" onClick={() => setPage('claim-new')}>Make a claim</Button>}
      {canRenew && <Button kind="secondary" onClick={() => { setError(''); setPage('renew') }}>Renew cover</Button>}
      {status === 'Active' && <button type="button" className="text-button tk-danger" onClick={() => setPage('cancel')}>Cancel this cover</button>}
    </FlowStep>
  }

  if (page === 'renew' && policy) {
    const amount = policy.annualContribution || policy.contribution
    const from = daysUntil(policy.validUntil) < 0 ? isoDay() : addDays(policy.validUntil, 1)
    return <FlowStep title="Renew your cover" back={() => setPage('policy')} backLabel="Back">
      <FlowDetails rows={[['Plan', planById(policy.planId).name], ['New period', fmt(from) + ' to ' + fmt(addYear(from))], ['Contribution', money(amount)], ['From', 'Current account']]}/>
      <p className="rw-note">Your current account balance is {money(balance)}.</p>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={renew}>Renew for {money(amount)}</Button>
    </FlowStep>
  }

  if (page === 'cancel' && policy) return <FlowStep title="Cancel this cover?" back={() => setPage('policy')} backLabel="Keep my cover">
    <div className="module-panel"><h3>{planById(policy.planId).name}</h3><p>Cover ends today. Any refund follows the operator’s terms, which the prototype does not calculate.</p></div>
    <Button onClick={cancel}>Cancel cover</Button>
  </FlowStep>

  return <div className="module-flow rw tk">
    <ModuleBanner slug="takaful" title="SKEB Takaful" go={go}/>
    <ModuleHero eyebrow="SKEB Takaful" label="Your protection" value={active.length + ' active ' + (active.length === 1 ? 'plan' : 'plans')} sub={(openClaims.length === 0 ? 'No open claims' : openClaims.length + ' open ' + (openClaims.length === 1 ? 'claim' : 'claims')) + ' · provided by ' + operator.name} actions={[
      {label: 'Make a claim', icon: 'shield', disabled: active.length === 0, onClick: () => { setPolicyId(''); setPage('claim-new') }},
      {label: 'My claims', icon: 'statement', badge: openClaims.length || '', badgeText: 'open', onClick: () => setPage('claims')},
      {label: 'Contact', icon: 'phone', onClick: () => setPage('contact')}]}/>

    <section className="rw-section"><h2>My protection</h2>
      {store.policies.length === 0
        ? <p className="rw-note">You have no cover yet. Choose a plan below to get a quote.</p>
        : <Rows label="My protection">{store.policies.map(item => {
            const status = policyStatus(item), left = daysUntil(item.validUntil), trip = planById(item.planId).trip
            return <Row key={item.id} icon="shield" title={planById(item.planId).name} sub={(item.insured || item.holder) + ' · ' + (status === 'Active' && !trip && left <= renewSoon ? 'renews in ' + left + ' days' : 'until ' + fmt(item.validUntil))} aside={<StatusChip status={status === 'Active' ? 'Paid' : status === 'Cancelled' ? 'Declined' : 'More information needed'} label={status}/>} onClick={() => { setPolicyId(item.id); setError(''); setPage('policy') }}/>
          })}</Rows>}
    </section>

    <section className="rw-section"><h2>Choose a plan</h2>
      <div className="tk-plans">{plans.map(item => <button type="button" className="tk-plan" key={item.id} onClick={() => { setPlan(item); setPage('plan') }}>
        <span className="tile-icon"><Icon name="shield" size={20}/></span>
        <strong>{item.name}</strong><small>{item.tag} · {money(item.cover)} cover</small>
        <b>{item.trip ? 'From ' + money(tripPrices[0][1]) + ' a trip' : 'From ' + money(item.annual) + ' a year'}</b>
      </button>)}</div>
    </section>

    <section className="rw-card tk-help">
      <strong>Need to speak to someone?</strong>
      <small>See how to reach the takaful operator about a plan or a claim.</small>
      <Button kind="secondary" onClick={() => setPage('contact')}>Contact the operator</Button>
    </section>
  </div>
}
