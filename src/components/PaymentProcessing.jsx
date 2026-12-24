import {useCallback, useEffect, useRef, useState} from 'react'
import {money} from '../lib/demo'
import {onPaymentRequest, paymentOutcome} from '../lib/processPayment'
import './PaymentProcessing.css'

const waitTime = 1800,
  resultTime = 1100

const words = {
  payment: {
    busy: 'Processing payment',
    Successful: 'Payment successful',
    Pending: 'Payment pending',
    Failed: 'Payment failed'
  },
  transfer: {
    busy: 'Processing transfer',
    Successful: 'Transfer successful',
    Pending: 'Transfer pending',
    Failed: 'Transfer failed'
  },
  topup: {
    busy: 'Processing top-up',
    Successful: 'Top-up successful',
    Pending: 'Top-up pending',
    Failed: 'Top-up failed'
  }
}

const marks = {Successful: 'M42 61l12 12 24-26', Pending: 'M60 42v19l13 8', Failed: 'M46 46l28 28M74 46L46 74'}

function Ring({done, status}) {
  return (
    <svg className="pay-ring" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      {!done ? (
        <g>
          <circle className="pay-ring-track" cx="60" cy="60" r="42" />
          <g className="pay-ring-comet">
            <circle cx="60" cy="60" r="42" opacity=".15" strokeDasharray="150 114" />
            <circle cx="60" cy="60" r="42" opacity=".35" strokeDasharray="90 174" strokeDashoffset="-60" />
            <circle cx="60" cy="60" r="42" strokeDasharray="40 224" strokeDashoffset="-110" />
          </g>
        </g>
      ) : (
        <>
          <g className="pay-ring-pop">
            <circle className="pay-ring-disc" cx="60" cy="60" r="45" />
            <path className="pay-ring-mark" d={marks[status]} pathLength="1" />
          </g>
          {status === 'Successful' && (
            <path
              className="pay-ring-burst"
              d="M60 8V3M60 112v5M8 60H3M112 60h5M23 23l-4-4M97 23l4-4M23 97l-4 4M97 97l4 4"
            />
          )}
        </>
      )}
    </svg>
  )
}

/* Comet ring while the payment is processing, then a solid circle with the outcome. */
export function PaymentProcessing({amount, name, status, records, ownMoney, kind = 'payment', onDone}) {
  const [done, setDone] = useState(false)
  const [outcome] = useState(() => paymentOutcome({amount, status, records, ownMoney}))
  const finish = useRef(onDone)
  useEffect(() => {
    finish.current = onDone
  })
  useEffect(() => {
    const first = setTimeout(() => setDone(true), waitTime)
    const second = setTimeout(() => finish.current(outcome), waitTime + resultTime)
    return () => {
      clearTimeout(first)
      clearTimeout(second)
    }
  }, [outcome])
  // Nothing behind it can be tapped or typed into while the money is moving.
  const screen = useCallback(node => {
    if (!node) return
    const behind = [...node.parentElement.children].filter(child => child !== node && !child.inert)
    behind.forEach(child => {
      child.inert = true
    })
    node.focus()
    return () =>
      behind.forEach(child => {
        child.inert = false
      })
  }, [])
  return (
    <div className="pay-run" data-status={done ? outcome.result : 'busy'} tabIndex={-1} ref={screen}>
      <div role="status">
        <Ring done={done} status={outcome.result} />
        <h2>{done ? words[kind][outcome.result] : words[kind].busy}</h2>
      </div>
      <strong>{money(amount)}</strong>
      <p>{name}</p>
      {!done && <small>Please do not close the app.</small>}
    </div>
  )
}

/* Sits once inside the app, for the flows that call processPayment. */
export function PaymentProcessingHost() {
  const [request, setRequest] = useState(null)
  const busy = useRef(false)
  useEffect(
    () =>
      onPaymentRequest(next => {
        if (busy.current) return
        busy.current = true
        setRequest(next)
      }),
    []
  )
  if (!request) return null
  return (
    <PaymentProcessing
      {...request}
      onDone={({result, run}) => {
        busy.current = false
        setRequest(null)
        if (run) request.then(result)
        else request.otherwise?.()
      }}
    />
  )
}
