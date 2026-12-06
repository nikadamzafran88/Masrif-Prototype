/* SKEB Family rules: dates, allowance schedule, payment policy check and spending totals.
   Pure functions, so they can be tested without the screens. Money is in sen; spending is stored as a negative amount. */

export const isoDay = (date = new Date()) => {
  const d = new Date(date)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).replace('Sept', 'Sep')
export const addDays = (iso, days) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + days); return isoDay(d) }

/* Weekly adds 7 days. Monthly keeps the day of the month, using the last day when the month is shorter (31 Jan runs on 28 Feb). */
export function nextRun(iso, freq, anchorDay = Number(iso.slice(8))) {
  if (freq === 'Weekly') return addDays(iso, 7)
  const d = new Date(iso + 'T00:00:00')
  const last = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate()
  return isoDay(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(anchorDay, last)))
}

export const weekStart = iso => { const d = new Date(iso + 'T00:00:00'); return addDays(iso, -((d.getDay() + 6) % 7)) }
export const monthStart = iso => iso.slice(0, 8) + '01'

const spends = records => records.filter(entry => entry.amount < 0 && entry.status === 'Successful')
export const spentSince = (records, startIso) => spends(records).filter(entry => entry.date >= startIso).reduce((sum, entry) => sum - entry.amount, 0)
export function categoryTotals(records, startIso) {
  const totals = {}
  spends(records).filter(entry => entry.date >= startIso).forEach(entry => { totals[entry.category] = (totals[entry.category] || 0) - entry.amount })
  return Object.entries(totals).sort((a, b) => b[1] - a[1])
}

/* The rule check that runs before every payment a linked child makes. */
export function checkPayment(child, {amount, category}, today) {
  const once = (child.allowOnce || []).includes(category)
  if (child.status !== 'active') return {ok: false, code: 'inactive', reason: 'This account is not active yet.'}
  if (amount <= 0) return {ok: false, code: 'amount', reason: 'Enter an amount.'}
  if (amount > child.balance) return {ok: false, code: 'balance', reason: 'Not enough money in your wallet.'}
  if (once) return {ok: true, code: 'once', reason: ''}
  const p = child.policy
  if (p.blocked.includes(category)) return {ok: false, code: 'blocked', reason: category + ' is blocked by your parent.'}
  if (p.perPayment && amount > p.perPayment) return {ok: false, code: 'payment', reason: 'The limit for one payment is ' + rm(p.perPayment) + '.'}
  if (p.perDay && spentSince(child.records, today) + amount > p.perDay) return {ok: false, code: 'day', reason: 'This goes over your daily limit of ' + rm(p.perDay) + '.'}
  if (p.perWeek && spentSince(child.records, weekStart(today)) + amount > p.perWeek) return {ok: false, code: 'week', reason: 'This goes over your weekly limit of ' + rm(p.perWeek) + '.'}
  return {ok: true, code: 'ok', reason: ''}
}
const rm = sen => 'RM ' + (sen / 100).toFixed(2)

/* Works out every allowance run that is due (up to 4 missed runs are caught up).
   A run the parent cannot afford is skipped and recorded as missed. Returns the updated child and the transfers to record. */
export function planAllowance(child, today, parentBalance, newId) {
  const plan = child.allowance
  if (!plan || !plan.active || child.status !== 'active' || plan.next > today) return {child, transfers: [], missed: []}
  let next = plan.next, balance = parentBalance, count = 0
  const transfers = [], missed = [], anchor = Number(plan.first.slice(8))
  while (next <= today && count < 4) {
    if (balance >= plan.amount) { transfers.push({id: newId(), date: next, amount: plan.amount}); balance -= plan.amount } else missed.push({date: next, amount: plan.amount})
    next = nextRun(next, plan.freq, anchor); count++
  }
  while (next <= today) next = nextRun(next, plan.freq, anchor)
  const credit = transfers.reduce((sum, entry) => sum + entry.amount, 0)
  const records = [...transfers.map(entry => ({id: entry.id, name: 'Allowance from parent', category: 'Allowance', amount: entry.amount, date: entry.date, status: 'Successful'})), ...child.records]
  return {child: {...child, balance: child.balance + credit, records, allowance: {...plan, next}, missedRuns: [...missed.map(entry => entry.date), ...(child.missedRuns || [])].slice(0, 5)}, transfers, missed}
}

export const newInvite = () => 'FAM-' + crypto.randomUUID().slice(0, 6).toUpperCase()

/* Pays from a linked child's wallet: checks the parent's rules, then returns the child with the payment recorded,
   or with a declined entry and the reason. Used by the Family shop screen and by SKEB Campus, so the rules live in one place. */
export function payFromChild(child, {id, name, category, amount}, today) {
  const check = checkPayment(child, {amount, category}, today)
  if (check.code === 'amount') return {check, child}
  if (!check.ok) return {check, child: {...child, records: [{id, name, category, amount: -amount, date: today, status: 'Declined', reason: check.reason}, ...child.records]}}
  return {check, child: {...child, balance: child.balance - amount, allowOnce: (child.allowOnce || []).filter(item => item !== category), records: [{id, name, category, amount: -amount, date: today, status: 'Successful'}, ...child.records]}}
}

/* Puts money back after a refund. */
export const refundToChild = (child, {id, name, category, amount}, today) => ({...child, balance: child.balance + amount, records: [{id, name: 'Refund · ' + name, category, amount, date: today, status: 'Successful'}, ...child.records]})
