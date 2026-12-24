import {sampleName, accountEnding} from '../../lib/sampleUser.js'
import {alertsOn} from '../profile/alerts'
import {useState} from 'react'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {DemoDocument, FlowDetails, FlowStep} from '../../components/FeatureFlow'
import {readDemo} from '../../lib/demoStorage'
import {addDemoAlert} from '../profile/profileDemo'
import {money, parseAmount, today} from '../../lib/demo'
import {states} from '../../lib/malaysia'
import './Applications.css'

/* Application forms for a new account and a new debit card.
   List and card styles (rw-list, rw-item, rw-bar, rw-done...) come from Rewards.css, which is loaded with the Rewards page. */

const storageKey = 'masrif-demo-applications'
const holder = {name: sampleName, mykad: '••••••-••-0000', mobile: '+60 10 000 0000'}
const registeredAddress = {
  line1: 'Unit 8, Jalan Contoh',
  line2: '',
  postcode: '50450',
  city: 'Kuala Lumpur',
  state: 'W.P. Kuala Lumpur'
}

const readApplications = () => readDemo(storageKey, [])
function saveApplication(entry) {
  localStorage.setItem(storageKey, JSON.stringify([entry, ...readApplications()]))
  if (alertsOn()) addDemoAlert('Updates', 'Application submitted', entry.title + ' · ' + entry.reference)
}
const newReference = prefix => prefix + '-' + crypto.randomUUID().slice(0, 8).toUpperCase()

export function Steps({index, labels}) {
  return (
    <div className="ap-steps" aria-label={'Step ' + (index + 1) + ' of ' + labels.length}>
      <small>
        Step {index + 1} of {labels.length} · {labels[index]}
      </small>
      <div
        className="rw-bar"
        role="progressbar"
        aria-valuenow={index + 1}
        aria-valuemin="1"
        aria-valuemax={labels.length}>
        <i style={{width: ((index + 1) / labels.length) * 100 + '%'}} />
      </div>
    </div>
  )
}

export function Choices({label, options, value, onChange}) {
  return (
    <div className="ap-choices" role="radiogroup" aria-label={label}>
      {options.map(([id, title, text]) => (
        <button
          type="button"
          key={id}
          role="radio"
          aria-checked={value === id}
          className="ap-choice"
          onClick={() => onChange(id)}>
          <span>
            <strong>{title}</strong>
            <small>{text}</small>
          </span>
          <span className="ap-radio" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

function YourDetails() {
  return (
    <div className="module-panel ap-details">
      <h3>Your details</h3>
      <FlowDetails
        rows={[
          ['Name', holder.name],
          ['MyKad', holder.mykad],
          ['Mobile', holder.mobile]
        ]}
      />
      <small>We use the details on your SKEB profile.</small>
    </div>
  )
}

function PreviousApplications({kind}) {
  const items = readApplications().filter(item => item.kind === kind)
  if (items.length === 0) return null
  return (
    <section className="rw-section">
      <h2>Your applications</h2>
      <div className="rw-list">
        {items.map(item => (
          <div className="rw-item" key={item.reference}>
            <span>
              <strong>{item.title}</strong>
              <small>
                {item.date} · {item.reference}
              </small>
            </span>
            <span className="rw-code-small rw-used">{item.status}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function Done({title, rows, reference, note, go}) {
  return (
    <FlowStep title="Application submitted">
      <div className="module-panel rw-done">
        <span className="rw-done-icon">
          <Icon name="check" size={28} />
        </span>
        <h3>{title}</h3>
        <p>{note}</p>
        <strong className="rw-code">{reference}</strong>
      </div>
      <FlowDetails rows={rows} />
      <Button onClick={() => go('/home')}>Back to home</Button>
    </FlowStep>
  )
}

/* ---------- Apply for account ---------- */

const accountTypes = [
  ['savings', 'Savings Account-i', 'Earn monthly profit on your balance. No minimum balance.'],
  ['current', 'Current Account-i', 'For everyday spending, salary and bills. Comes with a debit card.']
]
const employment = ['Employed', 'Self-employed', 'Student', 'Retired', 'Not working']
const incomeRanges = ['Below RM 2,000', 'RM 2,000 to RM 4,999', 'RM 5,000 to RM 9,999', 'RM 10,000 and above']
const sources = ['Salary', 'Business income', 'Savings', 'Allowance', 'Other']
const purposes = ['Everyday spending', 'Saving', 'Receiving salary', 'Business use']
const accountLabels = ['Account type', 'About you', 'Opening deposit', 'Review']
const minimumDeposit = 2000

export function ApplyAccount({go, balance = 0}) {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    type: 'savings',
    employment: '',
    income: '',
    source: '',
    purpose: '',
    deposit: '',
    agree: false,
    consent: false
  })
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const edit = (field, value) => {
    setForm({...form, [field]: value})
    setError('')
  }
  const type = accountTypes.find(([id]) => id === form.type)
  const deposit = parseAmount(form.deposit.trim())

  function check() {
    if (step === 1 && !(form.employment && form.income && form.source && form.purpose))
      return 'Choose an option for every question.'
    if (step === 2) {
      if (deposit < minimumDeposit) return 'The opening deposit must be at least ' + money(minimumDeposit) + '.'
      if (deposit > balance) return 'That is more than your current account balance of ' + money(balance) + '.'
    }
    if (step === 3 && !(form.agree && form.consent)) return 'Tick both boxes to submit your application.'
    return ''
  }

  function next(event) {
    event?.preventDefault()
    const problem = check()
    if (problem) {
      setError(problem)
      return
    }
    if (step < accountLabels.length - 1) {
      setStep(step + 1)
      return
    }
    const entry = {
      kind: 'account',
      title: 'Apply for ' + type[1],
      reference: newReference('ACC'),
      date: today(),
      status: 'Under review'
    }
    saveApplication(entry)
    setDone(entry)
  }
  const back =
    step === 0
      ? () => go('/home')
      : () => {
          setError('')
          setStep(step - 1)
        }

  if (done)
    return (
      <Done
        go={go}
        title={type[1]}
        reference={done.reference}
        note="Your application is with us. We will tell you the result in the app."
        rows={[
          ['Account', type[1]],
          ['Opening deposit', money(deposit)],
          ['Status', 'Under review'],
          ['Decision', 'Within 1 to 2 working days']
        ]}
      />
    )

  return (
    <FlowStep
      title={
        step === 0
          ? 'Choose an account'
          : step === 1
            ? 'Tell us about you'
            : step === 2
              ? 'Opening deposit'
              : 'Check your application'
      }
      back={back}
      backLabel={step === 0 ? 'Cancel' : 'Back'}>
      <Steps index={step} labels={accountLabels} />
      {step === 0 && (
        <>
          <Choices
            label="Account type"
            options={accountTypes}
            value={form.type}
            onChange={value => edit('type', value)}
          />
          <PreviousApplications kind="account" />
        </>
      )}
      {step === 1 && (
        <>
          <YourDetails />
          <div className="module-panel registration-form-card">
            <Dropdown
              label="Employment status"
              value={form.employment}
              options={employment}
              onChange={value => edit('employment', value)}
            />
            <Dropdown
              label="Monthly income"
              value={form.income}
              options={incomeRanges}
              onChange={value => edit('income', value)}
            />
            <Dropdown
              label="Source of funds"
              value={form.source}
              options={sources}
              onChange={value => edit('source', value)}
            />
            <Dropdown
              label="Purpose of the account"
              value={form.purpose}
              options={purposes}
              onChange={value => edit('purpose', value)}
            />
          </div>
        </>
      )}
      {step === 2 && (
        <form id="ap-account-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
          <label>
            Opening deposit (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={11}
              value={form.deposit}
              onChange={event => edit('deposit', event.target.value)}
            />
          </label>
          <small>
            Minimum {money(minimumDeposit)}. It is taken from your current account (available {money(balance)}) once
            your application is approved.
          </small>
        </form>
      )}
      {step === 3 && (
        <>
          <FlowDetails
            rows={[
              ['Account', type[1]],
              ['Name', holder.name],
              ['Employment', form.employment],
              ['Monthly income', form.income],
              ['Source of funds', form.source],
              ['Purpose', form.purpose],
              ['Opening deposit', money(deposit)]
            ]}
          />
          <label className="check">
            <input type="checkbox" checked={form.agree} onChange={event => edit('agree', event.target.checked)} /> I
            accept the account terms and conditions
          </label>
          <label className="check">
            <input type="checkbox" checked={form.consent} onChange={event => edit('consent', event.target.checked)} /> I
            agree to credit and identity checks for this application
          </label>
        </>
      )}
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
      <Button
        type={step === 2 ? 'submit' : 'button'}
        form={step === 2 ? 'ap-account-form' : undefined}
        onClick={step === 2 ? undefined : next}>
        {step === 3 ? 'Submit application' : 'Continue'}
      </Button>
    </FlowStep>
  )
}

/* ---------- Apply for card ---------- */

const cardTypes = [
  [
    'physical',
    'Physical debit card',
    'A plastic card delivered to you. Works in shops, online and at ATMs. Card fee RM 10.00.'
  ],
  ['virtual', 'Virtual debit card', 'Ready in the app straight away. For online and in-app payments. No fee.']
]
const linkedAccounts = ['Current account •••• ' + accountEnding, 'Saving account •••• 7788']
const dailyLimits = ['RM 1,000', 'RM 3,000', 'RM 5,000']

export function ApplyCard({go}) {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    type: 'physical',
    account: linkedAccounts[0],
    name: holder.name.toUpperCase(),
    limit: dailyLimits[1],
    address: registeredAddress,
    agree: false
  })
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const physical = form.type === 'physical'
  const labels = physical
    ? ['Card type', 'Card details', 'Delivery', 'Review']
    : ['Card type', 'Card details', 'Review']
  const stage = labels[step]
  const type = cardTypes.find(([id]) => id === form.type)
  const edit = (field, value) => {
    setForm({...form, [field]: value})
    setError('')
  }
  const editAddress = (field, value) => {
    setForm({...form, address: {...form.address, [field]: value}})
    setError('')
  }
  const addressOk = address =>
    Boolean(
      address.line1.trim() && /^\d{5}$/.test(address.postcode) && address.city.trim() && states.includes(address.state)
    )

  function check() {
    if (stage === 'Card details' && !/^[A-Z][A-Z ]{2,21}$/.test(form.name.trim()))
      return 'Enter the name for your card, 3 to 22 letters.'
    if (stage === 'Delivery' && !addressOk(form.address))
      return 'Enter an address, a five-digit postcode, city or town, and state.'
    if (stage === 'Review' && !form.agree) return 'Tick the box to submit your application.'
    return ''
  }

  function next(event) {
    event?.preventDefault()
    const problem = check()
    if (problem) {
      setError(problem)
      return
    }
    if (step < labels.length - 1) {
      setStep(step + 1)
      return
    }
    const entry = {
      kind: 'card',
      title: 'Apply for ' + type[1].toLowerCase(),
      reference: newReference('CRD'),
      date: today(),
      status: 'Under review'
    }
    saveApplication(entry)
    setDone(entry)
  }
  const back =
    step === 0
      ? () => go('/home')
      : () => {
          setError('')
          setStep(step - 1)
        }
  const feeLabel = physical ? 'RM 10.00' : 'Free'
  const addressText =
    [form.address.line1, form.address.line2].filter(Boolean).join(', ') +
    ', ' +
    form.address.postcode +
    ' ' +
    form.address.city +
    ', ' +
    form.address.state

  if (done)
    return (
      <Done
        go={go}
        title={type[1]}
        reference={done.reference}
        note={
          physical
            ? 'Your card will be delivered in 5 to 7 working days after approval.'
            : 'Your virtual card will appear in the app once approved.'
        }
        rows={[
          ['Card', type[1]],
          ['Linked account', form.account],
          ['Name on card', form.name.trim()],
          physical ? ['Delivery to', addressText] : ['Delivery', 'In the app'],
          ['Status', 'Under review']
        ]}
      />
    )

  return (
    <FlowStep
      title={
        stage === 'Card type'
          ? 'Choose a card'
          : stage === 'Card details'
            ? 'Card details'
            : stage === 'Delivery'
              ? 'Delivery address'
              : 'Check your application'
      }
      back={back}
      backLabel={step === 0 ? 'Cancel' : 'Back'}>
      <Steps index={step} labels={labels} />
      {stage === 'Card type' && (
        <>
          <Choices label="Card type" options={cardTypes} value={form.type} onChange={value => edit('type', value)} />
          <PreviousApplications kind="card" />
        </>
      )}
      {stage === 'Card details' && (
        <>
          <YourDetails />
          <form id="ap-card-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
            <Dropdown
              label="Linked account"
              value={form.account}
              options={linkedAccounts}
              onChange={value => edit('account', value)}
            />
            <label>
              Name on card
              <input
                autoComplete="off"
                maxLength={22}
                value={form.name}
                onChange={event => edit('name', event.target.value.toUpperCase().replace(/[^A-Z ]/g, ''))}
              />
            </label>
            <Dropdown
              label="Daily spending limit"
              value={form.limit}
              options={dailyLimits}
              onChange={value => edit('limit', value)}
            />
          </form>
        </>
      )}
      {stage === 'Delivery' && (
        <form id="ap-card-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
          <small>We will use your registered address. You can change it.</small>
          <label>
            Address line 1
            <input
              autoComplete="address-line1"
              maxLength={100}
              value={form.address.line1}
              onChange={event => editAddress('line1', event.target.value)}
            />
          </label>
          <label>
            Address line 2 <small>Optional</small>
            <input
              autoComplete="address-line2"
              maxLength={100}
              value={form.address.line2}
              onChange={event => editAddress('line2', event.target.value)}
            />
          </label>
          <div className="registration-address-locality">
            <label>
              Postcode
              <input
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={5}
                value={form.address.postcode}
                onChange={event => editAddress('postcode', event.target.value.replace(/\D/g, ''))}
              />
            </label>
            <label>
              City or town
              <input
                autoComplete="address-level2"
                maxLength={60}
                value={form.address.city}
                onChange={event => editAddress('city', event.target.value)}
              />
            </label>
          </div>
          <Dropdown
            label="State or federal territory"
            value={form.address.state}
            options={states}
            onChange={value => editAddress('state', value)}
          />
        </form>
      )}
      {stage === 'Review' && (
        <>
          <FlowDetails
            rows={[
              ['Card', type[1]],
              ['Linked account', form.account],
              ['Name on card', form.name.trim()],
              ['Daily limit', form.limit],
              physical ? ['Delivery to', addressText] : ['Delivery', 'In the app'],
              ['Card fee', feeLabel]
            ]}
          />
          <label className="check">
            <input type="checkbox" checked={form.agree} onChange={event => edit('agree', event.target.checked)} /> I
            accept the card terms and conditions{physical ? ' and the RM 10.00 card fee' : ''}
          </label>
        </>
      )}
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
      <Button
        type={stage === 'Card details' || stage === 'Delivery' ? 'submit' : 'button'}
        form={stage === 'Card details' || stage === 'Delivery' ? 'ap-card-form' : undefined}
        onClick={stage === 'Card details' || stage === 'Delivery' ? undefined : next}>
        {stage === 'Review' ? 'Submit application' : 'Continue'}
      </Button>
    </FlowStep>
  )
}

/* ---------- Apply for business card ---------- */

const businessCards = [
  ['debit', 'Business debit card', 'Spends straight from your business current account. Card fee RM 20.00.'],
  [
    'charge',
    'Business charge card-i',
    'Pay the full statement balance every month. Subject to credit assessment. Annual fee RM 150.00.'
  ]
]
const businessTypes = ['Sole proprietorship', 'Partnership', 'Sdn Bhd', 'Berhad']
const industries = [
  'Retail and wholesale',
  'Food and beverage',
  'Services',
  'Manufacturing',
  'Construction',
  'Technology',
  'Education',
  'Other'
]
const yearsTrading = ['Less than 1 year', '1 to 2 years', '3 to 5 years', 'More than 5 years']
const turnovers = ['Below RM 20,000', 'RM 20,000 to RM 99,999', 'RM 100,000 to RM 499,999', 'RM 500,000 and above']
const roles = ['Owner', 'Partner', 'Director', 'Authorised signatory']
const businessLimits = ['RM 5,000', 'RM 10,000', 'RM 20,000', 'RM 50,000']
const businessLabels = ['Card type', 'Your business', 'Applicant and card', 'Delivery', 'Documents', 'Review']
const businessTitles = [
  'Choose a business card',
  'About your business',
  'Applicant and card',
  'Delivery address',
  'Upload documents',
  'Check your application'
]
const emptyAddress = {line1: '', line2: '', postcode: '', city: '', state: ''}

function requiredDocuments(type, businessType) {
  const list = ['SSM certificate', 'Business bank statement']
  if (businessType === 'Sdn Bhd' || businessType === 'Berhad') list.push('Board resolution')
  if (type === 'charge') list.push('Financial statements')
  return list
}

export function ApplyBusinessCard({go}) {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    type: 'debit',
    business: '',
    registration: '',
    businessType: '',
    industry: '',
    years: '',
    turnover: '',
    role: '',
    cardName: holder.name.toUpperCase(),
    company: '',
    limit: businessLimits[1],
    address: emptyAddress,
    documents: {},
    agree: false,
    consent: false
  })
  const [uploading, setUploading] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const edit = (field, value) => {
    setForm(previous => ({...previous, [field]: value}))
    setError('')
  }
  const editAddress = (field, value) => {
    setForm(previous => ({...previous, address: {...previous.address, [field]: value}}))
    setError('')
  }
  const card = businessCards.find(([id]) => id === form.type)
  const charge = form.type === 'charge'
  const documents = requiredDocuments(form.type, form.businessType)
  const address = form.address
  const addressText =
    [address.line1, address.line2].filter(Boolean).join(', ') +
    ', ' +
    address.postcode +
    ' ' +
    address.city +
    ', ' +
    address.state
  const feeLabel = charge ? 'RM 150.00 a year' : 'RM 20.00'

  function check() {
    if (step === 1) {
      if (form.business.trim().length < 3) return 'Enter the registered business name.'
      if (!/^(\d{12}|\d{5,8}-?[A-Z])$/.test(form.registration.trim()))
        return 'Enter the SSM number, for example 202301012345 or 1234567-A.'
      if (!(form.businessType && form.industry && form.years && form.turnover))
        return 'Choose an option for every question.'
    }
    if (step === 2) {
      if (!form.role) return 'Choose your role in the business.'
      if (!/^[A-Z][A-Z ]{2,21}$/.test(form.cardName.trim())) return 'Enter the cardholder name, 3 to 22 letters.'
      if (form.company.trim().length < 3) return 'Enter the company name to print on the card.'
    }
    if (
      step === 3 &&
      !(
        address.line1.trim() &&
        /^\d{5}$/.test(address.postcode) &&
        address.city.trim() &&
        states.includes(address.state)
      )
    )
      return 'Enter an address, a five-digit postcode, city or town, and state.'
    if (step === 4 && documents.some(name => !form.documents[name])) return 'Attach every document to continue.'
    if (step === 5 && !(form.agree && form.consent)) return 'Tick both boxes to submit your application.'
    return ''
  }

  function next(event) {
    event?.preventDefault()
    const problem = check()
    if (problem) {
      setError(problem)
      return
    }
    if (step === 1 && !form.company)
      setForm(previous => ({
        ...previous,
        company: previous.business
          .toUpperCase()
          .replace(/[^A-Z0-9& ]/g, '')
          .slice(0, 22)
      }))
    if (step < businessLabels.length - 1) {
      setStep(step + 1)
      return
    }
    const entry = {
      kind: 'business-card',
      title: 'Apply for ' + card[1].toLowerCase(),
      reference: newReference('BIZ'),
      date: today(),
      status: 'Under review'
    }
    saveApplication(entry)
    setDone(entry)
  }
  const back =
    step === 0
      ? () => go('/home')
      : () => {
          setError('')
          setStep(step - 1)
        }

  if (uploading)
    return (
      <DemoDocument
        label={uploading}
        onCancel={() => setUploading('')}
        onComplete={fileName => {
          edit('documents', {...form.documents, [uploading]: fileName})
          setUploading('')
        }}
      />
    )

  if (done)
    return (
      <Done
        go={go}
        title={card[1]}
        reference={done.reference}
        note={
          charge
            ? 'We will assess your application and may ask for more information.'
            : 'Your card will be delivered after approval.'
        }
        rows={[
          ['Business', form.business.trim()],
          ['Card', card[1]],
          ['Cardholder', form.cardName.trim()],
          ['Delivery to', addressText],
          ['Status', 'Under review'],
          ['Decision', charge ? 'Within 5 to 7 working days' : 'Within 3 to 5 working days']
        ]}
      />
    )

  const usesForm = step === 1 || step === 2 || step === 3
  return (
    <FlowStep title={businessTitles[step]} back={back} backLabel={step === 0 ? 'Cancel' : 'Back'}>
      <Steps index={step} labels={businessLabels} />
      {step === 0 && (
        <>
          <Choices
            label="Business card type"
            options={businessCards}
            value={form.type}
            onChange={value => edit('type', value)}
          />
          <PreviousApplications kind="business-card" />
        </>
      )}
      {step === 1 && (
        <form id="ap-business-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
          <label>
            Business name
            <input
              autoComplete="organization"
              maxLength={80}
              value={form.business}
              onChange={event => edit('business', event.target.value)}
            />
          </label>
          <label>
            SSM registration number
            <input
              autoComplete="off"
              maxLength={12}
              placeholder="202301012345"
              value={form.registration}
              onChange={event => edit('registration', event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
            />
          </label>
          <Dropdown
            label="Business type"
            value={form.businessType}
            options={businessTypes}
            onChange={value => edit('businessType', value)}
          />
          <Dropdown
            label="Nature of business"
            value={form.industry}
            options={industries}
            onChange={value => edit('industry', value)}
          />
          <Dropdown
            label="Years operating"
            value={form.years}
            options={yearsTrading}
            onChange={value => edit('years', value)}
          />
          <Dropdown
            label="Monthly turnover"
            value={form.turnover}
            options={turnovers}
            onChange={value => edit('turnover', value)}
          />
        </form>
      )}
      {step === 2 && (
        <>
          <YourDetails />
          <form id="ap-business-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
            <Dropdown
              label="Your role in the business"
              value={form.role}
              options={roles}
              onChange={value => edit('role', value)}
            />
            <label>
              Cardholder name
              <input
                autoComplete="off"
                maxLength={22}
                value={form.cardName}
                onChange={event => edit('cardName', event.target.value.toUpperCase().replace(/[^A-Z ]/g, ''))}
              />
            </label>
            <label>
              Company name on card
              <input
                autoComplete="off"
                maxLength={22}
                value={form.company}
                onChange={event => edit('company', event.target.value.toUpperCase().replace(/[^A-Z0-9& ]/g, ''))}
              />
            </label>
            <Dropdown
              label={charge ? 'Requested monthly limit' : 'Monthly spending limit'}
              value={form.limit}
              options={businessLimits}
              onChange={value => edit('limit', value)}
            />
          </form>
        </>
      )}
      {step === 3 && (
        <form id="ap-business-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
          <small>Where should we send the card?</small>
          <label>
            Address line 1
            <input
              autoComplete="address-line1"
              maxLength={100}
              value={address.line1}
              onChange={event => editAddress('line1', event.target.value)}
            />
          </label>
          <label>
            Address line 2 <small>Optional</small>
            <input
              autoComplete="address-line2"
              maxLength={100}
              value={address.line2}
              onChange={event => editAddress('line2', event.target.value)}
            />
          </label>
          <div className="registration-address-locality">
            <label>
              Postcode
              <input
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={5}
                value={address.postcode}
                onChange={event => editAddress('postcode', event.target.value.replace(/\D/g, ''))}
              />
            </label>
            <label>
              City or town
              <input
                autoComplete="address-level2"
                maxLength={60}
                value={address.city}
                onChange={event => editAddress('city', event.target.value)}
              />
            </label>
          </div>
          <Dropdown
            label="State or federal territory"
            value={address.state}
            options={states}
            onChange={value => editAddress('state', value)}
          />
          <button
            type="button"
            className="text-button"
            onClick={() => {
              edit('address', registeredAddress)
            }}>
            Use sample address
          </button>
        </form>
      )}
      {step === 4 && (
        <div className="rw-list">
          {documents.map(name => (
            <button
              type="button"
              className="rw-item rw-item-button"
              key={name}
              onClick={() => {
                setError('')
                setUploading(name)
              }}>
              <span>
                <strong>{name}</strong>
                <small>{form.documents[name] || 'Not attached yet'}</small>
              </span>
              <span className={form.documents[name] ? 'rw-code-small rw-used' : 'rw-code-small'}>
                {form.documents[name] ? 'Attached ✓' : 'Attach'}
              </span>
            </button>
          ))}
        </div>
      )}
      {step === 5 && (
        <>
          <FlowDetails
            rows={[
              ['Card', card[1]],
              ['Business', form.business.trim()],
              ['SSM number', form.registration],
              ['Business type', form.businessType],
              ['Nature of business', form.industry],
              ['Years operating', form.years],
              ['Monthly turnover', form.turnover],
              ['Your role', form.role],
              ['Cardholder', form.cardName.trim()],
              ['Company on card', form.company.trim()],
              [charge ? 'Requested limit' : 'Spending limit', form.limit],
              ['Delivery to', addressText],
              ['Documents', documents.length + ' attached'],
              ['Card fee', feeLabel]
            ]}
          />
          <label className="check">
            <input type="checkbox" checked={form.agree} onChange={event => edit('agree', event.target.checked)} />{' '}
            {charge
              ? 'I accept the charge card terms, the annual fee, and paying the full balance every month'
              : 'I accept the business debit card terms and the RM 20.00 card fee'}
          </label>
          <label className="check">
            <input type="checkbox" checked={form.consent} onChange={event => edit('consent', event.target.checked)} /> I
            am authorised to apply for this business and agree to business and credit checks
          </label>
        </>
      )}
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
      <Button
        type={usesForm ? 'submit' : 'button'}
        form={usesForm ? 'ap-business-form' : undefined}
        onClick={usesForm ? undefined : next}>
        {step === 5 ? 'Submit application' : 'Continue'}
      </Button>
    </FlowStep>
  )
}
