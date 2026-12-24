import * as market from '../src/modules/market/data.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {canSee, visibleModules, visibleCards, isRole, roleName, defaultRole} from '../src/app/roles.js'
import {canPay, balanceReason, rm} from '../src/lib/payments.js'
import {createBus} from '../src/app/events.js'
import {
  checkPayment,
  endLink,
  parseLimit,
  planAllowance,
  resumeAllowance,
  spendable,
  invitePayload,
  readInvite,
  acceptInvite,
  myChild
} from '../src/modules/family/service.js'

const registry = [
  ['Islamic', '', 'heart', 'islamic'],
  ['Family', '', 'user', 'family'],
  ['Market', '', 'bag', 'market'],
  ['New', '', 'x', 'unlisted']
]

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
  assert.deepEqual(
    visibleModules(registry, 'merchant').map(row => row[3]),
    ['islamic', 'market', 'unlisted']
  )
})

test('roles: a module that is not in the table is visible to everyone', () => {
  assert.equal(canSee('merchant', 'unlisted'), true)
})

test('roles: explore cards filter by module path and keep non-module links', () => {
  const cards = [
    ['A', '', '', '/modules/family'],
    ['B', '', '', '/apply/card'],
    ['C', '', '', '/modules/market']
  ]
  assert.deepEqual(
    visibleCards(cards, 'merchant').map(card => card[0]),
    ['B', 'C']
  )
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
  const result = canPay({
    amount: 100,
    balance: 1000,
    rules: [
      () => {
        calls.push(1)
        return ''
      },
      () => {
        calls.push(2)
        return 'Over the daily limit.'
      },
      () => {
        calls.push(3)
        return 'never'
      }
    ]
  })
  assert.deepEqual(result, {ok: false, code: 'rule', reason: 'Over the daily limit.'})
  assert.deepEqual(calls, [1, 2])
  assert.equal(
    canPay({
      amount: 5000,
      balance: 1000,
      rules: [
        () => {
          throw new Error('should not run')
        }
      ]
    }).code,
    'balance'
  )
})

test('payments: money format uses two decimals', () => {
  assert.equal(rm(12345), 'RM 123.45')
  assert.equal(rm(5), 'RM 0.05')
})

test('events: handlers receive details, unsubscribe works, a failing handler does not stop the rest', () => {
  const bus = createBus(),
    seen = []
  const off = bus.on('spend', detail => seen.push(['a', detail.amount]))
  bus.on('spend', () => {
    throw new Error('boom')
  })
  bus.on('spend', detail => seen.push(['c', detail.amount]))
  bus.emit('spend', {amount: 10})
  off()
  bus.emit('spend', {amount: 20})
  bus.emit('nothing', {})
  assert.deepEqual(seen, [
    ['a', 10],
    ['c', 10],
    ['c', 20]
  ])
})

test('family rules still hold: blocked category, per-payment limit and balance', () => {
  const child = {
    status: 'active',
    balance: 5000,
    allowOnce: [],
    records: [],
    policy: {perPayment: 2000, perDay: 3000, perWeek: null, blocked: ['Games']}
  }
  assert.equal(checkPayment(child, {amount: 500, category: 'Games'}, '2026-12-06').code, 'blocked')
  assert.equal(checkPayment(child, {amount: 2500, category: 'Transport'}, '2026-12-06').code, 'payment')
  assert.equal(checkPayment(child, {amount: 9000, category: 'Transport'}, '2026-12-06').code, 'balance')
  assert.equal(checkPayment({...child, allowOnce: ['Games']}, {amount: 500, category: 'Games'}, '2026-12-06').ok, true)
})

test('family allowance: a run the parent cannot afford is recorded as missed', () => {
  const child = {
    status: 'active',
    balance: 0,
    records: [],
    allowance: {amount: 5000, freq: 'Weekly', first: '2026-11-25', next: '2026-12-02', active: true}
  }
  let n = 0
  const result = planAllowance(child, '2026-12-06', 4000, () => 'id' + n++)
  assert.equal(result.transfers.length, 0)
  assert.equal(result.missed.length, 1)
  assert.equal(result.child.allowance.next, '2026-12-09')
})

test('family: resuming a paused allowance does not charge for the paused weeks', () => {
  const plan = resumeAllowance(
    {amount: 5000, freq: 'Weekly', first: '2026-10-07', next: '2026-10-07', active: false},
    '2026-12-07'
  )
  assert.equal(plan.next, '2026-12-09')
  assert.equal(
    planAllowance({status: 'active', balance: 0, records: [], allowance: plan}, '2026-12-07', 100000, () => 'x')
      .transfers.length,
    0
  )
})

test('family: allow once lifts the block but keeps the spending limits', () => {
  const child = {
    status: 'active',
    balance: 100000,
    allowOnce: ['Games'],
    records: [],
    policy: {perPayment: 2000, perDay: 3000, perWeek: null, blocked: ['Games']}
  }
  assert.equal(checkPayment(child, {amount: 90000, category: 'Games'}, '2026-12-07').code, 'payment')
})

test('family: a mistyped limit is refused, and an ended link keeps the wallet', () => {
  assert.equal(parseLimit(''), null)
  assert.equal(parseLimit('20.00'), 2000)
  assert.ok(Number.isNaN(parseLimit('20,00')))
  const ended = endLink({status: 'active', balance: 4350, records: [], policy: {blocked: ['Games']}, requests: [{}]})
  assert.equal(ended.balance, 4350)
  assert.equal(checkPayment(ended, {amount: 500, category: 'Games'}, '2026-12-07').ok, true)
})

test('family: what a child can spend now is the tightest of wallet, payment, day and week', () => {
  const child = {
    status: 'active',
    balance: 4350,
    records: [{amount: -2500, status: 'Successful', date: '2026-12-07'}],
    policy: {perPayment: 2000, perDay: 3000, perWeek: null, blocked: []}
  }
  assert.deepEqual(spendable(child, '2026-12-07'), {rule: 'day', amount: 500})
  assert.deepEqual(spendable(child, '2026-12-08'), {rule: 'payment', amount: 2000})
  assert.deepEqual(spendable({...child, status: 'unlinked'}, '2026-12-07'), {rule: 'wallet', amount: 4350})
})

test('a Family invite QR code is read back, and other QR codes are refused', () => {
  assert.equal(readInvite(invitePayload('FAM-AISYA1')), 'FAM-AISYA1')
  assert.equal(readInvite('MASRIF-DEMO:CAMPUS-BOOKSHOP'), '')
  assert.equal(readInvite('FAM-AISYA1'), '')
})

test('an unlinked child keeps their money when joining again', () => {
  const old = {id: 'a', status: 'unlinked', balance: 4350, records: [{id: 'r1'}]}
  const invite = {id: 'b', status: 'pending', balance: 0, records: []}
  const store = {me: 'b', previous: 'a', children: [old, invite]}
  const joined = acceptInvite(store, '2026-12-07')
  assert.equal(joined.children.length, 1)
  assert.equal(myChild(joined).balance, 4350)
  assert.equal(myChild(joined).records.length, 1)
  assert.equal(myChild({...store, children: [old, {...invite, status: 'declined'}]}).id, 'a')
})

test('Smart Money explains every quiz answer, shuffles cases and records missed ones', async () => {
  const {lessons} = await import('../src/modules/smart-money/content.js')
  const {shuffle, newRound, answerRound, present} = await import('../src/modules/smart-money/data.js')
  assert.ok(lessons.every(lesson => lesson.quiz.every(question => present(question, 1).why)))
  assert.deepEqual(shuffle([1, 2, 3, 4], () => 0).sort(), [1, 2, 3, 4])
  assert.notDeepEqual(
    shuffle([1, 2, 3, 4], () => 0),
    [1, 2, 3, 4]
  )
  const wrong = answerRound(newRound(['g1', 'g2']), 'Halal', false)
  assert.deepEqual([wrong.score, wrong.missed], [0, ['g1']])
  assert.equal(answerRound(wrong, 'Haram', true), wrong)
})

test('market: money rules, cart options, vouchers and honest ratings', () => {
  const placed = 1000000
  const order = {id: 'T1', escrow: 'held', placedAt: placed, date: '2026-12-07', total: 500}
  assert.equal(market.canCancel(order, placed + 30000, '2026-12-07'), true)
  assert.equal(market.canCancel(order, placed + 90000, '2026-12-07'), false)
  assert.equal(market.escrowOf({...order, refund: {status: 'requested'}}, '2027-03-01'), 'held')
  assert.equal(market.escrowOf(order, '2027-03-01'), 'released')
  let items = market.addLine([], {productId: 'p1', variant: 'Hot', qty: 3}, 4)
  items = market.addLine(items, {productId: 'p1', variant: 'Iced', qty: 3}, 4)
  assert.deepEqual(
    items.map(line => line.qty),
    [3, 1]
  )
  const shop = market.allMerchants(market.marketStart).find(entry => entry.id === 'm1')
  assert.equal(market.bestVoucher({subtotal: 500, merchant: shop, student: false, today: '2026-12-07'}), null)
  assert.equal(market.bestVoucher({subtotal: 4000, merchant: shop, student: true, today: '2026-12-07'}), 'CAMPUS5')
  assert.deepEqual(market.ratingOf(shop, market.marketStart), {avg: 0, count: 0})
  assert.ok(market.allMerchants(market.marketStart).every(entry => market.traderOf(entry.id)))
})
