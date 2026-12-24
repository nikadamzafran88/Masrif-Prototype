import {useState} from 'react'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {FlowDetails} from '../../components/FeatureFlow'
import {Page} from '../market/parts'
import {today} from '../../lib/demo'
import {states} from '../../lib/malaysia'
import {Row, Rows} from '../native'
import {eligibilityOptions, indicativeResult} from './data'

const outcomes = {
  likely: [
    'You may qualify',
    'Your answers suggest you could be eligible for zakat assistance. A referral is the next step.'
  ],
  possible: [
    'You might qualify',
    'Your situation is close to the usual guidelines. The authority can look at the full picture.'
  ],
  unlikely: [
    'You may not qualify',
    'Your answers are above the usual guidelines. Other support may still help, and you can still ask.'
  ]
}

/* Zakat eligibility check and referral. The result is a guide only: the zakat authority decides. */
export function Eligibility({
  go,
  back,
  backTo = 'SKEB Islamic',
  slug = 'islamic',
  className = 'isl',
  store,
  saveReferral
}) {
  const [page, setPage] = useState('questions')
  const [answers, setAnswers] = useState({income: '', household: '', situation: '', state: ''})
  const [contact, setContact] = useState({mobile: '+60 10 000 0000', note: '', consent: false})
  const [error, setError] = useState('')
  const [sent, setSent] = useState(null)
  const result = indicativeResult(answers)
  const edit = (field, value) => {
    setAnswers({...answers, [field]: value})
    setError('')
  }

  function check(event) {
    event?.preventDefault()
    if (!(answers.income && answers.household && answers.situation && answers.state)) {
      setError('Choose an option for every question.')
      return
    }
    setPage('result')
  }

  function send(event) {
    event.preventDefault()
    if (!/^\+?60?1\d{8,9}$|^01\d{8,9}$/.test(contact.mobile.replace(/[\s-]/g, ''))) {
      setError('Enter a Malaysian mobile number.')
      return
    }
    if (!contact.consent) {
      setError('Tick the box to share your details with the authority.')
      return
    }
    const entry = {
      reference: 'ZR-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      state: answers.state,
      date: today(),
      status: 'Sent to authority'
    }
    saveReferral(entry)
    setSent(entry)
    setPage('done')
  }

  const screen = (title, onBack, children) => (
    <Page slug={slug} className={className} go={go} title={title} back={onBack}>
      {children}
    </Page>
  )

  if (page === 'done')
    return screen(
      'Referral sent',
      back,
      <>
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>We have sent your details</h3>
          <p>The zakat authority for {sent.state} will contact you. This is not an approval.</p>
          <strong className="rw-code">{sent.reference}</strong>
        </div>
        <FlowDetails
          rows={[
            ['Status', sent.status],
            ['Reply expected', 'Within 7 working days'],
            ['Contact number', contact.mobile]
          ]}
        />
        <Button onClick={back}>Back to {backTo}</Button>
      </>
    )

  if (page === 'referral')
    return screen(
      'Ask for help',
      () => {
        setError('')
        setPage('result')
      },
      <>
        <p className="rw-note">
          We pass your answers and contact number to the authority for {answers.state}. They decide and reply to you.
        </p>
        <form id="isl-referral" className="module-panel registration-form-card" onSubmit={send} noValidate>
          <label>
            Mobile number
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={16}
              value={contact.mobile}
              onChange={event => {
                setContact({...contact, mobile: event.target.value})
                setError('')
              }}
            />
          </label>
          <label>
            Anything the authority should know <small>Optional</small>
            <input
              autoComplete="off"
              maxLength={140}
              value={contact.note}
              onChange={event => setContact({...contact, note: event.target.value})}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={contact.consent}
              onChange={event => {
                setContact({...contact, consent: event.target.checked})
                setError('')
              }}
            />{' '}
            I agree to share my answers and number with the zakat authority
          </label>
        </form>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" form="isl-referral">
          Send referral
        </Button>
      </>
    )

  if (page === 'result') {
    const [title, text] = outcomes[result] || outcomes.unlikely
    return screen(
      'Your result',
      () => setPage('questions'),
      <>
        <div className="module-panel isl-result" data-result={result}>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
        <p className="rw-note">
          This is a guide based on your answers. Only the zakat authority can decide who receives zakat.
        </p>
        <Button onClick={() => setPage('referral')}>Ask the zakat authority</Button>
        <Button kind="secondary" onClick={() => setPage('questions')}>
          Change answers
        </Button>
      </>
    )
  }

  return screen(
    'Zakat eligibility',
    back,
    <>
      <p className="rw-note">Four quick questions. We do not save your answers unless you send a referral.</p>
      <form id="isl-eligibility" className="module-panel registration-form-card" onSubmit={check} noValidate>
        <Dropdown
          label="Monthly household income"
          value={answers.income}
          options={eligibilityOptions.income}
          onChange={value => edit('income', value)}
        />
        <Dropdown
          label="People in your household"
          value={answers.household}
          options={eligibilityOptions.household}
          onChange={value => edit('household', value)}
        />
        <Dropdown
          label="Your situation"
          value={answers.situation}
          options={eligibilityOptions.situation}
          onChange={value => edit('situation', value)}
        />
        <Dropdown
          label="State you live in"
          value={answers.state}
          options={states}
          onChange={value => edit('state', value)}
        />
      </form>
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" form="isl-eligibility">
        See my result
      </Button>
      {store.referrals.length > 0 && (
        <section className="rw-section">
          <h2>Your referrals</h2>
          <Rows label="Referrals">
            {store.referrals.map(item => (
              <Row
                key={item.reference}
                icon="mail"
                title={item.reference}
                sub={item.state + ' · ' + item.date}
                chip={item.status}
              />
            ))}
          </Rows>
        </section>
      )}
    </>
  )
}
