import {alertsOn} from '../profile/alerts'
import {useState} from 'react'
import {Button, Icon} from '../../components/ui'
import {FlowDetails, FlowStep} from '../../components/FeatureFlow'
import {readDemo} from '../../lib/demoStorage'
import {addDemoAlert} from '../profile/profileDemo'
import {money, parseAmount, today} from '../../lib/demo'
import {savingKey, savingStart} from './rewardsData'
import './Rewards.css'

const withdraw = {
  title: 'Withdraw',
  to: 'Linked bank account •••• 3345',
  label: 'Withdrawal to bank account',
  detail: 'Linked bank account •••• 3345',
  note: 'Withdrawals to your linked bank account arrive within one working day.'
}

/* Saving account: balance, move money out, and recent activity. */
export function Saving({go}) {
  const [page, setPage] = useState('home')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [hidden, setHidden] = useState(false)
  const [data, setData] = useState(() => readDemo(savingKey, savingStart))
  const save = next => {
    localStorage.setItem(savingKey, JSON.stringify(next))
    setData(next)
  }
  const amount = parseAmount(text.trim())
  const current = withdraw

  function start() {
    setText('')
    setError('')
    setPage('form')
  }

  function review(event) {
    event.preventDefault()
    if (amount <= 0) {
      setError('Enter an amount to continue.')
      return
    }
    if (amount > data.balance) {
      setError('That is more than your saving balance of ' + money(data.balance) + '.')
      return
    }
    setError('')
    setPage('confirm')
  }

  function confirm() {
    const entry = {
      id: 's' + crypto.randomUUID().slice(0, 8),
      title: current.label,
      detail: today() + ' · ' + current.detail,
      amount: -amount
    }
    save({...data, balance: data.balance - amount, activity: [entry, ...data.activity]})
    if (alertsOn()) addDemoAlert('Updates', 'Saving withdrawn', money(amount) + ' · ' + current.detail)
    setPage('done')
  }

  if (page === 'form')
    return (
      <FlowStep title={current.title} back={() => setPage('home')} backLabel="Cancel">
        <div className="module-panel rw-delivery-item">
          <span className="tile-icon">
            <Icon name="rocket" size={20} />
          </span>
          <span>
            <strong>Saving account</strong>
            <small>Available {money(data.balance)}</small>
          </span>
        </div>
        <form id="saving-form" className="module-panel registration-form-card" onSubmit={review} noValidate>
          <label>
            Amount (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={11}
              value={text}
              onChange={event => {
                setText(event.target.value)
                setError('')
              }}
            />
          </label>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setText((data.balance / 100).toFixed(2))
              setError('')
            }}>
            Use full balance
          </button>
          {error && (
            <p className="notice passcode-error" role="alert">
              {error}
            </p>
          )}
        </form>
        <FlowDetails
          rows={[
            ['To', current.to],
            ['Fee', 'No fee']
          ]}
        />
        <Button type="submit" form="saving-form">
          Review
        </Button>
      </FlowStep>
    )

  if (page === 'confirm')
    return (
      <FlowStep title="Check the details" back={() => setPage('form')} backLabel="Back">
        <FlowDetails
          rows={[
            ['Amount', money(amount)],
            ['From', 'Saving account'],
            ['To', current.to],
            ['Fee', 'No fee'],
            ['Saving balance after', money(data.balance - amount)]
          ]}
        />
        <p className="rw-note">{current.note}</p>
        <Button onClick={confirm}>Confirm withdrawal</Button>
      </FlowStep>
    )

  if (page === 'done')
    return (
      <FlowStep title="Withdrawal complete">
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>Withdrawal requested</h3>
          <p>
            {money(amount)} to {current.to}. Your saving balance is now {money(data.balance)}.
          </p>
        </div>
        <Button onClick={() => setPage('home')}>Done</Button>
      </FlowStep>
    )

  return (
    <div className="module-flow rw">
      <section className="rw-hero" aria-label="Saving account balance">
        <small>Saving account</small>
        <strong className="rw-hero-value">
          {hidden ? 'RM ••••••' : money(data.balance)}
          <button
            className="saving-eye"
            aria-label={hidden ? 'Show saving balance' : 'Hide saving balance'}
            aria-pressed={hidden}
            onClick={() => setHidden(!hidden)}>
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={20} />
          </button>
        </strong>
        <span className="rw-hero-sub">Account •••• 7788</span>
        <div className="saving-actions">
          <Button onClick={start} disabled={data.balance <= 0}>
            Withdraw
          </Button>
        </div>
      </section>
      <section className="rw-section">
        <h2>Recent activity</h2>
        {data.activity.length === 0 ? (
          <p className="rw-note">No activity yet.</p>
        ) : (
          <div className="rw-list">
            {data.activity.map(item => (
              <div className="rw-item" key={item.id}>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </span>
                <b className={item.amount < 0 ? 'rw-neg' : 'rw-pos'}>
                  {item.amount < 0 ? '−' : '+'}
                  {money(Math.abs(item.amount))}
                </b>
              </div>
            ))}
          </div>
        )}
      </section>
      <Button kind="secondary" onClick={() => go('/home')}>
        Back to home
      </Button>
    </div>
  )
}
