/* Any flow can ask for the processing screen. It shows over the app, then runs `then`,
   which records the payment and moves to the result. */
let listener = null
let funds = () => Infinity

export function onPaymentRequest(next) {
  listener = next
  return () => {
    if (listener === next) listener = null
  }
}

/* The app says how much money can be spent right now. */
export function setFunds(read) {
  funds = read
}

/* The result shown, and whether `then` may run.
   `records`: the flow writes failed attempts too, so it always runs and is given the result.
   `ownMoney`: paid from somewhere other than the main account, or money coming in. */
export function paymentOutcome({amount, status = 'Successful', records = false, ownMoney = false}) {
  const short = !ownMoney && status === 'Successful' && amount > funds()
  const result = short ? 'Failed' : status
  return {result, run: records || result === 'Successful'}
}

export function processPayment(details, then, otherwise) {
  if (listener) return listener({...details, then, otherwise})
  const {result, run} = paymentOutcome(details)
  if (run) then(result)
  else otherwise?.()
}
