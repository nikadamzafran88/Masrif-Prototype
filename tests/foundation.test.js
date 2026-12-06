import test from 'node:test'
import assert from 'node:assert/strict'
import { canSee, visibleModules, visibleCards, isRole, roleName, defaultRole } from '../src/roles.js'
import { canPay, balanceReason, rm } from '../src/payments.js'
import { createBus } from '../src/events.js'
import { checkPayment, planAllowance } from '../src/modules/family/service.js'

const registry = [['Islamic', '', 'heart', 'islamic'], ['Family', '', 'user', 'family'], ['Market', '', 'bag', 'market'], ['New', '', 'x', 'unlisted']]

test('roles: only known roles are accepted', () => {
  assert.ok(isRole('student') && isRole('parent') && isRole('merchant'))
  assert.ok(!isRole('admin') && !isRole(null))
  assert.equal(defaultRole, 'student')
  assert.equal(roleName('nope'), 'Student')
})

test('roles: a merchant does not see Family, a parent and a student do', () => {
  assert.equal(canSee('merchant', 'family'), false)
  assert.equal(canSee('parent', 'family'), true)
  assert.equal(canSee('student', 'family'), true)
  assert.deepEqual(visibleModules(registry, 'merchant').map(row => row[3]), ['islamic', 'market', 'unlisted'])
})

test('roles: a module that is not in the table is visible to everyone', () => {
  assert.equal(canSee('merchant', 'unlisted'), true)
})

test('roles: explore cards filter by module path and keep non-module links', () => {
  const cards = [['A', '', '', '/modules/family'], ['B', '', '', '/apply/card'], ['C', '', '', '/modules/market']]
  assert.deepEqual(visibleCards(cards, 'merchant').map(card => card[0]), ['B', 'C'])
})

test('payments: refuses zero, negative and not-a-number amounts', () => {
  for (const amount of [0, -5, NaN, undefined]) assert.equal(canPay({amount, balance: 1000}).code, 'amount')
})

test('payments: refuses more than the balance, allows exactly the balance', () => {
  const over = canPay({amount: 1001, balance: 1000})
  assert.equal(over.ok, false)
  assert.equal(over.reason, balanceReason(1000))
  assert.equal(canPay({amount: 1000, balance: 1000}).ok, true)
})

test('payments: extra rules run after the balance check and the first reason wins', () => {
  const calls = []
  const result = canPay({amount: 100, balance: 1000, rules: [() => { calls.push(1); return '' }, () => { calls.push(2); return 'Over the daily limit.' }, () => { calls.push(3); return 'never' }]})
  assert.deepEqual(result, {ok: false, code: 'rule', reason: 'Over the daily limit.'})
  assert.deepEqual(calls, [1, 2])
  assert.equal(canPay({amount: 5000, balance: 1000, rules: [() => { throw new Error('should not run') }]}).code, 'balance')
})

test('payments: money format uses two decimals', () => {
  assert.equal(rm(12345), 'RM 123.45')
  assert.equal(rm(5), 'RM 0.05')
})

test('events: handlers receive details, unsubscribe works, a failing handler does not stop the rest', () => {
  const bus = createBus(), seen = []
  const off = bus.on('spend', detail => seen.push(['a', detail.amount]))
  bus.on('spend', () => { throw new Error('boom') })
  bus.on('spend', detail => seen.push(['c', detail.amount]))
  bus.emit('spend', {amount: 10})
  off()
  bus.emit('spend', {amount: 20})
  bus.emit('nothing', {})
  assert.deepEqual(seen, [['a', 10], ['c', 10], ['c', 20]])
})

test('family rules still hold: blocked category, per-payment limit and balance', () => {
  const child = {status: 'active', balance: 5000, allowOnce: [], records: [], policy: {perPayment: 2000, perDay: 3000, perWeek: null, blocked: ['Games']}}
  assert.equal(checkPayment(child, {amount: 500, category: 'Games'}, '2026-12-06').code, 'blocked')
  assert.equal(checkPayment(child, {amount: 2500, category: 'Transport'}, '2026-12-06').code, 'payment')
  assert.equal(checkPayment(child, {amount: 9000, category: 'Transport'}, '2026-12-06').code, 'balance')
  assert.equal(checkPayment({...child, allowOnce: ['Games']}, {amount: 500, category: 'Games'}, '2026-12-06').ok, true)
})

test('family allowance: a run the parent cannot afford is recorded as missed', () => {
  const child = {status: 'active', balance: 0, records: [], allowance: {amount: 5000, freq: 'Weekly', first: '2026-11-25', next: '2026-12-02', active: true}}
  let n = 0
  const result = planAllowance(child, '2026-12-06', 4000, () => 'id' + n++)
  assert.equal(result.transfers.length, 0)
  assert.equal(result.missed.length, 1)
  assert.equal(result.child.allowance.next, '2026-12-09')
})
