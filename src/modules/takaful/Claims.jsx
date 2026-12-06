import { useState } from 'react'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { DemoDocument, FlowDetails, FlowStep } from '../../FeatureFlow'
import { Steps, Choices } from '../../Applications'
import { money, parseAmount } from '../../demo'
import { claimStages, fmt, isoDay, planById, policyStatus, stageIndex } from './data'

/* Claims: start a claim, attach documents, track it, and answer a request for more information.
   List, progress and card styles (rw-*) come from Rewards.css, which loads with the app. */

const claimLabels = ['Policy', 'What happened', 'Documents', 'Review']
const statusTone = status => status === 'Paid' || status === 'Approved' ? 'ok' : status === 'Declined' ? 'bad' : status === 'More information needed' ? 'ask' : 'open'

export function StatusChip({status, label}) { return <span className="tk-chip" data-tone={statusTone(status)}>{label || status}</span> }

export function ClaimList({claims, policies, open, back}) {
  const planOf = claim => planById(policies.find(policy => policy.id === claim.policyId)?.planId)?.name || 'Policy'
  return <FlowStep title="My claims" back={back} backLabel="Back to SKEB Takaful">
    {claims.length === 0
      ? <p className="rw-note">No claims yet. If something happens, open a policy and choose Make a claim.</p>
      : <div className="rw-list">{claims.map(claim => <button type="button" className="rw-item rw-item-button" key={claim.id} onClick={() => open(claim.id)}>
          <span><strong>{claim.kind}</strong><small>{planOf(claim)} · {claim.id} · {fmt(claim.submitted)}</small></span>
          <StatusChip status={claim.status}/>
        </button>)}</div>}
  </FlowStep>
}

export function ClaimDetail({claim, policies, update, back}) {
  const [uploading, setUploading] = useState(false)
  const policy = policies.find(item => item.id === claim.policyId)
  const plan = planById(policy?.planId)
  const reached = stageIndex(claim.status)

  if (uploading) return <DemoDocument label="Requested document" onCancel={() => setUploading(false)} onComplete={name => {
    update(claim.id, {documents: [...claim.documents, name], status: 'In review', request: '', note: 'Thank you. The operator is reviewing your new document.'})
    setUploading(false)
  }}/>

  return <FlowStep title={claim.kind} back={back} backLabel="Back to claims">
    <div className="module-panel tk-claim-head"><div><strong>{claim.id}</strong><small>{plan?.name} · submitted {fmt(claim.submitted)}</small></div><StatusChip status={claim.status}/></div>
    <ol className="tk-stages" aria-label="Claim progress">{claimStages.map((stage, index) => <li key={stage} data-state={index < reached ? 'done' : index === reached ? 'now' : 'next'}>
      <span>{index < reached ? '✓' : index + 1}</span>{stage === 'Decision' && claim.status === 'Declined' ? 'Declined' : stage}
    </li>)}</ol>
    {claim.status === 'More information needed' && <div className="module-panel tk-ask"><h3>The operator needs one more thing</h3><p>{claim.request}</p><Button onClick={() => setUploading(true)}>Upload requested document</Button></div>}
    {claim.note && <p className="rw-note">{claim.note}</p>}
    <FlowDetails rows={[['Incident date', fmt(claim.date)], ['Place', claim.place], ['Amount claimed', money(claim.claimed)], ...(claim.paid ? [['Paid', money(claim.paid)]] : []), ['Documents', String(claim.documents.length)]]}/>
    <section className="rw-section"><h2>What you told us</h2><p>{claim.description}</p></section>
    <section className="rw-section"><h2>Documents</h2><div className="rw-list">{claim.documents.map(name => <div className="rw-item" key={name}><span><strong>{name}</strong></span><span className="rw-code-small rw-used">Attached</span></div>)}</div></section>
  </FlowStep>
}

export function NewClaim({policies, policyId, submit, back, done}) {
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

  if (uploading) return <DemoDocument label={uploading} onCancel={() => setUploading('')} onComplete={name => { edit('documents', {...form.documents, [uploading]: name}); setUploading('') }}/>

  if (created) return <FlowStep title="Claim submitted">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>We have your claim</h3><p>The operator will review it and tell you the result in the app.</p><strong className="rw-code">{created.id}</strong></div>
    <FlowDetails rows={[['Policy', plan.name], ['Incident', created.kind], ['Amount claimed', money(created.claimed)], ['Status', 'Submitted'], ['Reply expected', 'Within 5 to 7 working days']]}/>
    <Button onClick={() => done(created.id)}>Track this claim</Button>
  </FlowStep>

  if (usable.length === 0) return <FlowStep title="Make a claim" back={back} backLabel="Back"><p className="rw-note">You have no active policy to claim on. Cover must be active on the day it happened.</p></FlowStep>

  const usesForm = step === 1
  return <FlowStep title={['Which policy?', 'What happened', 'Attach documents', 'Check your claim'][step]} back={goBack} backLabel={step === 0 ? 'Cancel' : 'Back'}>
    <Steps index={step} labels={claimLabels}/>
    {step === 0 && <Choices label="Policy" options={usable.map(item => [item.id, planById(item.planId).name, (item.insured || item.holder) + ' · valid until ' + fmt(item.validUntil)])} value={form.policyId} onChange={value => edit('policyId', value)}/>}
    {step === 1 && <form id="tk-claim-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
      <Dropdown label="What happened" value={form.kind} options={plan.claims} onChange={value => edit('kind', value)}/>
      <label>Date it happened<input type="date" max={isoDay()} value={form.date} onChange={event => edit('date', event.target.value)}/></label>
      <label>Where<input autoComplete="off" maxLength={80} value={form.place} onChange={event => edit('place', event.target.value)}/></label>
      <label>What happened<input autoComplete="off" maxLength={200} value={form.description} onChange={event => edit('description', event.target.value)}/></label>
      <label>Amount you are claiming (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={11} value={form.claimed} onChange={event => edit('claimed', event.target.value)}/></label>
    </form>}
    {step === 2 && <div className="rw-list">{docs.map(name => <button type="button" className="rw-item rw-item-button" key={name} onClick={() => { setError(''); setUploading(name) }}>
      <span><strong>{name}</strong><small>{form.documents[name] || 'Not attached yet'}</small></span>
      <span className={form.documents[name] ? 'rw-code-small rw-used' : 'rw-code-small'}>{form.documents[name] ? 'Attached ✓' : 'Attach'}</span>
    </button>)}</div>}
    {step === 3 && <FlowDetails rows={[['Policy', plan.name], ['Incident', form.kind], ['Date', fmt(form.date)], ['Place', form.place.trim()], ['Amount claimed', money(claimed)], ['Documents', docs.length + ' attached']]}/>}
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type={usesForm ? 'submit' : 'button'} form={usesForm ? 'tk-claim-form' : undefined} onClick={usesForm ? undefined : next}>{step === 3 ? 'Submit claim' : 'Continue'}</Button>
  </FlowStep>
}

