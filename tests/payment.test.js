import test from 'node:test'
import assert from 'node:assert/strict'
import {paymentOutcome, processPayment, setFunds} from '../src/lib/processPayment.js'

setFunds(() => 1000)

test('a payment within the balance succeeds and is carried out', () => {
  assert.deepEqual(paymentOutcome({amount: 1000}), {result: 'Successful', run: true})
})

test('a payment over the balance fails and is not carried out', () => {
  assert.deepEqual(paymentOutcome({amount: 1001}), {result: 'Failed', run: false})
  let paid = false,
    refused = false
  processPayment(
    {amount: 5000},
    () => {
      paid = true
    },
    () => {
      refused = true
    }
  )
  assert.equal(paid, false)
  assert.equal(refused, true)
})

test('flows that record failures still run and are told the result', () => {
  assert.deepEqual(paymentOutcome({amount: 5000, records: true}), {result: 'Failed', run: true})
  assert.deepEqual(paymentOutcome({amount: 5000, records: true, status: 'Pending'}), {result: 'Pending', run: true})
})

test('money coming in or from another wallet ignores the main balance', () => {
  assert.deepEqual(paymentOutcome({amount: 5000, ownMoney: true}), {result: 'Successful', run: true})
})
