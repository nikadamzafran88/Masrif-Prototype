import {sampleName, accountEnding} from '../../lib/sampleUser.js'
import {Fragment, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {createPortal} from 'react-dom'
import {extraRecipients, money, parseAmount, savedRecipients} from '../../lib/demo'
import {Button, Icon} from '../../components/ui'
import {BankLogo} from '../../components/BankLogo'
import {Dropdown} from '../../components/Dropdown'
import {QrScanner} from '../../components/QrScanner'
import {dataUrlBytes, isNativeApp, saveFile} from '../../lib/saveFile'
import {cashierCode, receiveCode, usePaymentCode} from '../../lib/paymentCodes'

import {PinSheet} from '../../components/PinSheet'
import {biometricKey} from '../profile/profileDemo'
import {processPayment} from '../../lib/processPayment'
import {Skeleton} from '../../components/Skeleton'

const payActions = [
  ['Scan to pay', 'scan', 'Pay by scanning a QR code'],
  ['My QR code', 'receive', 'Receive funds from others'],
  ['Pay at cashier', 'code', 'Present your code at the counter'],
  ['Transfer', 'transfer', 'Transfer funds to a bank account'],
  ['Saved recipients', 'recipients', 'Manage your frequent payees']
]
const merchant = 'Campus Bookshop'

export function PayViews({account, path, go, balance, newTransfer, onPayment, dark = false}) {
  if (path === '/pay')
    return (
      <div className="stack pay-actions">
        {payActions.map(([label, target, about], index) => (
          <button
            className="mode"
            style={{'--pay-action-order': index}}
            key={target}
            onClick={target === 'transfer' ? newTransfer : () => go('/pay/' + target)}>
            <span className="pay-action-icon">
              {target === 'scan' ? (
                <Icon name="scan" size={28} />
              ) : (
                <img
                  src={'/pay/' + (target === 'receive' ? 'myqr' : target === 'code' ? 'cashier' : target) + '.png'}
                  width="28"
                  height="28"
                  alt=""
                />
              )}
            </span>
            <span className="pay-action-text">
              <strong>{label}</strong>
              <small>{about}</small>
            </span>
            <Icon name="chevron" size={18} />
          </button>
        ))}
      </div>
    )
  if (path === '/pay/scan') return <ScanPayment balance={balance} go={go} onPayment={onPayment} />
  if (path === '/pay/receive') return <ReceiveMoney dark={dark} account={account} go={go} />
  if (path === '/pay/code') return <CashierCode onPayment={onPayment} go={go} />
  if (path === '/pay/recipients') return <Recipients newTransfer={newTransfer} />
  return (
    <div className="stack">
      <p className="notice">This Pay screen is unavailable.</p>
      <Button onClick={() => go('/pay')}>Return to Pay</Button>
    </div>
  )
}

/* One switch for the three QR screens, always in the same place at the bottom. */
const payModes = [
  ['Scan', '/pay/scan'],
  ['Receive', '/pay/receive'],
  ['Cashier code', '/pay/code']
]
function PayModes({current, go}) {
  return (
    <div className="segments pay-modes" role="group" aria-label="QR screens">
      {payModes.map(([label, target]) => (
        <button
          type="button"
          key={target}
          aria-pressed={current === target}
          onClick={() => {
            if (current !== target) go(target, true, '', null)
          }}>
          {label}
        </button>
      ))}
    </div>
  )
}
/* The same switch on the ordinary pages, docked over the app where the scanner's sheet sits. */
function PayModeDock({current, go}) {
  const anchor = useRef(null)
  const [host, setHost] = useState(null)
  useLayoutEffect(() => {
    setHost(anchor.current?.closest('.app') ?? null)
  }, [])
  return (
    <span ref={anchor}>
      {host &&
        createPortal(
          <div className="pay-dock">
            <PayModes current={current} go={go} />
          </div>,
          host
        )}
    </span>
  )
}

export function PaymentAmount({value, change, balance}) {
  return (
    <div className="stack payment-amount">
      <label className="payment-amount-entry">
        <span>Amount</span>
        <span className="amount-value">
          <b aria-hidden="true">RM</b>
          <input
            aria-label="Amount in MYR"
            inputMode="none"
            autoComplete="off"
            value={value}
            onChange={event => {
              const next = event.target.value
              if (/^\d{0,8}(\.\d{0,2})?$/.test(next)) change(next.startsWith('.') ? '0' + next : next)
            }}
            placeholder="0.00"
          />
        </span>
      </label>
      {balance !== undefined && (
        <div className="scan-available">
          <span>Available balance</span>
          <strong>{money(balance)}</strong>
        </div>
      )}
      <div className="keypad" aria-label="Amount keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'Del'].map(key => (
          <button
            type="button"
            key={key}
            aria-label={key === 'Del' ? 'Delete digit' : key}
            onClick={() => {
              if (key === 'Del') {
                change(value.slice(0, -1))
                return
              }
              const next = key === '.' && !value ? '0.' : value + key
              if (/^\d{1,8}(\.\d{0,2})?$/.test(next)) change(next)
            }}>
            {key}
          </button>
        ))}
      </div>
    </div>
  )
}

/* Transfers are confirmed with the app PIN. A scanned QR payment only needs approving in the app. */
export function PaymentApproval({name, amount, onSubmit, onCancel, onEdit, rows, transfer = false}) {
  const [status, setStatus] = useState('Successful')
  const submitted = useRef(false)
  function approve() {
    if (submitted.current) return
    submitted.current = true
    processPayment({amount, name, status, records: true, kind: transfer ? 'transfer' : 'payment'}, onSubmit)
  }
  const outcome = (
    <Dropdown
      className="payment-demo-choice"
      label="Demo outcome"
      value={status}
      onChange={setStatus}
      options={[
        {value: 'Successful', label: 'Preview success'},
        {value: 'Pending', label: 'Preview pending'},
        {value: 'Failed', label: 'Preview failure'}
      ]}
    />
  )
  if (transfer)
    return (
      <section className="stack payment-approval">
        <PaymentSummary label="Verify your transfer" name={name} amount={amount} />
        <PinSheet
          heading="Confirm transfer"
          description={'Enter your PIN to send ' + money(amount) + ' to ' + name + '.'}
          onSuccess={approve}
          onClose={onCancel}
          onBiometric={localStorage.getItem(biometricKey) === 'true' ? approve : undefined}
          footer={outcome}
        />
      </section>
    )
  return (
    <section className="stack payment-approval">
      <PaymentSummary label="Approve this payment" name={name} amount={amount} />
      <dl className="details payment-breakdown">
        {rows.map(([label, value]) => (
          <Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
      {outcome}
      <Button onClick={approve}>Approve</Button>
      <Button kind="secondary" onClick={onCancel}>
        Reject
      </Button>
      <button type="button" className="text-button" onClick={onEdit}>
        Edit amount
      </button>
    </section>
  )
}

function ScanPayment({balance, go, onPayment}) {
  const [stage, setStage] = useState('scan')
  const [value, setValue] = useState('')
  const [payee, setPayee] = useState(merchant)
  const id = useRef(null)
  const amount = parseAmount(value)
  const valid = amount > 0 && amount <= balance
  const [shown, setShown] = useState(false)
  const footer = (
    <>
      <PayModes current="/pay/scan" go={go} />
      <div className="qr-account">
        <span className="tile-icon">
          <Icon name="account" size={18} />
        </span>
        <span>
          <strong>Pay from Savings account</strong>
          <small>{shown ? money(balance) : 'RM ••••••'}</small>
        </span>
        <button
          type="button"
          aria-pressed={shown}
          aria-label={shown ? 'Hide balance' : 'Show balance'}
          onClick={() => setShown(!shown)}>
          <Icon name={shown ? 'eyeOff' : 'eye'} size={20} />
        </button>
      </div>
    </>
  )
  if (stage === 'scan')
    return (
      <QrScanner
        full
        autoStart
        footer={footer}
        onClose={() => (history.state?.from ? history.back() : go('/pay', true))}
        merchant={merchant}
        onContinue={({name, amount: requested}) => {
          setPayee(name)
          setValue(requested ? (requested / 100).toFixed(2) : '')
          setStage('amount')
        }}
      />
    )
  if (stage === 'amount')
    return (
      <form
        className="stack scan-amount"
        onSubmit={event => {
          event.preventDefault()
          if (valid) setStage('approve')
        }}>
        <div className="payment-recipient scan-recipient">
          <span className="tile-icon">
            <Icon name="account" />
          </span>
          <div>
            <small>Paying to</small>
            <h2>{payee}</h2>
          </div>
        </div>
        <PaymentAmount value={value} change={setValue} balance={balance} />
        {amount > balance && <p className="notice">Amount exceeds the available demo balance.</p>}
        <Button disabled={!valid}>Continue</Button>
        <Button type="button" kind="secondary" onClick={() => setStage('scan')}>
          Back to scan
        </Button>
      </form>
    )
  return (
    <PaymentApproval
      name={payee}
      amount={amount}
      rows={[
        ['Fee', money(0)],
        ['From', 'Atlas ••' + accountEnding],
        ['Date', 'Today · Demo']
      ]}
      onEdit={() => setStage('amount')}
      onCancel={() => go('/pay')}
      onSubmit={status => {
        if (id.current) return
        id.current = crypto.randomUUID()
        onPayment(id.current, amount, status, payee)
      }}
    />
  )
}

function ReceiveMoney({dark, account, go}) {
  const ending = account?.number.slice(-4) || accountEnding
  const [view, setView] = useState('code')
  const [amount, setAmount] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [custom, setCustom] = useState('')
  const generated = usePaymentCode(receiveCode(amount))
  function change(value) {
    setAmount(value)
    setView('code')
  }
  const card =
    'SKEB demo receiving code\n' +
    sampleName +
    ' · ATLAS •••• ' +
    ending +
    '\n' +
    (amount ? money(amount) : 'Open amount') +
    '\nDemo only. No money will move.'
  async function share() {
    try {
      const bytes = dataUrlBytes(generated.image)
      if (isNativeApp()) {
        await saveFile(bytes, 'skeb-demo-receive.png', 'image/png', {text: card})
        return
      }
      const file = new File([bytes], 'skeb-demo-receive.png', {type: 'image/png'})
      if (navigator.canShare?.({files: [file]}))
        await navigator.share({title: 'SKEB demo receiving QR', text: card, files: [file]})
      else {
        await navigator.clipboard.writeText(card)
        setFeedback('Demo details copied. Use Save demo QR for the scannable image.')
      }
    } catch (error) {
      if (error.name !== 'AbortError') setFeedback('Sharing is unavailable. You can save the demo QR instead.')
    }
  }
  const code = (
    <div className="result-card demo-code receive-card">
      <div className="receive-brand-box">
        <img
          className="receive-brand-logo"
          src={dark ? '/brand/skeb-white.png' : '/brand/skeb-navy.png'}
          width="96"
          height="41"
          alt="SKEB"
        />
      </div>
      <div className="receive-account">
        <strong>{sampleName}</strong>
        <small>
          {amount
            ? 'Requested amount · ' + money(amount)
            : (account?.student ? 'ATLAS student account •••• ' : 'ATLAS account •••• ') + ending}
        </small>
      </div>
      <PaymentCodeDisplay result={generated} label="SKEB demo receiving QR code" />
      <small>DEMO CODE · No money will move</small>
    </div>
  )
  if (view === 'amount')
    return (
      <div className="stack pay-amount-presets">
        <h2>Set amount</h2>
        <div className="module-panel">
          <strong>{sampleName}</strong>
          <small>{'ATLAS account •••• ' + accountEnding}</small>
        </div>
        <h3>Select amount (MYR)</h3>
        <div className="preset-options">
          {[1000, 2500, 5000].map(value => (
            <Button kind="secondary" key={value} onClick={() => change(value)}>
              {money(value)}
            </Button>
          ))}
        </div>
        <form
          className="stack"
          onSubmit={event => {
            event.preventDefault()
            if (parseAmount(custom)) change(parseAmount(custom))
          }}>
          <label>
            Custom amount (MYR)
            <input
              inputMode="decimal"
              value={custom}
              onChange={event => setCustom(event.target.value)}
              placeholder="0.00"
            />
          </label>
          <Button type="submit" disabled={!parseAmount(custom)}>
            Update QR amount
          </Button>
        </form>
        <Button kind="secondary" onClick={() => change(0)}>
          Receive without an amount
        </Button>
        <Button kind="secondary" onClick={() => setView('code')}>
          Cancel
        </Button>
      </div>
    )
  if (view === 'share')
    return (
      <div className="stack payment-code-layout">
        <h2>Share demo QR</h2>
        {code}
        <Button onClick={share} disabled={!generated?.image}>
          Share QR
        </Button>
        {generated?.image &&
          (isNativeApp() ? (
            <Button
              kind="secondary"
              onClick={() =>
                saveFile(dataUrlBytes(generated.image), 'skeb-demo-receive.png', 'image/png').catch(() =>
                  setFeedback('The QR image could not be saved.')
                )
              }>
              Save demo QR
            </Button>
          ) : (
            <a className="button secondary pay-download" href={generated.image} download="skeb-demo-receive.png">
              Save demo QR
            </a>
          ))}
        <Button kind="secondary" onClick={() => setView('code')}>
          Back to Receive
        </Button>
        {feedback && (
          <p className="notice" role="status">
            {feedback}
          </p>
        )}
      </div>
    )
  return (
    <div className="stack payment-code-layout">
      <p>Share your QR to receive money.</p>
      {code}
      <Button onClick={() => (amount ? change(0) : setView('amount'))}>{amount ? 'Clear amount' : 'Set amount'}</Button>
      <Button kind="secondary" onClick={() => setView('share')}>
        Save / share preview
      </Button>
      <PayModeDock current="/pay/receive" go={go} />
    </div>
  )
}

function CashierCode({onPayment, go}) {
  const [expiry, setExpiry] = useState(() => Date.now() + 60000)
  const [now, setNow] = useState(() => Date.now())
  const previewed = useRef(false)
  const remaining = Math.max(0, Math.ceil((expiry - now) / 1000))
  const generated = usePaymentCode(remaining ? cashierCode(expiry) : '', 'MD-' + expiry)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  if (!remaining)
    return (
      <div className="stack">
        <div className="result-card">
          <h2>Your code has expired</h2>
          <p>Generate a fresh code when you are ready to pay.</p>
        </div>
        <div className="module-panel">
          <h3>What happens next</h3>
          <p>Ask the cashier to scan the new code.</p>
        </div>
        <Button
          onClick={() => {
            const time = Date.now()
            setNow(time)
            setExpiry(time + 60000)
          }}>
          Generate new code
        </Button>
      </div>
    )
  return (
    <div className="stack payment-code-layout">
      <p>Let the cashier scan your payment code.</p>
      <div className="result-card demo-code cashier-card">
        <span className="pay-code-label">
          <Icon name="scan" size={16} /> Cashier code
        </span>
        <strong>{'ATLAS •••• ' + accountEnding}</strong>
        <small>Show only when you are ready to pay</small>
        <PaymentCodeDisplay result={generated} label="Demo cashier QR code" />
        <small>DEMO CODE · No money will move</small>
        <div className="code-expiry">
          <small>Expires in {remaining}s</small>
          <progress aria-label="Time left before code expiry" value={remaining} max={60} />
        </div>
      </div>
      <Button
        onClick={() => {
          if (previewed.current || Date.now() >= expiry) return
          previewed.current = true
          processPayment({amount: 2500, name: merchant, records: true}, result =>
            onPayment(crypto.randomUUID(), 2500, result)
          )
        }}>
        Preview successful payment
      </Button>
      <Button kind="secondary" onClick={() => setExpiry(0)}>
        Preview code expiry
      </Button>
      <PayModeDock current="/pay/code" go={go} />
    </div>
  )
}

function PaymentCodeDisplay({result, label}) {
  return (
    <div className="payment-code-frame code-outline generated-code">
      {result?.image ? (
        <img className="generated-qr" src={result.image} width="200" height="200" alt={label} />
      ) : result?.error ? (
        <p role="status">Unable to generate a demo code.</p>
      ) : (
        <div className="code-loading" role="status">
          <span className="loading-label">Preparing demo code</span>
          <Skeleton className="qr-skeleton" />
        </div>
      )}
      {result?.bars && <img className="generated-barcode" src={result.bars} alt="Demo cashier barcode" />}
    </div>
  )
}

function Recipients({newTransfer}) {
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('masrif-demo-recipients'))
      return Array.isArray(stored)
        ? extraRecipients.filter(item => stored.some(row => row?.account === item.account))
        : []
    } catch {
      return []
    }
  })
  const matches = [...savedRecipients, ...added].filter(item =>
    (item.name + ' ' + item.bank + ' ' + item.account.slice(-4)).toLowerCase().includes(query.trim().toLowerCase())
  )
  return (
    <div className="stack">
      <input
        aria-label="Search recipients"
        type="search"
        placeholder="Search recipients"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      {matches.map(item => (
        <button className="module-row profile-row saved-recipient" key={item.account} onClick={() => newTransfer(item)}>
          <BankLogo bank={item.bank} />
          <span>
            <strong>{item.name}</strong>
            <small>
              {item.bank} ••{item.account.slice(-4)}
            </small>
          </span>
          <Icon name="arrow" size={18} />
        </button>
      ))}
      {!matches.length && <p role="status">No saved recipients match your search.</p>}
      {adding ? (
        <section className="stack">
          <h2>Choose a demo recipient</h2>
          {extraRecipients
            .filter(item => !added.some(row => row.account === item.account))
            .map(item => (
              <Button
                kind="secondary"
                key={item.account}
                onClick={() => {
                  const next = [...added, item]
                  setAdded(next)
                  localStorage.setItem('masrif-demo-recipients', JSON.stringify(next))
                  setAdding(false)
                  setQuery('')
                }}>
                <span className="selected-bank-name">
                  <BankLogo bank={item.bank} />
                  {item.name} · {item.bank}
                </span>
              </Button>
            ))}
          <Button kind="secondary" onClick={() => setAdding(false)}>
            Cancel
          </Button>
        </section>
      ) : (
        <Button onClick={() => setAdding(true)} disabled={added.length >= extraRecipients.length}>
          Add recipient
        </Button>
      )}
    </div>
  )
}

export function PaymentSummary({label, name, amount}) {
  return (
    <div className="payment-summary">
      <small>{label}</small>
      <strong className="payment-total">{money(amount)}</strong>
      <span>To {name}</span>
    </div>
  )
}
