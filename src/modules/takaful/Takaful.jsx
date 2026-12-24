import {sampleName} from '../../lib/sampleUser.js'
import {alertsOn} from '../../features/profile/alerts'
import {processPayment} from '../../lib/processPayment'
import {useRef, useState} from 'react'
import {canPay} from '../../lib/payments'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {FlowDetails} from '../../components/FeatureFlow'
import {Choices} from '../../features/apply/Applications'
import {readDemo} from '../../lib/demoStorage'
import {addDemoAlert} from '../../features/profile/profileDemo'
import {money} from '../../lib/demo'
import {usePaymentCode} from '../../lib/paymentCodes'
import {
  addDays,
  addYear,
  claimStages,
  stageIndex,
  daysUntil,
  fmt,
  ineligible,
  isoDay,
  monthlyOf,
  operator,
  planById,
  plans,
  policyStatus,
  quote,
  relationships,
  takafulKey,
  takafulStart,
  tripPrices
} from './data'
import {ClaimDetail, ClaimList, NewClaim, StatusChip} from './Claims'
/* The PDF library is large, so it loads only when a PDF is asked for. */
const downloadCertificate = policy => import('./certificate').then(pdf => pdf.downloadCertificate(policy))
import {Row, Rows} from '../native'
import {ModuleBanner} from '../banner'
import {FieldError, Lead, Meter, PlanCard, Screen, StepHead} from './parts'
import {showFirstError} from './scroll'
import './Takaful.css'

/* SKEB Takaful: plans, buying, certificates and claims.
   Everything about price, wording and decisions would come from a licensed operator; here it is sample content. */

const blankForm = {
  forWhom: 'myself',
  childName: '',
  age: '',
  student: false,
  tripIndex: 0,
  tripStart: '',
  destination: '',
  frequency: 'Yearly',
  nominee: '',
  relationship: '',
  agree: false,
  truth: false
}
const renewSoon = 60
const renewUrgent = 14
/* The first question for someone with no certificate: [id, label, plans that fit]. */
const audiences = [
  ['myself', 'Myself', ['student', 'personal']],
  ['child', 'My child', ['student', 'education', 'travel']],
  ['family', 'My family', ['family', 'education']],
  ['trip', 'A trip', ['travel']]
]
const pending = 'To be provided by the licensed takaful operator.'
const termsSections = [
  'Full certificate wording',
  'What is not covered',
  'Health declaration',
  'Cancelling and refunds',
  'How your information is used'
]

function Certificate({policy}) {
  const plan = planById(policy.planId)
  const qr = usePaymentCode('SKEB-TAKAFUL:' + policy.id)
  const status = policyStatus(policy)
  return (
    <>
      <div className="balance-card tk-policy-card" role="group" aria-label={'Takaful certificate ' + policy.id}>
        <div className="tk-policy-top">
          <strong>{plan.name}</strong>
          <StatusChip
            status={status === 'Active' ? 'Paid' : status === 'Cancelled' ? 'Declined' : 'More information needed'}
            label={status}
          />
        </div>
        <p className="account-number">{policy.id}</p>
        <small>Cover</small>
        <span className="balance-number">{money(plan.cover)}</span>
        <p>
          {policy.insured || policy.holder} · valid {fmt(policy.validFrom)} to {fmt(policy.validUntil)}
        </p>
      </div>
      <FlowDetails
        rows={[
          ...(policy.child ? [['Education fund for', policy.child]] : []),
          ['Nominee', policy.nominee.name + ' (' + policy.nominee.relationship + ')'],
          ['Provided by', operator.name]
        ]}
      />
      {qr?.image && (
        <div className="module-panel tk-qr-panel">
          <img className="tk-qr" src={qr.image} width="140" height="140" alt={'QR code for certificate ' + policy.id} />
          <small>Show this code to confirm your cover</small>
        </div>
      )}
    </>
  )
}

export function Takaful({go, balance = 0, onSpend}) {
  const [page, setPage] = useState('home')
  const rail = useRef(null)
  const [slide, setSlide] = useState(0)
  const [plan, setPlan] = useState(null)
  const [who, setWho] = useState('')
  const [termsFrom, setTermsFrom] = useState('plan')
  const [form, setForm] = useState(blankForm)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [policyId, setPolicyId] = useState('')
  const [claimId, setClaimId] = useState('')
  const [bought, setBought] = useState(null)
  const [store, setStore] = useState(() => ({...takafulStart, ...readDemo(takafulKey, takafulStart)}))
  const save = next => {
    localStorage.setItem(takafulKey, JSON.stringify(next))
    setStore(next)
  }
  const [problems, setProblems] = useState({})
  const edit = (field, value) => {
    setForm(previous => ({...previous, [field]: value}))
    setError('')
    setProblems(({[field]: _fixed, agree: _agree, truth: _truth, ...rest}) => rest)
  }
  const policy = store.policies.find(item => item.id === policyId)
  // Education protection covers the parent; the child is who the fund is for.
  const education = plan?.id === 'education'
  const forChild = !education && form.forWhom === 'child'
  const buySteps = plan?.trip ? ['who', 'trip', 'quote', 'nominee', 'pay'] : ['who', 'quote', 'nominee', 'pay']
  const current = buySteps[step]
  const covered = forChild ? form.childName.trim() + ' (child)' : sampleName
  const childRow = education ? [['Education fund for', form.childName.trim()]] : []
  const age = Number(form.age)
  const annual = plan ? quote(plan, age, form.tripIndex) : 0
  const monthly = monthlyOf(annual)
  const payNow = plan && !plan.trip && form.frequency === 'Monthly' ? monthly : annual
  const active = store.policies.filter(item => policyStatus(item) === 'Active')
  const home = () => {
    setPage('home')
    setPlan(null)
    setStep(0)
    setError('')
  }

  function startBuy(next) {
    setPlan(next)
    setForm(who === 'child' && next.forChild && next.id !== 'education' ? {...blankForm, forWhom: 'child'} : blankForm)
    setStep(0)
    setError('')
    setProblems({})
    setPage('details')
  }

  function check() {
    const found = {}
    if (current === 'who') {
      if ((forChild || education) && form.childName.trim().length < 2) found.childName = 'Enter the child’s name.'
      const reason = ineligible(plan, {age, student: form.student, forChild})
      if (reason) found[plan.studentOnly && reason.includes('is for students') ? 'student' : 'age'] = reason
    }
    if (current === 'trip') {
      if (!form.tripStart) found.tripStart = 'Choose the day the trip starts.'
      else if (form.tripStart < isoDay()) found.tripStart = 'The trip cannot start in the past.'
      if (form.destination.trim().length < 2) found.destination = 'Enter where you are travelling.'
    }
    if (current === 'nominee') {
      if (form.nominee.trim().length < 2) found.nominee = 'Enter the nominee’s name.'
      if (!form.relationship) found.relationship = 'Choose the nominee’s relationship to you.'
    }
    if (current === 'pay') {
      if (!(form.agree && form.truth)) found.agree = 'Tick both boxes to continue.'
      else {
        const funds = canPay({amount: payNow, balance})
        if (!funds.ok) found.agree = funds.reason
      }
    }
    return found
  }

  function next(event) {
    event?.preventDefault()
    const found = check()
    if (Object.keys(found).length) {
      setProblems(found)
      showFirstError()
      return
    }
    if (step < buySteps.length - 1) {
      setStep(step + 1)
      return
    }
    const id = 'TKF-' + new Date().getFullYear() + '-' + crypto.randomUUID().slice(0, 4).toUpperCase()
    const today = isoDay()
    const validFrom = plan.trip ? form.tripStart : today
    const validUntil = plan.trip ? addDays(form.tripStart, tripPrices[form.tripIndex][2] - 1) : addYear(today)
    const entry = {
      id,
      planId: plan.id,
      holder: sampleName,
      insured: forChild ? form.childName.trim() + ' (child)' : '',
      forWhom: forChild ? 'My child' : 'Myself',
      child: education ? form.childName.trim() : '',
      age,
      validFrom,
      validUntil,
      frequency: plan.trip ? 'Single trip' : form.frequency,
      contribution: payNow,
      annualContribution: annual,
      nominee: {name: form.nominee.trim(), relationship: form.relationship},
      destination: plan.trip ? form.destination.trim() : '',
      cancelled: false,
      bought: today
    }
    processPayment({amount: payNow, name: operator.name}, () => {
      onSpend({
        id: crypto.randomUUID(),
        name: operator.name,
        category: 'Takaful',
        amount: payNow,
        plan: plan.name,
        certificate: id
      })
      save({...store, policies: [entry, ...store.policies]})
      if (alertsOn()) addDemoAlert('Updates', 'Takaful cover confirmed', plan.name + ' · ' + id)
      setBought(entry)
      setPage('done')
    })
  }
  const goBack =
    step === 0
      ? () => setPage('plan')
      : () => {
          setError('')
          setProblems({})
          setStep(step - 1)
        }

  function renew() {
    const current = policy
    const from = daysUntil(current.validUntil) < 0 ? isoDay() : addDays(current.validUntil, 1)
    const amount = current.annualContribution || current.contribution
    {
      const check = canPay({amount, balance})
      if (!check.ok) {
        setError(check.reason)
        return
      }
    }
    processPayment({amount, name: operator.name}, () => {
      onSpend({
        id: crypto.randomUUID(),
        name: operator.name,
        category: 'Takaful',
        amount,
        plan: planById(current.planId).name,
        certificate: current.id
      })
      save({
        ...store,
        policies: store.policies.map(item =>
          item.id === current.id
            ? {
                ...item,
                validFrom: daysUntil(item.validUntil) < 0 ? from : item.validFrom,
                validUntil: addYear(from),
                contribution: amount
              }
            : item
        )
      })
      if (alertsOn()) addDemoAlert('Updates', 'Takaful cover renewed', current.id)
      setError('')
      setPage('policy')
    })
  }
  function cancel() {
    save({
      ...store,
      policies: store.policies.map(item =>
        item.id === policy.id ? {...item, cancelled: true, cancelledOn: isoDay()} : item
      )
    })
    if (alertsOn()) addDemoAlert('Updates', 'Takaful cover cancelled', policy.id)
    setPage('policy')
  }
  const submitClaim = claim => {
    save({...store, claims: [claim, ...store.claims]})
    if (alertsOn()) addDemoAlert('Updates', 'Takaful claim submitted', claim.id)
  }
  const updateClaim = (id, patch) =>
    save({...store, claims: store.claims.map(claim => (claim.id === id ? {...claim, ...patch} : claim))})

  const planPrice = item =>
    item.trip ? 'From ' + money(tripPrices[0][1]) + ' a trip' : 'From ' + money(item.annual) + ' a year'
  const help = {label: 'Contact the operator', icon: 'phone', onClick: () => setPage('contact')}
  const callHref = 'tel:' + operator.phone.replace(/[^\d+]/g, '')
  const startClaim = () => {
    setPolicyId('')
    setPage('claim-new')
  }

  if (page === 'claim-new')
    return (
      <NewClaim
        go={go}
        policies={store.policies}
        policyId={policyId}
        submit={submitClaim}
        back={() => setPage(policyId ? 'policy' : 'home')}
        done={id => {
          setClaimId(id)
          setPage('claim')
        }}
      />
    )
  if (page === 'claims')
    return (
      <ClaimList
        go={go}
        claims={store.claims}
        policies={store.policies}
        open={id => {
          setClaimId(id)
          setPage('claim')
        }}
        back={home}
        canClaim={active.length > 0}
        newClaim={startClaim}
      />
    )
  if (page === 'claim') {
    const claim = store.claims.find(item => item.id === claimId)
    return claim ? (
      <ClaimDetail
        go={go}
        claim={claim}
        policies={store.policies}
        update={updateClaim}
        back={() => setPage('claims')}
      />
    ) : (
      home()
    )
  }

  if (page === 'contact')
    return (
      <Screen title="Contact" back={home} go={go}>
        <Lead center label={operator.name} title="Talk to the operator" sub={operator.hours}>
          <div className="tk-call">
            <a className="button primary" href={'tel:' + operator.phone.replace(/[^\d+]/g, '')}>
              Call
            </a>
            <a className="button secondary" href={'mailto:' + operator.email}>
              Email
            </a>
          </div>
        </Lead>
        <FlowDetails
          rows={[
            ['Phone', operator.phone],
            ['Email', operator.email],
            ['Hours', operator.hours]
          ]}
        />
        {active[0] && <p className="rw-note">Have your certificate number ready: {active[0].id}</p>}
        <p className="rw-note">Sample contact details for the prototype.</p>
      </Screen>
    )

  const openTerms = from => {
    setTermsFrom(from)
    setPage('terms')
  }

  if (page === 'about')
    return (
      <Screen title="How takaful works" back={home} go={go} flat>
        <section className="rw-section">
          <h2>Members help each other</h2>
          <p>
            You pay a contribution into a shared fund. When a member has a covered loss, the benefit is paid from that
            fund. The takaful operator manages the fund under Shariah principles.
          </p>
        </section>
        <section className="rw-section">
          <h2>Getting covered</h2>
          <ol className="tk-list">
            <li>Choose a plan and get a quote.</li>
            <li>Name who receives the benefit.</li>
            <li>Read the terms, then pay. Your certificate appears here.</li>
          </ol>
        </section>
        <section className="rw-section">
          <h2>Making a claim</h2>
          <p>
            Open your certificate, tell us what happened and attach the documents. You can follow each stage in the app.
          </p>
        </section>
        <p className="rw-note">General explanation for the prototype. The operator’s own wording replaces it.</p>
        <Button onClick={home}>See plans</Button>
      </Screen>
    )

  if (page === 'terms' && plan)
    return (
      <Screen title="Terms" back={() => setPage(termsFrom)} go={go} flat focus>
        <section className="rw-section">
          <h2>{plan.name}</h2>
          <p>
            Cover up to {money(plan.cover)}, ages {plan.minAge} to {plan.maxAge}.
          </p>
          <ul className="tk-list">
            {plan.covers.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        {termsSections.map(title => (
          <section className="rw-section" key={title}>
            <h2>{title}</h2>
            <p className="tk-pending">{pending}</p>
          </section>
        ))}
        <Button onClick={() => setPage(termsFrom)}>Back</Button>
      </Screen>
    )

  if (page === 'plan')
    return (
      <Screen title={plan.name} back={home} go={go} focus>
        <Lead
          center
          label="Cover up to"
          title={money(plan.cover)}
          sub={planPrice(plan) + ' · ages ' + plan.minAge + ' to ' + plan.maxAge}
        />
        <p className="tk-blurb">{plan.blurb}</p>
        <section className="rw-section">
          <h2>What you get</h2>
          <ul className="tk-list">
            {plan.covers.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <FlowDetails rows={[['Provided by', operator.name]]} />
        <p className="rw-note">
          Sample plan and price for the prototype. The final contribution depends on the age you enter.
        </p>
        <button type="button" className="text-button tk-link" onClick={() => openTerms('plan')}>
          Read the terms and what is not covered
        </button>
        <div className="tk-actions">
          <Button onClick={() => startBuy(plan)}>Get a quote</Button>
        </div>
      </Screen>
    )

  if (page === 'details' || page === 'buy') {
    const usesForm = current === 'who' || current === 'trip' || current === 'nominee'
    const titles = {
      who: 'About the cover',
      trip: 'About your trip',
      nominee: 'Who should receive the benefit?',
      pay: 'Review and pay'
    }
    const monthlyChosen = !plan.trip && form.frequency === 'Monthly'
    const starts = plan.trip ? form.tripStart : isoDay()
    const ends = plan.trip
      ? form.tripStart
        ? addDays(form.tripStart, tripPrices[form.tripIndex][2] - 1)
        : ''
      : addYear(isoDay())
    const period = ends ? fmt(starts) + ' to ' + fmt(ends) : ''
    return (
      <Screen title="Get covered" back={goBack} go={go} flat={current !== 'quote'} focus>
        {current === 'quote' ? (
          <Lead
            center
            label="Your contribution"
            title={money(payNow)}
            sub={
              plan.trip
                ? 'for the trip · ' + money(plan.cover) + ' cover'
                : (monthlyChosen ? 'a month · first payment now' : 'a year') + ' · ' + money(plan.cover) + ' cover'
            }>
            {!plan.trip && (
              <div className="tk-toggle" role="radiogroup" aria-label="How you pay">
                {[
                  ['Yearly', annual],
                  ['Monthly', monthly]
                ].map(([value, amount]) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.frequency === value}
                    key={value}
                    onClick={() => edit('frequency', value)}>
                    {value}
                    <small>{money(amount)}</small>
                  </button>
                ))}
              </div>
            )}
          </Lead>
        ) : (
          <StepHead index={step} total={buySteps.length} title={titles[current]} />
        )}
        {current === 'quote' && <StepHead index={step} total={buySteps.length} />}
        {current === 'who' && (
          <form key="who" id="tk-buy-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
            <p className="rw-note">{plan.name}</p>
            {!education && (
              <Choices
                label="Who is it for"
                options={[
                  ['myself', 'Myself', 'You are the covered person.'],
                  ['child', 'My child', 'You are the certificate holder. The child is covered.']
                ]}
                value={form.forWhom}
                onChange={value => edit('forWhom', value)}
              />
            )}
            {(forChild || education) && (
              <label>
                Child’s name
                <input
                  autoComplete="off"
                  maxLength={60}
                  value={form.childName}
                  onChange={event => edit('childName', event.target.value)}
                />
              </label>
            )}
            <FieldError errors={problems} field="childName" />
            <label>
              {forChild ? 'Child’s age' : 'Your age'} (years)
              <input
                inputMode="numeric"
                aria-invalid={!!problems.age}
                autoComplete="off"
                maxLength={3}
                value={form.age}
                onChange={event => edit('age', event.target.value.replace(/\D/g, ''))}
              />
            </label>
            <FieldError errors={problems} field="age" />
            {plan.studentOnly && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={form.student}
                  onChange={event => edit('student', event.target.checked)}
                />{' '}
                {forChild ? 'The child is' : 'I am'} currently a student
              </label>
            )}
            <FieldError errors={problems} field="student" />
          </form>
        )}
        {current === 'trip' && (
          <form key="trip" id="tk-buy-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
            <Dropdown
              label="Trip length"
              value={tripPrices[form.tripIndex][0]}
              options={tripPrices.map(item => item[0])}
              onChange={value =>
                edit(
                  'tripIndex',
                  Math.max(
                    0,
                    tripPrices.findIndex(item => item[0] === value)
                  )
                )
              }
            />
            <label>
              Trip starts
              <input
                type="date"
                min={isoDay()}
                value={form.tripStart}
                onChange={event => edit('tripStart', event.target.value)}
              />
            </label>
            <FieldError errors={problems} field="tripStart" />
            <label>
              Destination
              <input
                autoComplete="off"
                maxLength={60}
                value={form.destination}
                onChange={event => edit('destination', event.target.value)}
              />
            </label>
            <FieldError errors={problems} field="destination" />
          </form>
        )}
        {current === 'quote' && (
          <>
            <section className="rw-section">
              <h2>Included</h2>
              <FlowDetails
                rows={[
                  ['Plan', plan.name],
                  ['Covered person', covered],
                  ...childRow,
                  ['Cover', money(plan.cover)],
                  ['Period', period]
                ]}
              />
              <ul className="tk-list">
                {plan.covers.slice(1, 3).map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
            {monthlyChosen && (
              <p className="rw-note">
                In this prototype the later monthly contributions are not charged by themselves.
              </p>
            )}
          </>
        )}
        {current === 'nominee' && (
          <form
            key="nominee"
            id="tk-buy-form"
            className="module-panel registration-form-card"
            onSubmit={next}
            noValidate>
            <label>
              Nominee’s full name
              <input
                autoComplete="off"
                maxLength={60}
                value={form.nominee}
                onChange={event => edit('nominee', event.target.value)}
              />
            </label>
            <FieldError errors={problems} field="nominee" />
            <Dropdown
              label="Relationship to you"
              value={form.relationship}
              options={relationships}
              onChange={value => edit('relationship', value)}
            />
            <FieldError errors={problems} field="relationship" />
            <small>The nominee receives the benefit if it is ever paid.</small>
          </form>
        )}
        {current === 'pay' && (
          <>
            <FlowDetails
              rows={[
                ['Plan', plan.name],
                ['Covered person', covered],
                ...childRow,
                ['Cover', money(plan.cover)],
                ['Nominee', form.nominee.trim() + ' (' + form.relationship + ')'],
                ['Pay now', money(payNow)],
                ['From', 'Current account'],
                ['Provided by', operator.name]
              ]}
            />
            <p className="rw-note">Your current account balance is {money(balance)}.</p>
            <button type="button" className="text-button tk-link" onClick={() => openTerms('buy')}>
              Read the terms and what is not covered
            </button>
            <label className="check">
              <input type="checkbox" checked={form.agree} onChange={event => edit('agree', event.target.checked)} /> I
              accept the takaful terms and the contribution
            </label>
            <label className="check">
              <input type="checkbox" checked={form.truth} onChange={event => edit('truth', event.target.checked)} /> The
              details I gave are true
            </label>
            <FieldError errors={problems} field="agree" />
          </>
        )}
        <div className="tk-actions">
          <Button
            type={usesForm ? 'submit' : 'button'}
            form={usesForm ? 'tk-buy-form' : undefined}
            onClick={usesForm ? undefined : next}>
            {current === 'pay' ? 'Pay ' + money(payNow) : current === 'quote' ? 'Accept this quote' : 'Continue'}
          </Button>
        </div>
      </Screen>
    )
  }

  if (page === 'done')
    return (
      <Screen title="You are covered" back={home} go={go}>
        <Lead
          center
          tone="ok"
          label="Cover confirmed"
          title={planById(bought.planId).name}
          sub={'Cover runs ' + fmt(bought.validFrom) + ' to ' + fmt(bought.validUntil)}>
          <span className="tk-done-mark">
            <Icon name="check" size={26} />
          </span>
          <strong className="rw-code">{bought.id}</strong>
        </Lead>
        <Button
          onClick={() => {
            setPolicyId(bought.id)
            setPage('policy')
          }}>
          View certificate
        </Button>
        <Button kind="secondary" onClick={home}>
          Back to SKEB Takaful
        </Button>
      </Screen>
    )

  if (page === 'policy' && policy) {
    const status = policyStatus(policy)
    const left = daysUntil(policy.validUntil)
    const trip = planById(policy.planId).trip
    const canRenew = !trip && !policy.cancelled && left <= renewSoon
    return (
      <Screen title="Your certificate" back={home} go={go} action={help}>
        <Certificate policy={policy} />
        {status === 'Expired' && (
          <p className="rw-note">This cover has ended.{canRenew ? ' Renew to be covered again.' : ''}</p>
        )}
        {status === 'Cancelled' && (
          <p className="rw-note">Cancelled on {fmt(policy.cancelledOn)}. Cover ended that day.</p>
        )}
        {status === 'Active' && (
          <Button kind={canRenew && left <= renewUrgent ? 'secondary' : 'primary'} onClick={() => setPage('claim-new')}>
            Make a claim
          </Button>
        )}
        {canRenew && (
          <Button
            kind={status === 'Active' && left > renewUrgent ? 'secondary' : 'primary'}
            onClick={() => {
              setError('')
              setPage('renew')
            }}>
            {status === 'Expired' ? 'Renew cover' : 'Renew cover · ' + left + (left === 1 ? ' day left' : ' days left')}
          </Button>
        )}
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <section className="rw-section tk-manage" data-danger-last={status === 'Active' ? '' : undefined}>
          <h2>Manage this cover</h2>
          <Rows label="Manage this cover">
            <Row
              icon="download"
              title="Save certificate as PDF"
              aside={<Icon name="chevron" size={18} />}
              onClick={() =>
                downloadCertificate(policy).catch(() => setError('The certificate could not be saved. Try again.'))
              }
            />
            {status === 'Active' && (
              <Row
                icon="trash"
                title="Cancel this cover"
                aside={<Icon name="chevron" size={18} />}
                onClick={() => setPage('cancel')}
              />
            )}
          </Rows>
        </section>
      </Screen>
    )
  }

  if (page === 'renew' && policy) {
    const amount = policy.annualContribution || policy.contribution
    const from = daysUntil(policy.validUntil) < 0 ? isoDay() : addDays(policy.validUntil, 1)
    return (
      <Screen title="Renew cover" back={() => setPage('policy')} go={go} focus>
        <Lead
          center
          label={planById(policy.planId).name}
          title={money(amount)}
          sub={'New period ' + fmt(from) + ' to ' + fmt(addYear(from))}
        />
        <FlowDetails
          rows={[
            ['Plan', planById(policy.planId).name],
            ['Contribution', money(amount)],
            ['From', 'Current account']
          ]}
        />
        <p className="rw-note">Your current account balance is {money(balance)}.</p>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <div className="tk-actions">
          <Button onClick={renew}>Renew for {money(amount)}</Button>
        </div>
      </Screen>
    )
  }

  if (page === 'cancel' && policy)
    return (
      <Screen title="Cancel cover" back={() => setPage('policy')} go={go}>
        <Lead
          tone="warn"
          label={planById(policy.planId).name}
          title="Cancel this cover?"
          sub="Cover ends today. Any refund follows the operator’s terms, which the prototype does not calculate."
        />
        <Button onClick={() => setPage('policy')}>Keep my cover</Button>
        <Button kind="danger" onClick={cancel}>
          Cancel cover
        </Button>
      </Screen>
    )

  const totalCover = active.reduce((sum, item) => sum + planById(item.planId).cover, 0)
  const ordered = [...store.policies].sort(
    (a, b) => (policyStatus(b) === 'Active') - (policyStatus(a) === 'Active') || (a.validUntil < b.validUntil ? -1 : 1)
  )
  const onRail = () => {
    const box = rail.current,
      card = box?.firstElementChild
    if (card) setSlide(Math.max(0, Math.min(ordered.length - 1, Math.round(box.scrollLeft / (card.offsetWidth + 10)))))
  }
  const cardLine = (item, status, left, trip) =>
    status === 'Active'
      ? left +
        (left === 1 ? ' day left' : ' days left') +
        ' · ' +
        (trip ? 'trip ends ' : 'renews ') +
        fmt(item.validUntil)
      : status === 'Starts soon'
        ? 'Starts ' + fmt(item.validFrom)
        : status === 'Cancelled'
          ? 'Cancelled ' + fmt(item.cancelledOn)
          : 'Ended ' + fmt(item.validUntil)
  const asked = store.claims.find(claim => claim.status === 'More information needed')
  const shown = audiences.find(([id]) => id === who)?.[2]
  const latest = asked || [...store.claims].sort((a, b) => (a.submitted < b.submitted ? 1 : -1))[0]
  return (
    <div className="module-flow rw tk">
      <ModuleBanner slug="takaful" title="SKEB Takaful" go={go} action={help} compact />
      {ordered.length === 0 ? (
        <div className="tk-start">
          <h2 id="tk-who">Who do you want to protect?</h2>
          <div className="tk-who" role="group" aria-labelledby="tk-who">
            {audiences.map(([id, label]) => (
              <button type="button" key={id} aria-pressed={who === id} onClick={() => setWho(who === id ? '' : id)}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="text-button tk-link" onClick={() => setPage('about')}>
            How takaful works
          </button>
        </div>
      ) : (
        <section className="tk-rail-wrap" aria-label="My certificates">
          <div className="tk-rail" ref={rail} onScroll={onRail}>
            {ordered.map(item => {
              const plan = planById(item.planId),
                status = policyStatus(item),
                left = daysUntil(item.validUntil),
                trip = plan.trip
              return (
                <button
                  type="button"
                  key={item.id}
                  className="balance-card tk-pcard"
                  data-status={status}
                  onClick={() => {
                    setPolicyId(item.id)
                    setError('')
                    setPage('policy')
                  }}>
                  <span className="tk-policy-top">
                    <strong>{plan.name}</strong>
                    <StatusChip
                      status={
                        status === 'Active' ? 'Paid' : status === 'Cancelled' ? 'Declined' : 'More information needed'
                      }
                      label={status}
                    />
                  </span>
                  <span className="tk-pcard-id">{item.id}</span>
                  <small>Cover</small>
                  <span className="balance-number">{money(plan.cover)}</span>
                  <span className="tk-pcard-who">{item.insured || item.holder}</span>
                  {status === 'Active' && !trip && (
                    <Meter value={(left / 365) * 100} label={'Time left on ' + plan.name} />
                  )}
                  <small>{cardLine(item, status, left, trip)}</small>
                </button>
              )
            })}
          </div>
          {ordered.length > 1 && (
            <div className="tk-dots" role="img" aria-label={'Certificate ' + (slide + 1) + ' of ' + ordered.length}>
              {ordered.map((item, index) => (
                <i key={item.id} data-on={index === slide ? '' : undefined} />
              ))}
            </div>
          )}
          {active.length > 1 && (
            <small className="tk-total">
              Total cover {money(totalCover)} across {active.length} plans
            </small>
          )}
        </section>
      )}

      {(latest || active.length > 0) && (
        <section className="rw-section">
          <div className="tk-sechead">
            <h2>Claims</h2>
            {latest && (
              <button type="button" className="text-button" onClick={() => setPage('claims')}>
                See all
              </button>
            )}
          </div>
          {latest && (
            <button
              type="button"
              className="tk-claimcard"
              data-ask={latest === asked ? '' : undefined}
              onClick={() => {
                setClaimId(latest.id)
                setPage('claim')
              }}>
              <span className="tk-claimcard-top">
                <span>
                  <strong>{latest.kind}</strong>
                  <small>
                    {money(latest.claimed)} · <span className="tk-nowrap">submitted {fmt(latest.submitted)}</span>
                  </small>
                </span>
                <StatusChip status={latest.status} />
              </span>
              {latest === asked && (
                <span className="tk-claimcard-ask">
                  <Icon name="alert" size={18} />
                  {asked.request}
                </span>
              )}
              <span
                className="tk-mini"
                role="img"
                aria-label={
                  'Progress: ' +
                  (latest === asked ? 'Action needed' : claimStages[Math.min(stageIndex(latest.status), 3)]) +
                  ', step ' +
                  (stageIndex(latest.status) + 1) +
                  ' of 4'
                }>
                {claimStages.map((stage, index) => (
                  <span
                    key={stage}
                    data-state={
                      index < stageIndex(latest.status) ? 'done' : index === stageIndex(latest.status) ? 'now' : 'next'
                    }>
                    <i />
                    <em>{latest === asked && index === stageIndex(latest.status) ? 'Your turn' : stage}</em>
                  </span>
                ))}
              </span>
            </button>
          )}
          {active.length > 0 && (
            <Button kind="secondary" onClick={startClaim}>
              Make a claim
            </Button>
          )}
        </section>
      )}

      <section className="rw-section">
        <h2>{ordered.length ? 'Find the right cover' : shown ? 'Plans that fit' : 'All plans'}</h2>
        <div className="tk-plans">
          {plans
            .filter(item => ordered.length || !shown || shown.includes(item.id))
            .map(item => (
              <PlanCard
                key={item.id}
                plan={item}
                price={planPrice(item)}
                onClick={() => {
                  setPlan(item)
                  setPage('plan')
                }}
              />
            ))}
        </div>
      </section>

      <section className="rw-section">
        <h2>Need help?</h2>
        <div className="tk-call">
          <a className="button secondary" href={callHref}>
            Call
          </a>
          <a className="button secondary" href={'mailto:' + operator.email}>
            Email
          </a>
        </div>
      </section>
    </div>
  )
}
