/* SKEB Family rules: dates, allowance schedule, payment policy check and spending totals.
   Pure functions, so they can be tested without the screens. Money is in sen; spending is stored as a negative amount. */

import {isoDay, addDays} from '../../lib/date.js'
export {isoDay, addDays, fmt} from '../../lib/date.js'
import {parseAmount} from '../../lib/demo.js'

/* Weekly adds 7 days. Monthly keeps the day of the month, using the last day when the month is shorter (31 Jan runs on 28 Feb). */
export function nextRun(iso, freq, anchorDay = Number(iso.slice(8))) {
  if (freq === 'Weekly') return addDays(iso, 7)
  const d = new Date(iso + 'T00:00:00')
  const last = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate()
  return isoDay(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(anchorDay, last)))
}

/* A paused allowance starts again on its next future date, so the paused weeks are never charged. */
export function resumeAllowance(plan, today) {
  let next = plan.next
  const anchor = Number(plan.first.slice(8))
  while (next <= today) next = nextRun(next, plan.freq, anchor)
  return {...plan, active: true, next}
}

/* A limit box: empty means no limit (null). Anything that is not a positive amount is NaN, so it can be refused. */
export const parseLimit = text => {
  const value = String(text).trim()
  if (!value) return null
  const sen = parseAmount(value)
  return sen > 0 ? sen : NaN
}

/* Ending a link keeps the child's wallet and history, and removes the parent's allowance and rules. */
export const endLink = child => ({
  ...child,
  status: 'unlinked',
  allowance: null,
  policy: {perPayment: null, perDay: null, perWeek: null, blocked: []},
  allowOnce: [],
  missedRuns: [],
  requests: []
})

/* The child using this device. */
export const myChild = store => {
  const find = id => store.children.find(child => child.id === id)
  const mine = find(store.me),
    before = find(store.previous)
  // If a new invite is declined or removed, the child goes back to the wallet they had.
  if (before && (!mine || mine.status === 'declined' || mine.status === 'unlinked')) return before
  return mine?.status === 'declined' ? undefined : mine
}

/* Accepting an invite moves the money and history of an unlinked wallet into the new link, so nothing is left behind. */
export function acceptInvite(store, today) {
  const before = store.children.find(child => child.id === store.previous && child.id !== store.me)
  const children = store.children
    .filter(child => child !== before)
    .map(child =>
      child.id !== store.me
        ? child
        : {
            ...child,
            status: 'active',
            consentAt: today,
            balance: child.balance + (before?.balance || 0),
            records: [...child.records, ...(before?.records || [])]
          }
    )
  return {...store, previous: '', children}
}

export const weekStart = iso => {
  const d = new Date(iso + 'T00:00:00')
  return addDays(iso, -((d.getDay() + 6) % 7))
}
export const monthStart = iso => iso.slice(0, 8) + '01'

const spends = records => records.filter(entry => entry.amount < 0 && entry.status === 'Successful')
export const spentSince = (records, startIso) =>
  spends(records)
    .filter(entry => entry.date >= startIso)
    .reduce((sum, entry) => sum - entry.amount, 0)
export function categoryTotals(records, startIso) {
  const totals = {}
  spends(records)
    .filter(entry => entry.date >= startIso)
    .forEach(entry => {
      totals[entry.category] = (totals[entry.category] || 0) - entry.amount
    })
  return Object.entries(totals).sort((a, b) => b[1] - a[1])
}

/* The rule check that runs before every payment a linked child makes. */
export function checkPayment(child, {amount, category}, today) {
  const once = (child.allowOnce || []).includes(category)
  if (child.status !== 'active' && child.status !== 'unlinked')
    return {ok: false, code: 'inactive', reason: 'This account is not active yet.'}
  if (amount <= 0) return {ok: false, code: 'amount', reason: 'Enter an amount.'}
  if (amount > child.balance) return {ok: false, code: 'balance', reason: 'Not enough money in your wallet.'}
  if (child.status === 'unlinked') return {ok: true, code: 'ok', reason: ''}
  const p = child.policy
  // "Allow once" lifts the block only. The spending limits still apply.
  if (!once && p.blocked.includes(category))
    return {ok: false, code: 'blocked', reason: category + ' is blocked by your parent.'}
  if (p.perPayment && amount > p.perPayment)
    return {ok: false, code: 'payment', reason: 'The limit for one payment is ' + rm(p.perPayment) + '.'}
  if (p.perDay && spentSince(child.records, today) + amount > p.perDay)
    return {ok: false, code: 'day', reason: 'This goes over your daily limit of ' + rm(p.perDay) + '.'}
  if (p.perWeek && spentSince(child.records, weekStart(today)) + amount > p.perWeek)
    return {ok: false, code: 'week', reason: 'This goes over your weekly limit of ' + rm(p.perWeek) + '.'}
  return {ok: true, code: 'ok', reason: ''}
}
const rm = sen => 'RM ' + (sen / 100).toFixed(2)

/* Works out every allowance run that is due (up to 4 missed runs are caught up).
   A run the parent cannot afford is skipped and recorded as missed. Returns the updated child and the transfers to record. */
export function planAllowance(child, today, parentBalance, newId) {
  const plan = child.allowance
  if (!plan || !plan.active || child.status !== 'active' || plan.next > today) return {child, transfers: [], missed: []}
  let next = plan.next,
    balance = parentBalance,
    count = 0
  const transfers = [],
    missed = [],
    anchor = Number(plan.first.slice(8))
  while (next <= today && count < 4) {
    if (balance >= plan.amount) {
      transfers.push({id: newId(), date: next, amount: plan.amount})
      balance -= plan.amount
    } else missed.push({date: next, amount: plan.amount})
    next = nextRun(next, plan.freq, anchor)
    count++
  }
  while (next <= today) next = nextRun(next, plan.freq, anchor)
  const credit = transfers.reduce((sum, entry) => sum + entry.amount, 0)
  const records = [
    ...transfers.map(entry => ({
      id: entry.id,
      name: 'Allowance from parent',
      category: 'Allowance',
      amount: entry.amount,
      date: entry.date,
      status: 'Successful'
    })),
    ...child.records
  ]
  return {
    child: {
      ...child,
      balance: child.balance + credit,
      records,
      allowance: {...plan, next},
      missedRuns: [...missed.map(entry => entry.date), ...(child.missedRuns || [])].slice(0, 5)
    },
    transfers,
    missed
  }
}

/* The invite as a QR code. Only a Family invite is accepted back, so a payment code cannot be used by mistake. */
export const invitePayload = invite => 'SKEB-FAMILY:' + invite
export const readInvite = payload => String(payload).match(/^SKEB-FAMILY:(FAM-[A-Z0-9]{6})$/)?.[1] || ''

export const newInvite = () => 'FAM-' + crypto.randomUUID().slice(0, 6).toUpperCase()

/* The most a child can pay right now, and which rule sets it: the wallet, one payment, today or this week.
   Blocked categories are separate, because they depend on what is being bought. */
export function spendable(child, today) {
  const p = child.status === 'active' ? child.policy : {}
  const caps = [['wallet', child.balance]]
  if (p.perPayment) caps.push(['payment', p.perPayment])
  if (p.perDay) caps.push(['day', p.perDay - spentSince(child.records, today)])
  if (p.perWeek) caps.push(['week', p.perWeek - spentSince(child.records, weekStart(today))])
  const [rule, amount] = caps.reduce((low, next) => (next[1] < low[1] ? next : low))
  return {rule, amount: Math.max(0, amount)}
}

/* Pays from a linked child's wallet: checks the parent's rules, then returns the child with the payment recorded,
   or with a declined entry and the reason. Used by the Family shop screen and by SKEB Campus, so the rules live in one place. */
export function payFromChild(child, {id, name, category, amount}, today) {
  const check = checkPayment(child, {amount, category}, today)
  if (check.code === 'amount') return {check, child}
  if (!check.ok)
    return {
      check,
      child: {
        ...child,
        records: [
          {id, name, category, amount: -amount, date: today, status: 'Declined', reason: check.reason},
          ...child.records
        ]
      }
    }
  return {
    check,
    child: {
      ...child,
      balance: child.balance - amount,
      allowOnce: (child.allowOnce || []).filter(item => item !== category),
      records: [{id, name, category, amount: -amount, date: today, status: 'Successful'}, ...child.records]
    }
  }
}

/* Puts money back after a refund. */
export const refundToChild = (child, {id, name, category, amount}, today) => ({
  ...child,
  balance: child.balance + amount,
  records: [{id, name: 'Refund · ' + name, category, amount, date: today, status: 'Successful'}, ...child.records]
})
