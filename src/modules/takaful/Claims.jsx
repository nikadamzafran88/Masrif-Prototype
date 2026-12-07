import { useState } from 'react'
import { Button, Icon } from '../../ui'
import { DemoDocument, FlowDetails } from '../../FeatureFlow'
import { Steps, Choices } from '../../Applications'
import { money, parseAmount } from '../../demo'
import { Row, Rows } from '../native'
import { claimStages, fmt, isoDay, operator, planById, policyStatus, stageIndex } from './data'
import { Lead, Screen } from './parts'

/* Claims: start a claim, attach documents, track it, and answer a request for more information.
   List, progress and card styles (rw-*) come from Rewards.css, which loads with the app. */

const claimLabels = ['Policy', 'What happened', 'Documents', 'Review']
const statusTone = status => status === 'Paid' || status === 'Approved' ? 'ok' : status === 'Declined' ? 'bad' : status === 'More information needed' ? 'ask' : 'open'
const kindIcon = {'Accident injury': 'shield', 'Hospital stay': 'statement', 'Disability': 'face', 'Parent passed away': 'face', 'Parent totally disabled': 'face', 'Medical emergency abroad': 'rocket', 'Trip cancellation': 'ticket', 'Lost baggage': 'bag'}

export function StatusChip({status, label}) { return <span className="tk-chip" data-tone={statusTone(status)}>{label || status}</span> }

export function ClaimList({claims, policies, open, back, go, canClaim, newClaim}) {
  const planOf = claim => planById(policies.find(policy => policy.id === claim.policyId)?.planId)?.name || 'Policy'
  const asked = claims.find(claim => claim.status === 'More information needed')
  const waiting = claims.filter(claim => !['Paid', 'Declined'].includes(claim.status)).length
  const ordered = [...claims].sort((a, b) => (b.status === 'More information needed') - (a.status === 'More information needed'))
  return <Screen title="My claims" back={back} go={go}>
    {asked
      ? <Lead tone="ask" label="Needs your attention" title={asked.kind} sub={asked.request}><Button onClick={() => open(asked.id)}>Open claim</Button></Lead>
      : <Lead label="Your claims" title={claims.length === 0 ? 'No claims yet' : claims.length + (claims.length === 1 ? ' claim' : ' claims')} sub={claims.length === 0 ? 'If something happens, open a policy and choose Make a claim.' : waiting ? waiting + ' still being reviewed' : 'All claims are settled'}/>}
    {claims.length > 0 && <Rows label="Claims">{ordered.map(claim => <Row key={claim.id} icon={kindIcon[claim.kind] || 'statement'} title={claim.kind} sub={(claim.status === 'More information needed' ? 'Waiting for you · ' : '') + planOf(claim) + ' · ' + money(claim.claimed)} aside={<StatusChip status={claim.status}/>} onClick={() => open(claim.id)}/>)}</Rows>}
    {canClaim && <Button kind="secondary" onClick={newClaim}>Make a new claim</Button>}
  </Screen>
}

export function ClaimDetail({claim, policies, update, back, go}) {
  const [uploading, setUploading] = useState(false)
  const policy = policies.find(item => item.id === claim.policyId)
  const plan = planById(policy?.planId)
  const reached = stageIndex(claim.status)
  const asked = claim.status === 'More information needed'

  if (uploading) return <DemoDocument label="Requested document" onCancel={() => setUploading(false)} onComplete={name => {
    update(claim.id, {documents: [...claim.documents, name], status: 'In review', request: '', note: 'Thank you. The operator is reviewing your new document.'})
    setUploading(false)
  }}/>

  return <Screen title={claim.kind} back={back} go={go}>
    {asked
      ? <Lead tone="ask" label="One thing needed from you" title={money(claim.claimed) + ' claimed'} sub={claim.request}><Button onClick={() => setUploading(true)}>Upload requested document</Button></Lead>
      : <Lead label={plan?.name + ' · ' + claim.id} title={claim.paid ? money(claim.paid) + ' paid' : money(claim.claimed) + ' claimed'} sub={'Submitted ' + fmt(claim.submitted)}><StatusChip status={claim.status}/></Lead>}
    <section className="rw-section"><h2>Progress</h2>
      <ol className="tk-timeline" aria-label="Claim progress">{claimStages.map((stage, index) => <li key={stage} data-state={index < reached ? 'done' : index === reached ? 'now' : 'next'}>
        <span>{index < reached ? '✓' : index + 1}</span>
        <strong>{stage === 'Decision' && claim.status === 'Declined' ? 'Declined' : stage}</strong>
        {index === reached && asked && <small>Waiting for your document</small>}
      </li>)}</ol>
    </section>
    {claim.note && !asked && <p className="rw-note">{claim.note}</p>}
    <FlowDetails rows={[['Incident date', fmt(claim.date)], ['Place', claim.place], ['Amount claimed', money(claim.claimed)], ...(claim.paid ? [['Paid', money(claim.paid)]] : []), ['Documents', String(claim.documents.length)]]}/>
    <section className="rw-section"><h2>What you told us</h2><p>{claim.description}</p></section>
    <section className="rw-section"><h2>Documents</h2><Rows label="Documents">{claim.documents.map(name => <Row key={name} icon="receipt" title={name} chip="Attached" tone="ok"/>)}</Rows></section>
  </Screen>
}

export function NewClaim({policies, policyId, submit, back, done, go}) {
  const usable = policies.filter(policy => policyStatus(policy) === 'Active')
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({policyId: policyId || (usable.length === 1 ? usable[0].id : ''), kind: '', date: '', place: '', description: '', claimed: '', documents: {}})
  const [uploading, setUploading] = useState('')
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const policy = usable.find(item => item.id === form.policyId)
  const plan = planById(policy?.planId)
  const edit = (field, value) => { setForm(previous => ({...previous, [field]: value})); setError('') }
  const claimed = parseAmount(form.claimed.trim())
  const docs = plan?.docs || []

  function check() {
    if (step === 0 && !policy) return 'Choose the policy you are claiming on.'
    if (step === 1) {
      if (!form.kind) return 'Choose what happened.'
      if (!form.date) return 'Enter the date it happened.'
      if (form.date > isoDay()) return 'The date cannot be in the future.'
      if (form.date < policy.validFrom || form.date > policy.validUntil) return 'The date must fall inside the policy period, ' + fmt(policy.validFrom) + ' to ' + fmt(policy.validUntil) + '.'
      if (form.place.trim().length < 2) return 'Enter where it happened.'
      if (form.description.trim().length < 10) return 'Describe what happened in a few words (at least 10 characters).'
      if (claimed <= 0) return 'Enter the amount you are claiming.'
      if (claimed > plan.cover) return 'The amount is more than the cover of ' + money(plan.cover) + '.'
    }
    if (step === 2 && docs.some(name => !form.documents[name])) return 'Attach every document to continue.'
    return ''
  }

  function next(event) {
    event?.preventDefault()
    const problem = check()
    if (problem) { setError(problem); return }
    if (step < claimLabels.length - 1) { setStep(step + 1); return }
    const claim = {id: 'CLM-' + crypto.randomUUID().slice(0, 8).toUpperCase(), policyId: policy.id, kind: form.kind, date: form.date, place: form.place.trim(), description: form.description.trim(),
      claimed, status: 'Submitted', paid: 0, note: 'The operator usually replies within 5 to 7 working days.', submitted: isoDay(), documents: docs.map(name => form.documents[name]), request: ''}
    submit(claim)
    setCreated(claim)
  }
  const goBack = step === 0 ? back : () => { setError(''); setStep(step - 1) }
  const daysAgo = count => { const day = new Date(); day.setDate(day.getDate() - count); return isoDay(day) }

  if (uploading) return <DemoDocument label={uploading} onCancel={() => setUploading('')} onComplete={name => { edit('documents', {...form.documents, [uploading]: name}); setUploading('') }}/>

  if (created) return <Screen title="Claim submitted" back={() => done(created.id)} go={go}>
    <Lead center tone="ok" label="We have your claim" title={created.kind} sub="The operator will review it and tell you the result in the app.">
      <span className="tk-done-mark"><Icon name="check" size={26}/></span>
      <strong className="rw-code">{created.id}</strong>
    </Lead>
    <FlowDetails rows={[['Policy', plan.name], ['Incident', created.kind], ['Amount claimed', money(created.claimed)], ['Status', 'Submitted'], ['Reply expected', 'Within 5 to 7 working days']]}/>
    <Button onClick={() => done(created.id)}>Track this claim</Button>
  </Screen>

  if (usable.length === 0) return <Screen title="Make a claim" back={back} go={go}>
    <Lead label="Make a claim" title="No active policy" sub="Cover must be active on the day it happened."/>
  </Screen>

  const usesForm = step === 1
  const intro = ['Choose the cover you are claiming on.', 'Take your time. You can go back at any step.', 'Attach each document. Sample files are used in this prototype.', 'Check everything, then send it to the operator.'][step]
  return <Screen title="Make a claim" back={goBack} go={go}>
    <Lead title={['Which policy?', 'What happened', 'Attach documents', 'Check your claim'][step]} sub={intro}>
      <Steps index={step} labels={claimLabels}/>
      <small>Need help now? <a href={'tel:' + operator.phone.replace(/[^\d+]/g, '')}>Call the operator</a></small>
    </Lead>
    {step === 0 && <Choices label="Policy" options={usable.map(item => [item.id, planById(item.planId).name, (item.insured || item.holder) + ' · valid until ' + fmt(item.validUntil)])} value={form.policyId} onChange={value => edit('policyId', value)}/>}
    {step === 1 && <form id="tk-claim-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
      <Choices label="Type of claim" options={plan.claims.map(kind => [kind, kind, ''])} value={form.kind} onChange={value => edit('kind', value)}/>
      <label>Date it happened<input type="date" max={isoDay()} value={form.date} onChange={event => edit('date', event.target.value)}/></label>
      <div className="tk-quick" role="group" aria-label="Quick dates">
        <button type="button" className="text-button" onClick={() => edit('date', isoDay())}>Today</button>
        <button type="button" className="text-button" onClick={() => edit('date', daysAgo(1))}>Yesterday</button>
      </div>
      <label>Where<input autoComplete="off" maxLength={80} value={form.place} onChange={event => edit('place', event.target.value)}/></label>
      <label>In your own words<textarea rows={3} maxLength={200} value={form.description} onChange={event => edit('description', event.target.value)}/></label>
      <label>Amount you are claiming (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={11} value={form.claimed} onChange={event => edit('claimed', event.target.value)}/></label>
    </form>}
    {step === 2 && <Rows label="Documents">{docs.map(name => <Row key={name} icon="receipt" title={name} sub={form.documents[name] || 'Not attached yet'} chip={form.documents[name] ? 'Attached ✓' : 'Attach'} tone={form.documents[name] ? 'ok' : 'open'} onClick={() => { setError(''); setUploading(name) }}/>)}</Rows>}
    {step === 3 && <FlowDetails rows={[['Policy', plan.name], ['Incident', form.kind], ['Date', fmt(form.date)], ['Place', form.place.trim()], ['Amount claimed', money(claimed)], ['Documents', docs.length + ' attached']]}/>}
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type={usesForm ? 'submit' : 'button'} form={usesForm ? 'tk-claim-form' : undefined} onClick={usesForm ? undefined : next}>{step === 3 ? 'Submit claim' : step === 1 ? 'Next: add documents' : 'Continue'}</Button>
  </Screen>
}
